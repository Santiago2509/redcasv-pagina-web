"use client";
import Link from "next/link";
import { VisualProducto } from "@/components/catalogo/VisualProducto";
import { BotonEnlace } from "@/components/ui/Boton";
import { TIENDA } from "@/config/tienda";
import { useCarrito } from "@/hooks/datos";
import { formatoCapacidad, formatoCOP } from "@/lib/dominio/catalogo";

export default function PaginaCarrito() {
  const { resumen, cambiarCantidad, quitar } = useCarrito();

  if (!resumen) return <div className="contenedor h-[60vh] animate-pulse" />;

  if (resumen.lineas.length === 0) {
    return (
      <div className="contenedor py-24 text-center">
        <h1 className="text-3xl font-extralight tracking-tight md:text-4xl">Tu carrito está vacío.</h1>
        <p className="mt-3 text-niebla">Elige un modelo y lo importamos para ti.</p>
        <BotonEnlace href="/categorias/iphone" className="mt-8">Ver iPhone</BotonEnlace>
      </div>
    );
  }

  return (
    <div className="contenedor grid gap-12 pt-10 md:grid-cols-[1fr_22rem] md:pt-14">
      <section>
        <h1 className="text-3xl font-extralight tracking-tight md:text-4xl">Carrito</h1>
        <ul className="mt-8 divide-y divide-linea border-y border-linea">
          {resumen.lineas.map(({ item, producto, variante, subtotalCOP, modalidad, problema }) => (
            <li key={variante.id} className="flex gap-4 py-6">
              <Link href={`/productos/${producto.slug}?color=${encodeURIComponent(variante.color)}&cap=${variante.capacidadGB ?? ""}`}>
                <VisualProducto producto={producto} color={variante.color} tamano="mini" className="size-20 rounded-xl md:size-24" />
              </Link>
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex justify-between gap-4">
                  <h2 className="text-lg leading-snug font-normal">{producto.nombre}</h2>
                  <p className="text-lg whitespace-nowrap">{formatoCOP(subtotalCOP)}</p>
                </div>
                <p className="text-sm text-niebla">
                  {[formatoCapacidad(variante.capacidadGB), variante.color].filter(Boolean).join(", ")} ·{" "}
                  {modalidad === "inmediata" ? "En bodega" : "Bajo pedido"}
                </p>
                {problema && <p className="text-sm text-error">{problema}</p>}
                <div className="mt-2 flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm text-niebla">
                    Cantidad
                    <select
                      value={item.cantidad}
                      onChange={(e) => cambiarCantidad(variante.id, Number(e.target.value))}
                      className="rounded-full border border-linea bg-superficie px-3 py-1 text-hueso"
                    >
                      {Array.from({ length: TIENDA.maxUnidadesPorItem }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <button type="button" onClick={() => quitar(variante.id)} className="text-sm text-niebla underline-offset-4 hover:text-error hover:underline">
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="md:pt-[4.25rem]">
        <div className="rounded-2xl border border-linea bg-superficie p-6 md:sticky md:top-24">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-niebla">Subtotal</dt><dd>{formatoCOP(resumen.subtotalCOP)}</dd></div>
            <div className="flex justify-between"><dt className="text-niebla">Envío</dt><dd className="text-lima">Incluido</dd></div>
            <div className="flex justify-between border-t border-linea pt-3 text-lg"><dt>Total</dt><dd>{formatoCOP(resumen.totalCOP)}</dd></div>
          </dl>
          <div className="mt-5 rounded-xl bg-negro/60 p-4 text-sm">
            <div className="flex justify-between"><span className="text-niebla">Pagas al pedir</span><span className="text-lima">{formatoCOP(resumen.anticipoCOP)}</span></div>
            <div className="mt-1.5 flex justify-between"><span className="text-niebla">Pagas al recibir</span><span>{formatoCOP(resumen.saldoCOP)}</span></div>
          </div>
          {resumen.bloqueado ? (
            <p className="mt-5 text-sm text-error">Quita los productos que ya no están disponibles para continuar.</p>
          ) : (
            <BotonEnlace href="/checkout" className="mt-5 w-full">Continuar con el pedido</BotonEnlace>
          )}
        </div>
      </aside>
    </div>
  );
}
