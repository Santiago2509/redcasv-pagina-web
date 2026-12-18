/**
 * Carga el catálogo semilla (categorías, iPhone 15–18 y variantes) en Supabase.
 * Uso:  npx tsx scripts/sembrar-supabase.ts
 * Requiere NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local
 * (la service role salta RLS: nunca exponerla en el navegador).
 */
import { createClient } from "@supabase/supabase-js";
import { construirSemilla } from "../src/data/semilla";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  const sb = createClient(url, clave, { auth: { persistSession: false } });
  const { categorias, productos, variantes } = construirSemilla();

  // Padres primero para respetar la llave foránea padre_id
  const ordenadas = [...categorias].sort((a, b) => Number(!!a.padreId) - Number(!!b.padreId));
  const r1 = await sb.from("categorias").upsert(
    ordenadas.map((c) => ({ id: c.id, slug: c.slug, nombre: c.nombre, padre_id: c.padreId, orden: c.orden, activa: c.activa })),
  );
  if (r1.error) throw r1.error;

  const r2 = await sb.from("productos").upsert(
    productos.map((p) => ({
      id: p.id, slug: p.slug, nombre: p.nombre, categoria_id: p.categoriaId, tipo: p.tipo, generacion: p.generacion,
      descripcion: p.descripcion, especificaciones: p.especificaciones, colores: p.colores, imagenes: p.imagenes,
      destacado: p.destacado, nuevo: p.nuevo, activo: p.activo, precio_referencia_usd: p.precioReferenciaUSD,
    })),
  );
  if (r2.error) throw r2.error;

  const r3 = await sb.from("variantes").upsert(
    variantes.map((v) => ({
      id: v.id, producto_id: v.productoId, sku: v.sku, color: v.color, capacidad_gb: v.capacidadGB,
      precio_cop: v.precioCOP, stock: v.stock, activa: v.activa, precio_provisional: v.precioProvisional,
    })),
  );
  if (r3.error) throw r3.error;

  console.log(`✓ ${categorias.length} categorías, ${productos.length} productos, ${variantes.length} variantes`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
