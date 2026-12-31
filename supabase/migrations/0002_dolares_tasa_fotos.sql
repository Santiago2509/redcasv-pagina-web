-- ════════════════════════════════════════════════════════════════
-- Redcasv · Precios en dólares, tasa del día, pedidos y fotos
-- Va después de 0001_esquema_inicial.sql.
-- ════════════════════════════════════════════════════════════════

-- ───────── Precio en dólares por variante ─────────
alter table public.variantes add column if not exists precio_usd numeric(10, 2) check (precio_usd is null or precio_usd >= 0);
alter table public.pedidos   add column if not exists tasa_usd jsonb;

-- Misma regla que redondearCOP() en src/lib/dominio/moneda.ts:
-- hacia arriba, a miles por debajo de 1 millón y a decenas de mil desde 1 millón.
create or replace function public.redondear_cop(cop numeric) returns bigint
language sql immutable set search_path = public as $$
  select (ceil(round(cop) / (case when cop < 1000000 then 1000 else 10000 end))
          * (case when cop < 1000000 then 1000 else 10000 end))::bigint;
$$;

-- ───────── Ajustes de la tienda (tasa del dólar) ─────────
create table if not exists public.ajustes (
  clave text primary key,
  valor jsonb not null,
  actualizado_en timestamptz not null default now()
);
alter table public.ajustes enable row level security;
-- Todos pueden leer la tasa; nadie la escribe desde el navegador (solo actualizar_tasa()).
create policy "tasa visible" on public.ajustes for select using (clave = 'tasa_usd');

-- {valorCOP, fecha, fuente}. Si no hay tasa guardada, la de referencia de la tienda.
create or replace function public.tasa_vigente() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select valor from ajustes where clave = 'tasa_usd'),
    jsonb_build_object('valorCOP', 4000, 'fecha', '', 'fuente', 'referencia'));
$$;

-- Trae la TRM oficial (datos.gov.co); si falla, la tasa de mercado (open.er-api.com).
-- La corre pg_cron cada hora. Si ninguna fuente responde, deja la última tasa guardada.
create extension if not exists http with schema extensions;

create or replace function public.actualizar_tasa() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  r extensions.http_response;
  j jsonb;
  v numeric;
  t jsonb;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '10');
  begin
    r := extensions.http_get('https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=1');
    if r.status = 200 then
      j := r.content::jsonb -> 0;
      v := (j ->> 'valor')::numeric;
      if v between 1000 and 20000 then
        t := jsonb_build_object('valorCOP', round(v, 2), 'fecha', left(j ->> 'vigenciadesde', 10), 'fuente', 'trm');
      end if;
    end if;
  exception when others then
    t := null;
  end;

  if t is null then
    begin
      r := extensions.http_get('https://open.er-api.com/v6/latest/USD');
      if r.status = 200 then
        j := r.content::jsonb;
        v := (j -> 'rates' ->> 'COP')::numeric;
        if j ->> 'result' = 'success' and v between 1000 and 20000 then
          t := jsonb_build_object('valorCOP', round(v, 2),
                 'fecha', to_char(to_timestamp((j ->> 'time_last_update_unix')::bigint) at time zone 'UTC', 'YYYY-MM-DD'),
                 'fuente', 'mercado');
        end if;
      end if;
    exception when others then
      t := null;
    end;
  end if;

  if t is not null then
    insert into ajustes (clave, valor, actualizado_en) values ('tasa_usd', t, now())
    on conflict (clave) do update set valor = excluded.valor, actualizado_en = now();
  end if;
  return coalesce(t, tasa_vigente());
end $$;

