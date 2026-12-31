"use client";
import Link from "next/link";
import { enlaceProducto } from "@/data/vitrinas";
import { Franja } from "@/components/layout/Franja";
import { Ondas } from "@/components/layout/Ondas";
import { GrillaProductos } from "@/components/catalogo/TarjetaProducto";
import { VisualProducto } from "@/components/catalogo/VisualProducto";
import { BotonEnlace } from "@/components/ui/Boton";
import { PantallaCarga } from "@/components/marca/PantallaCarga";
import { TIENDA } from "@/config/tienda";
import { useCategorias, useProducto, useProductos } from "@/hooks/datos";
import { formatoCOP, precioDesde } from "@/lib/dominio/catalogo";
import { dividirPago } from "@/lib/dominio/pedidos";
import { conBase } from "@/lib/rutas";
import { useTema } from "@/hooks/tema";

const PASOS = [
  { titulo: "Eliges y separas tu equipo", texto: "Seleccionas el modelo, color y capacidad. Confirmas tu pedido con un anticipo del 50%." },
  { titulo: "Gestionamos la importación", texto: "Compramos tu equipo directamente en Estados Unidos y coordinamos su importación." },
  { titulo: "Nacionalizamos tu equipo", texto: "Realizamos el proceso aduanero correspondiente en Colombia y te mantenemos informado sobre el avance de tu pedido." },
  { titulo: "Recibes y completas el pago", texto: "Entregamos tu equipo en tu ciudad sin costo de envío. Pagas el 50% restante al momento de recibirlo." },
];

