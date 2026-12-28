"use client";
/**
 * Página "no encontrada". En GitHub Pages (sitio estático) también hace de respaldo:
 * GitHub sirve este archivo para cualquier ruta que no exista como archivo, así que
 * aquí se reconocen las fichas de productos creados desde el panel, las categorías
 * y los pedidos, y se muestran con la URL original.
 */
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { MarcoTienda } from "@/components/layout/MarcoTienda";
import { BASE } from "@/lib/rutas";
import { PaginaCategoria } from "./(tienda)/categorias/[slug]/PaginaCategoria";
import { PaginaPedido } from "./(tienda)/pedido/[codigo]/PaginaPedido";
import { PaginaProducto } from "./(tienda)/productos/[slug]/PaginaProducto";

const suscribir = () => () => {};
const rutaActual = () => window.location.pathname;

export default function NoEncontrada() {
  // null en el servidor; la ruta real en el navegador
  const pathname = useSyncExternalStore(suscribir, rutaActual, () => null);
  if (pathname === null) return <div className="min-h-screen" />;

  const ruta = (pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname).replace(/\/+$/, "");
  const [, seccion, valor] = ruta.match(/^\/(productos|categorias|pedido)\/([^/]+)$/) ?? [];
  const v = valor ? decodeURIComponent(valor) : "";

  return (
    <MarcoTienda>
      {seccion === "productos" ? (
        <PaginaProducto slug={v} />
      ) : seccion === "categorias" ? (
        <PaginaCategoria slug={v} />
      ) : seccion === "pedido" ? (
        <PaginaPedido codigo={v} />
      ) : (
        <div className="contenedor py-24 text-center">
          <h1 className="text-3xl font-light">Esta página no existe.</h1>
          <Link href="/" className="mt-6 inline-block text-lima underline underline-offset-4">
            Volver al inicio
          </Link>
        </div>
      )}
    </MarcoTienda>
  );
}
