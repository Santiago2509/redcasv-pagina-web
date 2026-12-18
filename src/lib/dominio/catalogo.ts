/**
 * Reglas de negocio del catálogo. Funciones puras: no saben de IndexedDB ni de Supabase,
 * por eso se usan igual en ambos adaptadores y se prueban sin base de datos.
 */
import type {
  Categoria,
  FiltroProductos,
  ProductoConVariantes,
  Variante,
} from "@/types/dominio";

/** "iPhone 17 Pro Max" → "iphone-17-pro-max" */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Normaliza para búsqueda: sin tildes, minúsculas. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function formatoCapacidad(gb: number | null): string {
  if (gb == null) return "";
  return gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`;
}

export function formatoCOP(valor: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

export function variantesVendibles(p: ProductoConVariantes): Variante[] {
  return p.variantes.filter((v) => v.activa);
}

/** Precio "desde" que se muestra en la tarjeta: la variante activa más barata. */
export function precioDesde(p: ProductoConVariantes): number | null {
  const precios = variantesVendibles(p).map((v) => v.precioCOP);
  return precios.length ? Math.min(...precios) : null;
}

export function stockTotal(p: ProductoConVariantes): number {
  return variantesVendibles(p).reduce((s, v) => s + v.stock, 0);
}

export function estaDisponible(p: ProductoConVariantes): boolean {
  return p.activo && stockTotal(p) > 0;
}

/** Busca la variante exacta para la selección color + capacidad del usuario. */
export function resolverVariante(
  p: ProductoConVariantes,
  color: string,
  capacidadGB: number | null,
): Variante | undefined {
  return p.variantes.find(
    (v) => v.activa && v.color === color && v.capacidadGB === capacidadGB,
  );
}

/** Capacidades ofrecidas para un color (para deshabilitar botones que no existen). */
export function capacidadesPorColor(p: ProductoConVariantes, color: string): number[] {
  return [
    ...new Set(
      variantesVendibles(p)
        .filter((v) => v.color === color && v.capacidadGB != null)
        .map((v) => v.capacidadGB as number),
    ),
  ].sort((a, b) => a - b);
}

/** IDs de una categoría y todas sus descendientes. */
export function idsConDescendientes(categorias: Categoria[], raizId: string): Set<string> {
  const ids = new Set([raizId]);
  let agregado = true;
  while (agregado) {
    agregado = false;
    for (const c of categorias) {
      if (c.padreId && ids.has(c.padreId) && !ids.has(c.id)) {
        ids.add(c.id);
        agregado = true;
      }
    }
  }
  return ids;
}

/** Árbol de categorías ordenado, para menús. */
export interface NodoCategoria extends Categoria {
  hijas: NodoCategoria[];
}
export function arbolCategorias(categorias: Categoria[]): NodoCategoria[] {
  const activas = categorias.filter((c) => c.activa);
  const construir = (padreId: string | null): NodoCategoria[] =>
    activas
      .filter((c) => c.padreId === padreId)
      .sort((a, b) => a.orden - b.orden)
      .map((c) => ({ ...c, hijas: construir(c.id) }));
  return construir(null);
}

/**
 * Aplica filtros y orden en memoria. El adaptador local lo usa directamente;
 * el de Supabase traduce lo que puede a SQL y usa esto para el resto.
 */
export function filtrarProductos(
  productos: ProductoConVariantes[],
  filtro: FiltroProductos = {},
  categorias: Categoria[] = [],
): ProductoConVariantes[] {
  let res = productos;

  if (!filtro.incluirInactivos) res = res.filter((p) => p.activo);

  if (filtro.categoriaId) {
    const ids =
      filtro.incluirSubcategorias !== false
        ? idsConDescendientes(categorias, filtro.categoriaId)
        : new Set([filtro.categoriaId]);
    res = res.filter((p) => ids.has(p.categoriaId));
  }

  if (filtro.texto?.trim()) {
    const terminos = normalizar(filtro.texto).split(/\s+/);
    res = res.filter((p) => {
      const pajar = normalizar(
        [p.nombre, p.descripcion, ...p.colores.map((c) => c.nombre), ...p.variantes.map((v) => v.sku)].join(" "),
      );
      return terminos.every((t) => pajar.includes(t));
    });
  }

  if (filtro.generaciones?.length) {
    res = res.filter((p) => p.generacion != null && filtro.generaciones!.includes(p.generacion));
  }

  // Los filtros por variante exigen que AL MENOS UNA variante cumpla todos a la vez.
  const filtraVariante =
    filtro.capacidadesGB?.length ||
    filtro.colores?.length ||
    filtro.precioMin != null ||
    filtro.precioMax != null ||
    filtro.soloDisponibles;

  if (filtraVariante) {
    res = res.filter((p) =>
      variantesVendibles(p).some(
        (v) =>
          (!filtro.capacidadesGB?.length || (v.capacidadGB != null && filtro.capacidadesGB.includes(v.capacidadGB))) &&
          (!filtro.colores?.length || filtro.colores.includes(v.color)) &&
          (filtro.precioMin == null || v.precioCOP >= filtro.precioMin) &&
          (filtro.precioMax == null || v.precioCOP <= filtro.precioMax) &&
          (!filtro.soloDisponibles || v.stock > 0),
      ),
    );
  }

  if (filtro.soloDestacados) res = res.filter((p) => p.destacado);

  const orden = filtro.orden ?? "relevancia";
  const conPrecio = (p: ProductoConVariantes) => precioDesde(p) ?? Number.MAX_SAFE_INTEGER;
  res = [...res].sort((a, b) => {
    switch (orden) {
      case "precio-asc":
        return conPrecio(a) - conPrecio(b);
      case "precio-desc":
        return conPrecio(b) - conPrecio(a);
      case "nuevos":
        return (b.generacion ?? 0) - (a.generacion ?? 0) || b.creadoEn.localeCompare(a.creadoEn);
      default:
        // Relevancia: generación más reciente → destacados → disponibles → precio menor
        return (
          (b.generacion ?? 0) - (a.generacion ?? 0) ||
          Number(b.destacado) - Number(a.destacado) ||
          Number(estaDisponible(b)) - Number(estaDisponible(a)) ||
          conPrecio(a) - conPrecio(b)
        );
    }
  });

  return res;
}

/** Facetas disponibles para pintar los filtros a partir del resultado actual. */
export function facetas(productos: ProductoConVariantes[]) {
  const vs = productos.flatMap(variantesVendibles);
  const precios = vs.map((v) => v.precioCOP);
  return {
    generaciones: [...new Set(productos.map((p) => p.generacion).filter((g): g is number => g != null))].sort((a, b) => b - a),
    capacidadesGB: [...new Set(vs.map((v) => v.capacidadGB).filter((c): c is number => c != null))].sort((a, b) => a - b),
    colores: [...new Set(vs.map((v) => v.color))].sort(),
    precioMin: precios.length ? Math.min(...precios) : 0,
    precioMax: precios.length ? Math.max(...precios) : 0,
  };
}