export default function Inicio() {
  const { producto: estrella } = useProducto("iphone-18-pro");
  const { tema } = useTema();
  const { productos: g18 } = useProductos({ categoriaId: "cat-iphone-18" });
  const { productos: macs } = useProductos({ categoriaId: "cat-mac" });
  const { productos: ipads } = useProductos({ categoriaId: "cat-ipad" });
  const destacadosMacIpad = [...(macs ?? []), ...(ipads ?? [])].filter((p) => p.destacado && p.activo).slice(0, 8);
  const { productos: g17 } = useProductos({ categoriaId: "cat-iphone-17" });
  const { productos: anteriores } = useProductos({ generaciones: [16, 15], orden: "nuevos" });
  const { arbol } = useCategorias();
  const accesorios = arbol?.find((c) => c.slug === "accesorios");

  const desde = estrella ? precioDesde(estrella) : null;

  return (
    <>
      <PantallaCarga />
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden">
        <Ondas className="absolute inset-x-0 top-[38%] -z-0 h-[46%] w-[200%] opacity-60 md:top-[30%] md:h-[60%]" id="hero" />
        <div className="contenedor relative grid items-center gap-10 pt-12 pb-16 md:grid-cols-[1.05fr_1fr] md:pt-20 md:pb-24">
          <div className="max-w-xl">
            <h1 className="text-[2.6rem] leading-[1.02] font-extralight tracking-[-0.035em] md:text-5xl lg:text-[5.5rem]">
              Tu próximo iPhone, nosotros lo traemos para ti.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-niebla">
              Estrena iPhone con nuestro servicio de importación. Realiza el 50% del pago al confirmar tu pedido y el 50% restante al momento de recibirlo. El envío a tu ciudad no tiene costo.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <BotonEnlace href="/categorias/iphone-18">Ver iPhone 18</BotonEnlace>
              <BotonEnlace href="#como-comprar" variante="secundario">
                Cómo comprar
              </BotonEnlace>
            </div>
          </div>

          {estrella && (
            <Link href={enlaceProducto(estrella.slug)} className="group relative block">
              <VisualProducto
                producto={estrella}
                color="Burdeos"
                tamano="ficha"
                sinSufijo
                className="aspect-square rounded-[2rem] border border-linea bg-superficie/60 backdrop-blur-sm"
              />
              {desde != null && (
                <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4 rounded-2xl bg-negro/70 px-5 py-4 backdrop-blur-md md:right-6 md:bottom-6 md:left-6">
                  <div>
                    <p className="text-base">{estrella.nombre}</p>
                    <p className="text-sm text-niebla">Desde {formatoCOP(desde)}</p>
                  </div>
                  <p className="text-right text-sm text-niebla">
                    Hoy pagas
                    <span className="block text-lg text-lima">{formatoCOP(dividirPago(desde).anticipoCOP)}</span>
                  </p>
                </div>
              )}
            </Link>
          )}
        </div>
      </section>

      {/* ───────── Cómo comprar ───────── */}
      <section id="como-comprar" className="scroll-mt-24 border-y border-linea bg-superficie/50">
        <div className="contenedor py-16 md:py-20">
          <h2 className="max-w-lg text-2xl leading-tight font-light tracking-tight md:text-3xl">
            Así funciona tu compra en REDCASV
          </h2>
          <p className="mt-3 max-w-xl text-niebla">Realiza el 50% del pago al confirmar tu pedido y el 50% restante al momento de recibirlo.</p>
          <ol className="relative mt-12 grid gap-10 md:grid-cols-4 md:gap-6">
            <div className="bg-franja absolute top-[1.1rem] right-0 left-0 hidden h-px md:block" aria-hidden="true" />
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="relative flex gap-4 md:block">
                <span className="bg-franja relative grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-tinta">
                  {i + 1}
                </span>
                <div className="md:mt-5">
                  <h3 className="text-lg font-normal">{p.titulo}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-niebla">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-12 text-sm text-niebla">
            Entrega estimada: de {TIENDA.entregaBajoPedido}.
          </p>
        </div>
      </section>

      {/* ───────── iPhone 18 ───────── */}
      <section className="contenedor mt-20">
        <Franja titulo="iPhone 18" detalle="Lo más nuevo de Apple" enlace={{ href: "/categorias/iphone-18", texto: "Ver todos" }} />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Link href="/presentacion/iphone-18-pro-max" className="group relative block overflow-hidden rounded-[2rem] border border-linea bg-black text-[#ecf1ec]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={conBase("/vitrina/iphone-18-pro-max/highlights-colors.webp")} alt="" className="aspect-[4/3] w-full object-contain pt-28 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-x-0 top-0 p-7 text-center">
              <p className="text-3xl font-semibold tracking-tight">iPhone 18 Pro Max</p>
              <p className="mt-1 texto-franja text-lg">Pro, todavía más lejos.</p>
              <p className="mt-3 text-sm text-[#8d9c99] group-hover:text-white">Ver presentación ›</p>
            </div>
          </Link>
          <Link href="/presentacion/iphone-duo" className="group relative block overflow-hidden rounded-[2rem] border border-linea bg-negro">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={conBase(`/vitrina/iphone-duo/hero-display${tema === "claro" ? "" : "-oscuro"}.webp`)} alt="" className="aspect-[4/3] w-full object-contain pt-24 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-x-0 top-0 p-7 text-center">
              <p className="text-3xl font-semibold tracking-tight">iPhone Duo</p>
              <p className="mt-1 text-lg">El primer iPhone plegable.</p>
              <p className="mt-3 text-sm text-niebla group-hover:text-hueso">Ver presentación ›</p>
            </div>
          </Link>
        </div>
        <div className="mt-8">
          <GrillaProductos productos={g18} />
        </div>
      </section>

      {/* ───────── iPhone 17 ───────── */}
      <section className="contenedor mt-24">
        <Franja titulo="iPhone 17" detalle="iPhone Air, 17 y 17e" enlace={{ href: "/categorias/iphone-17", texto: "Ver todos" }} />
        <div className="mt-8">
          <GrillaProductos productos={g17} />
        </div>
      </section>

      {/* ───────── Mac e iPad ───────── */}
      <section className="contenedor mt-24">
        <Franja titulo="Mac e iPad" detalle="Lo último de Apple, también a pedido" enlace={{ href: "/categorias/mac", texto: "Ver los Mac" }} />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Link href="/presentacion/macbook-pro-proled-xdr" className="group relative block overflow-hidden rounded-[2rem] border border-linea bg-black text-[#ecf1ec]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={conBase("/vitrina/macbook-pro-proled-xdr/highlights-proled.webp")} alt="" className="aspect-[4/3] w-full object-cover pt-24 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-x-0 top-0 p-7 text-center">
              <p className="text-3xl font-semibold tracking-tight">MacBook Pro ProLED XDR</p>
              <p className="mt-1 texto-franja text-lg">Una pantalla hecha realidad.</p>
              <p className="mt-3 text-sm text-[#8d9c99] group-hover:text-white">Ver presentación ›</p>
            </div>
          </Link>
          <Link href="/presentacion/ipad-mini" className="group relative block overflow-hidden rounded-[2rem] border border-linea bg-negro">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={conBase(`/vitrina/ipad-mini/pv-display${tema === "claro" ? "" : "-oscuro"}.webp`)} alt="" className="aspect-[4/3] w-full object-contain pt-20 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-x-0 top-0 p-7 text-center">
              <p className="text-3xl font-semibold tracking-tight">iPad mini</p>
              <p className="mt-1 text-lg">Mucho más que pequeño.</p>
              <p className="mt-3 text-sm text-niebla group-hover:text-hueso">Ver presentación ›</p>
            </div>
          </Link>
        </div>
        <div className="mt-8">
          <GrillaProductos productos={destacadosMacIpad} />
        </div>
      </section>

      {/* ───────── Generaciones anteriores ───────── */}
      <section className="contenedor mt-24">
        <Franja titulo="iPhone 16" detalle="Generación anterior, nuevo" />
        <ul className="mt-8 divide-y divide-linea border-y border-linea">
          {anteriores?.map((p) => {
            const d = precioDesde(p);
            return (
              <li key={p.id}>
                <Link
                  href={enlaceProducto(p.slug)}
                  className="group flex items-center gap-4 py-4 transition-colors hover:bg-superficie/60 md:gap-6 md:px-2"
                >
                  <VisualProducto producto={p} tamano="mini" className="size-16 shrink-0 rounded-xl md:size-20" />
                  <span className="flex-1 text-lg font-light md:text-xl">{p.nombre}</span>
                  <span className="hidden gap-1 sm:flex" aria-hidden="true">
                    {p.colores.map((c) => (
                      <span key={c.nombre} className="size-3 rounded-full ring-1 ring-hueso/20" style={{ background: c.hex }} />
                    ))}
                  </span>
                  {d != null && <span className="w-32 text-right text-sm text-niebla md:w-40">Desde {formatoCOP(d)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ───────── Accesorios ───────── */}
      {accesorios && (
        <section className="contenedor mt-24">
          <Franja titulo="Accesorios" detalle="Para completar tu equipo" />
          <div className="mt-8 flex flex-wrap gap-3">
            {accesorios.hijas.map((c) => (
              <Link
                key={c.id}
                href={`/categorias/${c.slug}`}
                className="rounded-full border border-linea px-5 py-2.5 text-base text-niebla transition-colors hover:border-lima hover:text-hueso"
              >
                {c.nombre}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
