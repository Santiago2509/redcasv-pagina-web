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

export function useCategorias() {
  const categorias = useLiveQuery(() => repos().catalogo.listarCategorias(), []);
  return { categorias, arbol: categorias ? arbolCategorias(categorias) : undefined, cargando: !categorias };
}

export function useProductos(filtro: FiltroProductos = {}) {
  const clave = JSON.stringify(filtro);
  const productos = useLiveQuery(() => repos().catalogo.listarProductos(filtro), [clave]);
  return { productos, cargando: !productos };
}

export function useProducto(slug: string) {
  // null = no existe; undefined = cargando
  const producto = useLiveQuery(() => repos().catalogo.obtenerProducto(slug), [slug]);
  return { producto, cargando: producto === undefined };
}

export function useCarrito() {
  const datos = useLiveQuery(async () => {
    const r = repos();
    const [items, productos] = await Promise.all([r.carrito.obtener(), r.catalogo.listarProductos({ incluirInactivos: true })]);
    return resumirCarrito(items, productos);
  }, []);
  const r = repos().carrito;
  return {
    resumen: datos,
    cargando: !datos,
    agregar: r.agregar,
    cambiarCantidad: r.cambiarCantidad,
    quitar: r.quitar,
    vaciar: r.vaciar,
  };
}

export function usePedidos(estado?: Parameters<ReturnType<typeof repos>["pedidos"]["listar"]>[0]) {
  const pedidos = useLiveQuery(() => repos().pedidos.listar(estado), [estado?.estado]);
  return { pedidos, cargando: !pedidos };
}
