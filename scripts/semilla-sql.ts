/**
 * Catálogo semilla para Supabase (categorías, productos y variantes con precio en dólares).
 *   npx tsx scripts/semilla-sql.ts            → SQL por la salida estándar (SQL Editor)
 *   npx tsx scripts/semilla-sql.ts --json     → escribe supabase/semilla.json
 * Con el JSON, la propia base lo carga (ver supabase/README.md). Ambos son idempotentes:
 * "on conflict do nothing" no pisa lo que Redcasv ya editó.
 */
import { writeFileSync } from "node:fs";
import { construirSemilla } from "../src/data/semilla";
import type { Categoria } from "../src/types/dominio";

const { categorias, productos, variantes } = construirSemilla();

const profundidad = (c: Categoria): number => {
  let n = 0;
  for (let p = c.padreId; p; p = categorias.find((x) => x.id === p)?.padreId ?? null) n++;
  return n;
};
const lit = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

const cats = [...categorias].sort((a, b) => profundidad(a) - profundidad(b)).map((c) => ({
  id: c.id, slug: c.slug, nombre: c.nombre, descripcion: c.descripcion ?? null, padre_id: c.padreId,
  orden: c.orden, imagen_url: c.imagenUrl ?? null, activa: c.activa,
}));
const prods = productos.map((p) => ({
  id: p.id, slug: p.slug, nombre: p.nombre, categoria_id: p.categoriaId, tipo: p.tipo, generacion: p.generacion ?? null,
  descripcion: p.descripcion, especificaciones: p.especificaciones, colores: p.colores, imagenes: p.imagenes,
  destacado: p.destacado, nuevo: p.nuevo, activo: p.activo, precio_referencia_usd: p.precioReferenciaUSD ?? null,
}));
const vars = variantes.map((v) => ({
  id: v.id, producto_id: v.productoId, sku: v.sku, color: v.color, capacidad_gb: v.capacidadGB,
  precio_cop: v.precioCOP, precio_usd: v.precioUSD ?? null, stock: v.stock, activa: v.activa,
  precio_provisional: v.precioProvisional ?? false,
}));

const nivelesCat = [...new Set(cats.map((c) => profundidad(categorias.find((x) => x.id === c.id)!)))]
  .map((n) => cats.filter((c) => profundidad(categorias.find((x) => x.id === c.id)!) === n));
if (process.argv.includes("--json")) {
  writeFileSync("supabase/semilla.json", JSON.stringify({ categorias: nivelesCat, productos: prods, variantes: vars }));
  console.error(`supabase/semilla.json: ${cats.length} categorías, ${prods.length} productos, ${vars.length} variantes`);
  process.exit(0);
}

// Una inserción por nivel de categoría para respetar la llave padre_id
const niveles = [...new Set(cats.map((c) => profundidad(categorias.find((x) => x.id === c.id)!)))];
for (const n of niveles) {
  const filas = cats.filter((c) => profundidad(categorias.find((x) => x.id === c.id)!) === n);
  console.log(`insert into public.categorias (id, slug, nombre, descripcion, padre_id, orden, imagen_url, activa)
select id, slug, nombre, descripcion, padre_id, orden, imagen_url, activa
from jsonb_populate_recordset(null::public.categorias, ${lit(filas)}) on conflict do nothing;`);
}
console.log(`insert into public.productos (id, slug, nombre, categoria_id, tipo, generacion, descripcion, especificaciones, colores, imagenes, destacado, nuevo, activo, precio_referencia_usd)
select id, slug, nombre, categoria_id, tipo, generacion, descripcion, especificaciones, colores, imagenes, destacado, nuevo, activo, precio_referencia_usd
from jsonb_populate_recordset(null::public.productos, ${lit(prods)}) on conflict do nothing;`);
console.log(`insert into public.variantes (id, producto_id, sku, color, capacidad_gb, precio_cop, precio_usd, stock, activa, precio_provisional)
select id, producto_id, sku, color, capacidad_gb, precio_cop, precio_usd, stock, activa, precio_provisional
from jsonb_populate_recordset(null::public.variantes, ${lit(vars)}) on conflict do nothing;`);
console.error(`${cats.length} categorías, ${prods.length} productos, ${vars.length} variantes`);
