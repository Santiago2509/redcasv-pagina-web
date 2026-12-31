# Supabase · Redcasv

Proyecto: **Redcav** (`fomjbmhvwzqqhldwtypv`, us-east-1).

## Migraciones (en orden)
1. `migrations/0001_esquema_inicial.sql`: perfiles/rol admin, catálogo, pedidos, RLS.
2. `migrations/0002_dolares_tasa_fotos.sql`: `precio_usd`, tabla `ajustes` con la tasa del dólar
   (`actualizar_tasa()` cada hora con pg_cron + extensión http: TRM de datos.gov.co, respaldo
   open.er-api.com), `crear_pedido()` que calcula los pesos en el servidor, `seguir_pedido()` sin datos
   personales, bucket público `productos` (solo el admin sube/borra).

## Catálogo semilla
`npx tsx scripts/semilla-sql.ts --json` genera `semilla.json`. Para cargarlo sin claves, la base lo
descarga de GitHub (fijar el commit):
```sql
with s as (select content::jsonb j from extensions.http_get(
  'https://raw.githubusercontent.com/Santiago2509/redcasv-pagina-web/<commit>/supabase/semilla.json'))
-- ver la consulta completa en el historial (categorías por nivel, productos, variantes; on conflict do nothing)
select 1;
```
O: `npx tsx scripts/semilla-sql.ts > semilla.sql` y pegarlo en el SQL Editor.

## Clave del panel
3. `migrations/0003_clave_panel.sql`: el panel solo pide una clave. Para ponerla o cambiarla, en el
   SQL Editor de Supabase:
```sql
select public.definir_clave_panel('la-clave-nueva');
```

## Mac e iPad
4. `migrations/0004_tipos_mac_ipad.sql`: permite `tipo` = `mac` e `ipad` (los publica `scripts/catalogo-apple.ts`).
