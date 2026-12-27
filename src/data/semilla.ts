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
export const VERSION_SEMILLA = 2;

const AHORA = "2026-12-18T00:00:00.000Z";


/**
 * Categorías que aparecen en el menú superior (Mac, iPad, Watch, AirPods, Hogar).
 * Se agregaron en la versión 2 de la semilla; db.ts las inserta también en
 * navegadores que ya tenían la tienda abierta.
 */
const raiz = (id: string, slug: string, nombre: string, orden: number): Categoria => ({ id, slug, nombre, padreId: null, orden, activa: true });
const hija = (padreId: string, slug: string, nombre: string, orden: number): Categoria => ({
  id: `cat-${slug}`, slug, nombre, padreId, orden, activa: true,
});
export const CATEGORIAS_MENU: Categoria[] = [
  raiz("cat-mac", "mac", "Mac", 4),
  hija("cat-mac", "macbook-air", "MacBook Air", 1),
  hija("cat-mac", "macbook-pro", "MacBook Pro", 2),
  hija("cat-mac", "imac", "iMac", 3),
  hija("cat-mac", "mac-mini", "Mac mini", 4),
  hija("cat-mac", "mac-studio", "Mac Studio", 5),
  hija("cat-mac", "pantallas", "Pantallas", 6),
  raiz("cat-ipad", "ipad", "iPad", 5),
  hija("cat-ipad", "ipad-pro", "iPad Pro", 1),
  hija("cat-ipad", "ipad-air", "iPad Air", 2),
  hija("cat-ipad", "ipad-estandar", "iPad", 3),
  hija("cat-ipad", "ipad-mini", "iPad mini", 4),
  hija("cat-ipad", "apple-pencil", "Apple Pencil", 5),
  hija("cat-ipad", "teclados-ipad", "Teclados para iPad", 6),
  raiz("cat-watch", "apple-watch", "Apple Watch", 6),
  hija("cat-watch", "apple-watch-series", "Apple Watch Series", 1),
  hija("cat-watch", "apple-watch-ultra", "Apple Watch Ultra", 2),
  hija("cat-watch", "apple-watch-se", "Apple Watch SE", 3),
  hija("cat-watch", "correas", "Correas", 4),
  raiz("cat-airpods", "airpods", "AirPods", 7),
  hija("cat-airpods", "airpods-estandar", "AirPods", 1),
  hija("cat-airpods", "airpods-pro", "AirPods Pro", 2),
  hija("cat-airpods", "airpods-max", "AirPods Max", 3),
  raiz("cat-hogar", "hogar", "Hogar", 8),
  hija("cat-hogar", "apple-tv", "Apple TV", 1),
  hija("cat-hogar", "homepod", "HomePod", 2),
  hija("cat-hogar", "homepod-mini", "HomePod mini", 3),
];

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
  ...CATEGORIAS_MENU,
];

/** Precio en dólares de cada variante del catálogo semilla (id de variante → USD). */
export function preciosUSDSemilla(): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const m of MODELOS_IPHONE)
    for (const color of m.colores)
      for (const [gb, usd] of Object.entries(m.usd)) mapa.set(`var-${m.slug}-${slugify(color.nombre)}-${gb}`, usd);
  return mapa;
}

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
          precioUSD: m.usd[gb],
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
