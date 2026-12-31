-- Mac e iPad también se publican desde scripts/catalogo-apple.ts (catálogo de Apple USA).
alter table public.productos drop constraint if exists productos_tipo_check;
alter table public.productos add constraint productos_tipo_check check (tipo in ('iphone', 'mac', 'ipad', 'accesorio'));
