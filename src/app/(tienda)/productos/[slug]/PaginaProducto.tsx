"use client";
/**
 * Ficha de producto. Lógica de selección (docs/flujos.md §2):
 *  1. color y capacidad de la URL si existen y son válidos
 *  2. si no, primera variante con bodega; si no hay bodega, la primera activa
 *  3. al cambiar de color, se conserva la capacidad si existe en ese color
 */
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { GrillaProductos } from "@/components/catalogo/TarjetaProducto";
import { VisualProducto } from "@/components/catalogo/VisualProducto";
import { Boton, BotonEnlace } from "@/components/ui/Boton";
import { TIENDA } from "@/config/tienda";
import { vitrinaDe } from "@/data/vitrinas";
import { useProducto, useProductos, useTasa } from "@/hooks/datos";
import { repos } from "@/lib/datos";
import {
  capacidadesPorColor,
  formatoCapacidad,
  formatoCOP,
  resolverVariante,
  variantesVendibles,
} from "@/lib/dominio/catalogo";
import { dividirPago, enlaceWhatsApp } from "@/lib/dominio/pedidos";

function Ficha({ slug: slugProp }: { slug?: string }) {
  const rutaParams = useParams<{ slug: string }>();
  const slug = slugProp ?? rutaParams.slug;
  const params = useSearchParams();
  const { producto, cargando } = useProducto(slug);
  const { tasa } = useTasa();
  const { productos: relacionados } = useProductos(
    producto?.generacion ? { generaciones: [producto.generacion] } : { categoriaId: producto?.categoriaId },
  );
  const [cantidad, setCantidad] = useState(1);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  const seleccion = useMemo(() => {
    if (!producto) return null;
    const vendibles = variantesVendibles(producto);
    if (!vendibles.length) return null;
    const porDefecto = vendibles.find((v) => v.stock > 0) ?? vendibles[0];
    const color = producto.colores.some((c) => c.nombre === params.get("color"))
      ? params.get("color")!
      : porDefecto.color;
    const caps = capacidadesPorColor(producto, color);
    const capUrl = Number(params.get("cap"));
    const cap = caps.includes(capUrl) ? capUrl : caps.includes(porDefecto.capacidadGB ?? -1) ? porDefecto.capacidadGB : caps[0] ?? null;
    return { color, cap, caps, variante: resolverVariante(producto, color, cap ?? null) };
  }, [producto, params]);

  if (cargando) return <div className="contenedor h-[70vh] animate-pulse" aria-label="Cargando producto" />;
  if (!producto || !seleccion) {
    return (
      <div className="contenedor py-24 text-center">
        <h1 className="text-3xl font-light">No encontramos este producto.</h1>
        <Link href="/" className="mt-6 inline-block text-lima underline underline-offset-4">Ver el catálogo</Link>
      </div>
    );
  }

  const { color, cap, caps, variante } = seleccion;
  const elegir = (c: string, gb: number | null) => {
    const nuevasCaps = capacidadesPorColor(producto, c);
    const g = gb != null && nuevasCaps.includes(gb) ? gb : nuevasCaps[0];
    const p = new URLSearchParams({ color: c, ...(g != null ? { cap: String(g) } : {}) });
    // Cambia la URL sin pedir nada al servidor (sirve también en GitHub Pages)
    window.history.replaceState(null, "", `?${p}`);
    setAviso(null);
  };

  const enBodega = variante ? variante.stock >= cantidad : false;
  const pago = variante ? dividirPago(variante.precioCOP * cantidad) : null;

  const agregar = async () => {
    if (!variante) return;
    try {
      await repos().carrito.agregar({ varianteId: variante.id, productoId: producto.id, cantidad });
      setAviso({ tipo: "ok", texto: `Agregaste ${producto.nombre} ${formatoCapacidad(variante.capacidadGB)} ${variante.color}.` });
    } catch (e) {
      setAviso({ tipo: "error", texto: e instanceof Error ? e.message : "No se pudo agregar" });
    }
  };

  const textoWA = `Hola Redcasv, me interesa el ${producto.nombre} ${formatoCapacidad(cap)} en ${color}. ¿Me ayudan con el pedido?`;

  const vitrina = vitrinaDe(producto.slug);
  return (
    <>
      <div className="contenedor grid gap-10 pt-8 md:grid-cols-[1.1fr_1fr] md:gap-14 md:pt-12">
        <div className="md:sticky md:top-24 md:self-start">
          <VisualProducto producto={producto} color={color} tamano="ficha" className="aspect-square rounded-[2rem] border border-linea" />
          {producto.imagenes.length > 1 && (
            <p className="mt-3 text-center text-sm text-niebla">{producto.imagenes.length} fotos</p>
          )}
        </div>

        <div>
          <nav aria-label="Ruta" className="text-sm text-niebla">
            <Link href="/" className="hover:text-hueso">Inicio</Link>
            {producto.generacion && (
              <>
                <span className="mx-2" aria-hidden="true">/</span>
                <Link href={`/categorias/iphone-${producto.generacion}`} className="hover:text-hueso">iPhone {producto.generacion}</Link>
              </>
            )}
          </nav>
          <h1 className="mt-4 text-[2.5rem] leading-none font-extralight tracking-[-0.03em] md:text-[3.5rem]">{producto.nombre}</h1>
          <p className="mt-4 max-w-md leading-relaxed text-niebla">{producto.descripcion}</p>
          {vitrina && (
            <Link href={`/presentacion/${vitrina.slug}`} className="mt-3 inline-flex items-center gap-1 text-lima hover:underline">
              Ver la presentación del {vitrina.nombre} <span aria-hidden="true">›</span>
            </Link>
          )}

          {/* Precio */}
          <div className="mt-8 border-y border-linea py-6">
            {variante ? (
              <>
                <p className="text-3xl font-light tracking-tight">{formatoCOP(variante.precioCOP)}</p>
                {variante.precioAnteriorCOP && variante.precioAnteriorCOP > variante.precioCOP && (
                  <p className="mt-1 text-sm text-niebla line-through">{formatoCOP(variante.precioAnteriorCOP)}</p>
                )}
                {pago && (
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-niebla">Pagas al pedir (50%)</dt>
                      <dd className="mt-0.5 text-lg text-lima">{formatoCOP(pago.anticipoCOP)}</dd>
                    </div>
                    <div>
                      <dt className="text-niebla">Pagas al recibir</dt>
                      <dd className="mt-0.5 text-lg">{formatoCOP(pago.saldoCOP)}</dd>
                    </div>
                  </dl>
                )}
                <p className="mt-4 text-sm text-niebla">
                  Envío incluido a todo Colombia ·{" "}
                  {enBodega ? `En bodega, entrega en ${TIENDA.entregaInmediata}` : `Bajo pedido, entrega en ${TIENDA.entregaBajoPedido}`}
                </p>
                {variante.precioUSD != null && tasa && tasa.fuente !== "referencia" && (
                  <p className="mt-1 text-xs text-niebla">
                    Precio en pesos con el dólar de hoy ({tasa.fuente === "trm" ? "TRM" : "tasa"} {formatoCOP(tasa.valorCOP)}). Puede variar según el dólar.
                  </p>
                )}
              </>
            ) : (
              <p className="text-niebla">Esta combinación no está disponible.</p>
            )}
          </div>

          {/* Color */}
          <fieldset className="mt-8">
            <legend className="text-sm text-niebla">
              Color <span className="text-hueso">{color}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-3">
              {producto.colores.map((c) => (
                <button
                  key={c.nombre}
                  type="button"
                  onClick={() => elegir(c.nombre, cap ?? null)}
                  aria-pressed={c.nombre === color}
                  aria-label={c.nombre}
                  title={c.nombre}
                  className={`size-10 rounded-full ring-offset-2 ring-offset-negro transition-shadow ${
                    c.nombre === color ? "ring-2 ring-lima" : "ring-1 ring-hueso/25 hover:ring-hueso/60"
                  }`}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </fieldset>

          {/* Capacidad */}
          {caps.length > 0 && (
            <fieldset className="mt-8">
              <legend className="text-sm text-niebla">Capacidad</legend>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {caps.map((gb) => (
                  <button
                    key={gb}
                    type="button"
                    onClick={() => elegir(color, gb)}
                    aria-pressed={gb === cap}
                    className={`rounded-xl border px-3 py-3 text-base transition-colors ${
                      gb === cap ? "border-lima bg-lima/10 text-hueso" : "border-linea text-niebla hover:border-niebla hover:text-hueso"
                    }`}
                  >
                    {formatoCapacidad(gb)}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {/* Acciones */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-niebla">
              <span className="sr-only">Cantidad</span>
              <select
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
                className="rounded-full border border-linea bg-superficie px-4 py-3 text-base text-hueso focus:border-turquesa focus:outline-none"
              >
                {Array.from({ length: TIENDA.maxUnidadesPorItem }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
            <Boton onClick={agregar} disabled={!variante} className="flex-1 sm:flex-none">
              Agregar al pedido
            </Boton>
            <BotonEnlace href={enlaceWhatsApp(TIENDA.whatsapp, textoWA)} externo variante="secundario">
              Preguntar por WhatsApp
            </BotonEnlace>
          </div>
          <div aria-live="polite" className="min-h-6">
            {aviso && (
              <p className={`mt-4 text-sm ${aviso.tipo === "ok" ? "text-lima" : "text-error"}`}>
                {aviso.texto}{" "}
                {aviso.tipo === "ok" && (
                  <Link href="/carrito" className="text-hueso underline underline-offset-4">Ver carrito</Link>
                )}
              </p>
            )}
          </div>

          {/* Especificaciones */}
          <section className="mt-10">
            <h2 className="text-lg font-normal">Especificaciones</h2>
            <dl className="mt-4 divide-y divide-linea border-y border-linea">
              {Object.entries(producto.especificaciones).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-3 text-sm">
                  <dt className="text-niebla">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {variante && (
                <div className="grid grid-cols-[8rem_1fr] gap-4 py-3 text-sm">
                  <dt className="text-niebla">Referencia</dt>
                  <dd className="break-all">{variante.sku}</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-niebla">
              Para hacer válida la garantía, el equipo debe registrarse y activarse a nombre de quien lo compra.
            </p>
          </section>
        </div>
      </div>

      {relacionados && relacionados.filter((p) => p.id !== producto.id).length > 0 && (
        <section className="contenedor mt-24">
          <h2 className="text-2xl font-light tracking-tight">También de esta generación</h2>
          <div className="mt-8">
            <GrillaProductos productos={relacionados.filter((p) => p.id !== producto.id).slice(0, 4)} />
          </div>
        </section>
      )}
    </>
  );
}

export function PaginaProducto({ slug }: { slug?: string }) {
  return (
    <Suspense fallback={<div className="contenedor h-[70vh]" />}>
      <Ficha slug={slug} />
    </Suspense>
  );
}