-- ───────── Crear pedido (precios en pesos calculados en el servidor) ─────────
create or replace function public.crear_pedido(p_cliente jsonb, p_items jsonb, p_metodo text)
returns public.pedidos
language plpgsql security definer set search_path = public as $$
declare
  it jsonb;
  v record;
  v_items jsonb := '[]'::jsonb;
  v_subtotal bigint := 0;
  v_codigo text;
  v_pedido pedidos;
  v_modalidad text;
  v_anticipo bigint;
  v_cantidad int;
  v_precio bigint;
  v_tasa jsonb := tasa_vigente();
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'DATOS_INVALIDOS: carrito vacío';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'DATOS_INVALIDOS: demasiados productos';
  end if;
  if coalesce(length(p_cliente ->> 'nombre'), 0) < 3 or coalesce(length(p_cliente ->> 'telefono'), 0) < 7
     or length(p_cliente::text) > 4000 then
    raise exception 'DATOS_INVALIDOS: datos del cliente incompletos';
  end if;
  if p_metodo not in ('whatsapp', 'pasarela') then
    raise exception 'DATOS_INVALIDOS: método de pago';
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_cantidad := (it ->> 'cantidad')::int;
    if v_cantidad is null or v_cantidad < 1 or v_cantidad > 20 then
      raise exception 'DATOS_INVALIDOS: cantidad';
    end if;

    select va.*, pr.nombre as producto_nombre, pr.activo as producto_activo
      into v
      from variantes va join productos pr on pr.id = va.producto_id
     where va.id = it ->> 'varianteId'
     for update of va;

    if not found or not v.activa or not v.producto_activo then
      raise exception 'VARIANTE_NO_DISPONIBLE: %', it ->> 'varianteId';
    end if;

    if v.stock >= v_cantidad then
      v_modalidad := 'inmediata';
      update variantes set stock = stock - v_cantidad where id = v.id;
    else
      v_modalidad := 'bajo-pedido';
    end if;

    v_precio := case when coalesce(v.precio_usd, 0) > 0
                     then redondear_cop(v.precio_usd * (v_tasa ->> 'valorCOP')::numeric)
                     else v.precio_cop end;
    v_subtotal := v_subtotal + v_precio * v_cantidad;
    v_items := v_items || jsonb_strip_nulls(jsonb_build_object(
      'varianteId', v.id, 'productoId', v.producto_id, 'nombreProducto', v.producto_nombre,
      'color', v.color, 'capacidadGB', v.capacidad_gb,
      'precioUnitarioCOP', v_precio, 'precioUnitarioUSD', v.precio_usd,
      'cantidad', v_cantidad, 'modalidad', v_modalidad));
  end loop;

  loop
    v_codigo := 'RC-' || to_char(now() at time zone 'America/Bogota', 'YYMM') || '-' ||
      (select string_agg(substr(alfabeto, 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 4));
    exit when not exists (select 1 from pedidos where codigo = v_codigo);
  end loop;

  v_anticipo := ceil(v_subtotal * 0.5 / 100.0) * 100;
  insert into pedidos (codigo, cliente, items, subtotal_cop, envio_cop, total_cop, anticipo_cop, saldo_cop,
                       metodo_pago, historial, tasa_usd)
  values (v_codigo, p_cliente, v_items, v_subtotal, 0, v_subtotal, v_anticipo, v_subtotal - v_anticipo, p_metodo,
          jsonb_build_array(jsonb_build_object('estado', 'pendiente', 'fecha', now())), v_tasa)
  returning * into v_pedido;

  return v_pedido;
end $$;

-- Seguimiento público por código: sin dirección, teléfono, correo ni documento del comprador.
create or replace function public.seguir_pedido(p_codigo text) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(p) || jsonb_build_object('cliente', jsonb_build_object(
           'nombre', split_part(p.cliente ->> 'nombre', ' ', 1),
           'ciudad', p.cliente ->> 'ciudad',
           'departamento', p.cliente ->> 'departamento'))
    from pedidos p where p.codigo = upper(trim(p_codigo)) limit 1;
$$;

-- ───────── Permisos de las funciones ─────────
revoke execute on function public.actualizar_tasa() from public, anon, authenticated;
revoke execute on function public.crear_perfil() from public, anon, authenticated;
grant execute on function public.crear_pedido(jsonb, jsonb, text) to anon, authenticated;
grant execute on function public.seguir_pedido(text) to anon, authenticated;
grant execute on function public.tasa_vigente() to anon, authenticated;

-- ───────── Fotos de productos (Supabase Storage) ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "fotos admin sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'productos' and public.es_admin());
create policy "fotos admin cambia" on storage.objects for update to authenticated
  using (bucket_id = 'productos' and public.es_admin());
create policy "fotos admin borra" on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and public.es_admin());

-- ───────── Tasa del dólar cada hora ─────────
create extension if not exists pg_cron;
select cron.schedule('actualizar-tasa-dolar', '7 * * * *', 'select public.actualizar_tasa()');
