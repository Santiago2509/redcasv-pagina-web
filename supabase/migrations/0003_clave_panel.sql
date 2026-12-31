-- ════════════════════════════════════════════════════════════════
-- Redcasv · Panel con una sola clave (sin correo ni registro)
-- El panel inicia sesión por dentro con una cuenta fija (panel@redcasv.test)
-- cuya contraseña ES la clave del panel. La clave se define o cambia desde el
-- SQL Editor de Supabase (nunca desde el navegador):
--     select public.definir_clave_panel('la-clave-nueva');
-- ════════════════════════════════════════════════════════════════
create or replace function public.definir_clave_panel(p_clave text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  correo constant text := 'panel@redcasv.test';
  uid uuid;
begin
  if p_clave is null or length(p_clave) < 8 then
    raise exception 'La clave debe tener al menos 8 caracteres';
  end if;

  select id into uid from auth.users where email = correo;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', correo,
      crypt(p_clave, gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}',
      now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
      jsonb_build_object('sub', uid::text, 'email', correo, 'email_verified', true), 'email', now(), now(), now());
  else
    update auth.users set encrypted_password = crypt(p_clave, gen_salt('bf')), updated_at = now() where id = uid;
    -- Cierra las sesiones abiertas con la clave anterior
    delete from auth.sessions where user_id = uid;
  end if;

  insert into perfiles (id, correo, rol) values (uid, correo, 'admin')
  on conflict (id) do update set rol = 'admin';
  return 'Clave del panel guardada';
end $$;

revoke execute on function public.definir_clave_panel(text) from public, anon, authenticated;

-- Reemplazar fotos (upload con upsert) exige que el admin pueda leer los objetos del bucket.
create policy "fotos admin lee" on storage.objects for select to authenticated
  using (bucket_id = 'productos' and public.es_admin());
