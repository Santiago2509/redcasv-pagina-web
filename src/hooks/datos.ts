"use client";
/**
 * Hooks de lectura para la UI. Usan useLiveQuery de Dexie: en modo local la
 * pantalla se actualiza sola cuando cambian los datos (incluso desde otra pestaña).
 * En modo Supabase la consulta se ejecuta al montar y cuando cambian las dependencias.
 */
import { useLiveQuery } from "dexie-react-hooks";
import { repos } from "@/lib/datos";
import { arbolCategorias } from "@/lib/dominio/catalogo";
import { resumirCarrito } from "@/lib/dominio/pedidos";
import type { FiltroProductos } from "@/types/dominio";

/** IndexedDB solo existe en el navegador: en el render del servidor devolvemos "cargando". */
const enNavegador = typeof window !== "undefined";
function useVivo<T>(consulta: () => Promise<T>, deps: unknown[]): T | undefined {
  return useLiveQuery(() => (enNavegador ? consulta() : undefined), deps);
}

export function useCategorias() {
  const categorias = useVivo(() => repos().catalogo.listarCategorias(), []);
  return { categorias, arbol: categorias ? arbolCategorias(categorias) : undefined, cargando: !categorias };
}

export function useProductos(filtro: FiltroProductos = {}) {
  const clave = JSON.stringify(filtro);
  const productos = useVivo(() => repos().catalogo.listarProductos(filtro), [clave]);
  return { productos, cargando: !productos };
}

export function useProducto(slug: string) {
  // null = no existe; undefined = cargando
  const producto = useVivo(() => repos().catalogo.obtenerProducto(slug), [slug]);
  return { producto, cargando: producto === undefined };
}

export function useCarrito() {
  const datos = useVivo(async () => {
    const r = repos();
    const [items, productos] = await Promise.all([r.carrito.obtener(), r.catalogo.listarProductos({ incluirInactivos: true })]);
    return resumirCarrito(items, productos);
  }, []);
  return {
    resumen: datos,
    cargando: !datos,
    agregar: (...a: Parameters<ReturnType<typeof repos>["carrito"]["agregar"]>) => repos().carrito.agregar(...a),
    cambiarCantidad: (id: string, n: number) => repos().carrito.cambiarCantidad(id, n),
    quitar: (id: string) => repos().carrito.quitar(id),
    vaciar: () => repos().carrito.vaciar(),
  };
}

export function usePedidos(estado?: Parameters<ReturnType<typeof repos>["pedidos"]["listar"]>[0]) {
  const pedidos = useVivo(() => repos().pedidos.listar(estado), [estado?.estado]);
  return { pedidos, cargando: !pedidos };
}

/** Tasa del dólar vigente (la que usa la tienda para pasar los precios USD a pesos). */
export function useTasa() {
  const tasa = useVivo(() => repos().dolar.obtener(), []);
  return { tasa, cargando: !tasa };
}
