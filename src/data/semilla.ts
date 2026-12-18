/**
 * Convierte el catálogo declarativo en registros de dominio listos para insertar.
 * Se usa al abrir la tienda por primera vez en modo local, y como fuente del
 * script de semilla para Supabase.
 */
import { TIENDA } from "@/config/tienda";
import { slugify } from "@/lib/dominio/catalogo";
import type { Categoria, Producto, Variante } from "@/types/dominio";
import { MODELOS_IPHONE } from "./catalogo-iphone";

/** Versión de la semilla: subirla fuerza re-sembrar bases locales vacías de catálogo. */
export const VERSION_SEMILLA = 1;

const AHORA = "2026-12-18T00:00:00.000Z";

export const CATEGORIAS_SEMILLA: Categoria[] = [
  { id: "cat-iphone", slug: "iphone", nombre: "iPhone", padreId: null, orden: 1, activa: true },
  { id: "cat-iphone-18", slug: "iphone-18", nombre: "iPhone 18", padreId: "cat-iphone", orden: 1, activa: true },
  { id: "cat-iphone-17", slug: "iphone-17", nombre: "iPhone 17", padreId: "cat-iphone", orden: 2, activa: true },
  { id: "cat-iphone-16", slug: "iphone-16", nombre: "iPhone 16", padreId: "cat-iphone", orden: 3, activa: true },
  { id: "cat-iphone-15", slug: "iphone-15", nombre: "iPhone 15", padreId: "cat-iphone", orden: 4, activa: true },
  { id: "cat-accesorios", slug: "accesorios", nombre: "Accesorios", padreId: null, orden: 2, activa: true },
  { id: "cat-fundas", slug: "fundas", nombre: "Fundas", padreId: "cat-accesorios", orden: 1, activa: true },
  { id: "cat-carga", slug: "cargadores-y-cables", nombre: "Cargadores y cables", padreId: "cat-accesorios", orden: 2, activa: true },
  { id: "cat-magsafe", slug: "magsafe", nombre: "MagSafe", padreId: "cat-accesorios", orden: 3, activa: true },
  { id: "cat-audio", slug: "audio", nombre: "Audio", padreId: "cat-accesorios", orden: 4, activa: true },
  { id: "cat-protectores", slug: "protectores", nombre: "Protectores de pantalla", padreId: "cat-accesorios", orden: 5, activa: true },
  { id: "cat-camaras", slug: "camaras", nombre: "Cámaras", padreId: null, orden: 3, activa: true },
  { id: "cat-insta360", slug: "insta360", nombre: "Insta360", padreId: "cat-camaras", orden: 1, activa: true },
];

/** USD → COP redondeado hacia arriba a la decena de mil. */
export function precioProvisionalCOP(usd: number): number {
  const bruto = usd * TIENDA.trmReferencia;
  return Math.ceil(bruto / TIENDA.redondeoCOP) * TIENDA.redondeoCOP;
}

export function construirSemilla(): { categorias: Categoria[]; productos: Producto[]; variantes: Variante[] } {
  const productos: Producto[] = [];
  const variantes: Variante[] = [];

  for (const m of MODELOS_IPHONE) {
    const productoId = `prd-${m.slug}`;
    const capacidades = Object.keys(m.usd).map(Number).sort((a, b) => a - b);

    productos.push({
      id: productoId,
      slug: m.slug,
      nombre: m.nombre,
      categoriaId: `cat-iphone-${m.generacion}`,
      tipo: "iphone",
      generacion: m.generacion,
      descripcion: m.descripcion,
      especificaciones: m.especificaciones,
      colores: m.colores,
      imagenes: [], // Redcasv sube las fotos desde el panel
      destacado: !!m.destacado,
      nuevo: m.generacion === 18,
      activo: true,
      precioReferenciaUSD: m.usd[capacidades[0]],
      creadoEn: AHORA,
      actualizadoEn: AHORA,
    });

    for (const color of m.colores) {
      for (const gb of capacidades) {
        variantes.push({
          id: `var-${m.slug}-${slugify(color.nombre)}-${gb}`,
          productoId,
          sku: `${m.slug}-${gb}-${slugify(color.nombre)}`.toUpperCase(),
          color: color.nombre,
          capacidadGB: gb,
          precioCOP: precioProvisionalCOP(m.usd[gb]),
          stock: TIENDA.stockDemo,
          activa: true,
          precioProvisional: true,
        });
      }
    }
  }

  return { categorias: CATEGORIAS_SEMILLA, productos, variantes };
}
