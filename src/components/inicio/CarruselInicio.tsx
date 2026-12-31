"use client";
/**
 * Carrusel de la portada: iPhone, Mac e iPad que se van turnando solos (cada 5 s, con fundido).
 * Se detiene al pasar el mouse o al enfocar, y no avanza solo si la persona pidió reducir movimiento.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { VisualProducto } from "@/components/catalogo/VisualProducto";
import { enlaceProducto } from "@/data/vitrinas";
import { useProductos } from "@/hooks/datos";
import { formatoCOP, precioDesde } from "@/lib/dominio/catalogo";
import { dividirPago } from "@/lib/dominio/pedidos";
import type { ProductoConVariantes } from "@/types/dominio";

/** Qué se muestra y en qué color (si el producto ya no existe, se salta). */
export const DIAPOSITIVAS: { slug: string; color?: string }[] = [
  { slug: "iphone-18-pro", color: "Burdeos" },
  { slug: "macbook-pro-proled-xdr-14" },
  { slug: "ipad-mini", color: "Blanco estelar" },
  { slug: "iphone-duo" },
  { slug: "macbook-neo", color: "Cítrico" },
  { slug: "ipad-pro-11", color: "Plata" },
  { slug: "imac", color: "Azul" },
  { slug: "iphone-17" },
];

const INTERVALO = 5000;

export function CarruselInicio({ onCambio }: { onCambio?: (p: ProductoConVariantes) => void }) {
  const { productos } = useProductos();
  const items = DIAPOSITIVAS.flatMap((d) => {
    const p = productos?.find((x) => x.slug === d.slug);
    return p ? [{ ...d, producto: p }] : [];
  });
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const total = items.length;
  const actual = total ? i % total : 0;

  useEffect(() => {
    if (total < 2 || pausa || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % total), INTERVALO);
    return () => clearTimeout(t);
  }, [i, total, pausa]);

  const producto = items[actual]?.producto;
  useEffect(() => {
    if (producto) onCambio?.(producto);
  }, [producto, onCambio]);

  if (!total) return <div className="aspect-square animate-pulse rounded-[2rem] border border-linea bg-superficie/60" />;

  const ir = (n: number) => setI((n + total) % total);
  const desde = producto ? precioDesde(producto) : null;

  return (
    <div
      className="relative"
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)}
      onBlur={() => setPausa(false)}
      role="region"
      aria-roledescription="carrusel"
      aria-label="Equipos destacados"
    >
      <div className="relative aspect-square overflow-hidden rounded-[2rem] border border-linea bg-superficie/60 backdrop-blur-sm">
        {items.map((it, k) => (
          <Link
            key={it.slug}
            href={enlaceProducto(it.slug)}
            aria-hidden={k !== actual}
            tabIndex={k === actual ? 0 : -1}
            aria-label={it.producto.nombre}
            className={`absolute inset-0 transition-all duration-700 ease-out ${k === actual ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
          >
            <VisualProducto producto={it.producto} color={it.color} tamano="ficha" sinSufijo className="size-full" />
          </Link>
        ))}

        {producto && desde != null && (
          <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4 rounded-2xl bg-negro/70 px-5 py-4 backdrop-blur-md md:right-6 md:bottom-6 md:left-6">
            <div aria-live="polite">
              <p className="text-base">{producto.nombre}</p>
              <p className="text-sm text-niebla">Desde {formatoCOP(desde)}</p>
            </div>
            <p className="text-right text-sm text-niebla">
              Hoy pagas
              <span className="block text-lg text-lima">{formatoCOP(dividirPago(desde).anticipoCOP)}</span>
            </p>
          </div>
        )}

        {total > 1 && (
          <>
            <button type="button" onClick={() => ir(actual - 1)} aria-label="Anterior" className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-negro/60 text-hueso backdrop-blur-md transition hover:bg-negro/90">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
            </button>
            <button type="button" onClick={() => ir(actual + 1)} aria-label="Siguiente" className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-negro/60 text-hueso backdrop-blur-md transition hover:bg-negro/90">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {items.map((it, k) => (
            <button
              key={it.slug}
              type="button"
              onClick={() => ir(k)}
              aria-label={`Ver ${it.producto.nombre}`}
              aria-current={k === actual}
              className={`h-2 rounded-full transition-all duration-300 ${k === actual ? "w-6 bg-lima" : "w-2 bg-hueso/25 hover:bg-hueso/50"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
