-- ════════════════════════════════════════════════════════════════
-- Redcasv · Esquema inicial (Supabase / Postgres)
-- Espeja src/types/dominio.ts. Ejecutar en el SQL Editor de Supabase
-- o con `supabase db push`.
-- ════════════════════════════════════════════════════════════════

-- ───────── Perfiles y rol de administrador ─────────
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  correo text,
  rol text not null default 'cliente' check (rol in ('cliente', 'admin')),
  creado_en timestamptz not null default now()
);

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin');
$$;

-- Crea el perfil automáticamente al registrarse
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, correo) values (new.id, new.email) on conflict do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

-- ───────── Catálogo ─────────
create table if not exists public.categorias (
  id text primary key,
  slug text not null unique,
  nombre text not null,
  descripcion text,
  padre_id text references public.categorias (id) on delete restrict,
  orden int not null default 0,
  imagen_url text,
  activa boolean not null default true
);

create table if not exists public.productos (
  id text primary key,
  slug text not null unique,
  nombre text not null,
  categoria_id text not null references public.categorias (id) on delete restrict,
  tipo text not null check (tipo in ('iphone', 'accesorio')),
  generacion int,
  descripcion text not null default '',
  especificaciones jsonb not null default '{}'::jsonb,
  colores jsonb not null default '[]'::jsonb,       -- [{nombre, hex}]
  imagenes jsonb not null default '[]'::jsonb,      -- [{id, url, alt, orden, color}]
  destacado boolean not null default false,
  nuevo boolean not null default false,
  activo boolean not null default true,
  precio_referencia_usd numeric(10, 2),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists productos_categoria_idx on public.productos (categoria_id);

create table if not exists public.variantes (
  id text primary key,
  producto_id text not null references public.productos (id) on delete cascade,
  sku text not null unique,
  color text not null,
  capacidad_gb int,
  precio_cop bigint not null check (precio_cop >= 0),
  precio_anterior_cop bigint,
  stock int not null default 0 check (stock >= 0),
  activa boolean not null default true,
  precio_provisional boolean not null default false
);
create index if not exists variantes_producto_idx on public.variantes (producto_id);

-- ───────── Pedidos ─────────
create table if not exists public.pedidos (
  id text primary key default ('ped-' || gen_random_uuid()),
  codigo text not null unique,
  cliente jsonb not null,
  items jsonb not null,        -- copia congelada: [{varianteId, productoId, nombreProducto, color, capacidadGB, precioUnitarioCOP, cantidad}]
  subtotal_cop bigint not null,
  envio_cop bigint not null default 0,
  total_cop bigint not null,
  anticipo_cop bigint not null,   -- 50% al pedir
  saldo_cop bigint not null,      -- contra entrega
  metodo_pago text not null check (metodo_pago in ('whatsapp', 'pasarela')),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado')),
  historial jsonb not null default '[]'::jsonb,
  referencia_pago text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists pedidos_estado_idx on public.pedidos (estado, creado_en desc);

-- ───────── RLS ─────────
alter table public.perfiles   enable row level security;
alter table public.categorias enable row level security;
alter table public.productos  enable row level security;
alter table public.variantes  enable row level security;
alter table public.pedidos    enable row level security;

create policy "perfil propio" on public.perfiles for select using (id = auth.uid() or es_admin());

create policy "categorias visibles" on public.categorias for select using (activa or es_admin());
create policy "categorias admin"    on public.categorias for all using (es_admin()) with check (es_admin());

create policy "productos visibles"  on public.productos for select using (activo or es_admin());
create policy "productos admin"     on public.productos for all using (es_admin()) with check (es_admin());

create policy "variantes visibles"  on public.variantes for select
  using (es_admin() or (activa and exists (select 1 from productos p where p.id = producto_id and p.activo)));
create policy "variantes admin"     on public.variantes for all using (es_admin()) with check (es_admin());

-- Los pedidos solo se crean vía crear_pedido() y solo el admin los lee/edita directamente.
create policy "pedidos admin" on public.pedidos for all using (es_admin()) with check (es_admin());

-- ───────── Lógica transaccional ─────────

-- crear_pedido() y el seguimiento público están en 0002_dolares_tasa_fotos.sql.

-- Cambio de estado con máquina de estados y devolución de stock al cancelar.
create or replace function public.cambiar_estado_pedido(p_id text, p_estado text, p_nota text default null)
returns public.pedidos
language plpgsql security definer set search_path = public as $$
declare
  p pedidos;
  it jsonb;
  permitido boolean;
begin
  if not es_admin() then raise exception 'NO_AUTORIZADO'; end if;
  select * into p from pedidos where id = p_id for update;
  if not found then raise exception 'NO_ENCONTRADO'; end if;

  permitido := case p.estado
    when 'pendiente'  then p_estado in ('confirmado', 'cancelado')
    when 'confirmado' then p_estado in ('preparando', 'cancelado')
    when 'preparando' then p_estado in ('enviado', 'cancelado')
    when 'enviado'    then p_estado = 'entregado'
    else false end;
  if not permitido then
    raise exception 'TRANSICION_INVALIDA: % -> %', p.estado, p_estado;
  end if;

  if p_estado = 'cancelado' then
    for it in select * from jsonb_array_elements(p.items) where value->>'modalidad' = 'inmediata' loop
      update variantes set stock = stock + (it->>'cantidad')::int where id = it->>'varianteId';
    end loop;
  end if;

  update pedidos set
    estado = p_estado,
    historial = historial || jsonb_build_array(jsonb_build_object('estado', p_estado, 'fecha', now(), 'nota', p_nota)),
    actualizado_en = now()
  where id = p_id
  returning * into p;
  return p;
end $$;
revoke execute on function public.cambiar_estado_pedido(text, text, text) from public, anon;
grant execute on function public.cambiar_estado_pedido(text, text, text) to authenticated;
