"use client";

/**
 * Presentación de producto al estilo apple.com: videos a pantalla completa que se reproducen
 * al llegar a ellos, textos que aparecen al bajar, cifras grandes y especificaciones al final.
 * Con "reducir movimiento" no hay reproducción automática: se ve el último cuadro y un botón.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BotonEnlace } from "@/components/ui/Boton";
import { useProducto } from "@/hooks/datos";
import { useTema } from "@/hooks/tema";
import { formatoCapacidad, formatoCOP, precioDesde } from "@/lib/dominio/catalogo";
import { conBase } from "@/lib/rutas";
import type { Bloque, Medio, Vitrina } from "@/data/vitrinas";

/** true cuando el elemento entra en pantalla (una sola vez). */
function useAlVer<T extends Element>(margen = "0px 0px -15% 0px") {
  const ref = useRef<T>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visto) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisto(true), { rootMargin: margen });
    io.observe(el);
    return () => io.disconnect();
  }, [visto, margen]);
  return { ref, visto };
}

function Aparecer({ children, className = "", retraso = 0 }: { children: ReactNode; className?: string; retraso?: number }) {
  const { ref, visto } = useAlVer<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${retraso}ms` }}
      className={`transition-[opacity,translate] duration-[1100ms] ease-out motion-reduce:transition-none ${
        visto ? "translate-y-0 opacity-100" : "opacity-0 motion-safe:translate-y-10"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function VideoVitrina({ slug, medio, oscuro = false, className = "", etiqueta }: { slug: string; medio: Medio; oscuro?: boolean; className?: string; etiqueta: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [cargar, setCargar] = useState(false);
  const [estado, setEstado] = useState<"quieto" | "reproduciendo" | "terminado">("quieto");
  const [reducir, setReducir] = useState(false);
  const base = conBase(`/vitrina/${slug}/${medio.video}${oscuro ? "-oscuro" : ""}`);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducir(sinMovimiento);
    // Carga un poco antes de llegar; reproduce cuando se ve al menos el 40 %.
    const cerca = new IntersectionObserver(([e]) => e.isIntersecting && setCargar(true), { rootMargin: "600px 0px" });
    const enVista = new IntersectionObserver(
      ([e]) => {
        if (sinMovimiento) return;
        if (e.isIntersecting) {
          if (el.ended && !medio.bucle) return; // ya se vio: queda en el último cuadro
          el.play().catch(() => {});
        } else el.pause();
      },
      { threshold: 0.4 },
    );
    cerca.observe(el);
    enVista.observe(el);
    return () => {
      cerca.disconnect();
      enVista.disconnect();
    };
  }, [medio.bucle]);

  const reproducir = () => {
    const el = ref.current;
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {});
  };

  return (
    <div className={`relative ${className}`}>
      <video
        ref={ref}
        className="h-auto w-full"
        muted
        playsInline
        loop={medio.bucle}
        preload={cargar ? "auto" : "none"}
        poster={reducir ? `${base}.webp` : undefined}
        aria-label={etiqueta}
        onPlay={() => setEstado("reproduciendo")}
        onEnded={() => setEstado("terminado")}
        onPause={() => setEstado((s) => (s === "terminado" ? s : "quieto"))}
      >
        {cargar && <source src={`${base}.mp4`} type="video/mp4" />}
      </video>
      {(estado === "terminado" || (reducir && estado === "quieto")) && (
        <button
          type="button"
          onClick={reproducir}
          className="absolute right-4 bottom-4 flex size-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
          aria-label={estado === "terminado" ? "Volver a ver" : "Reproducir"}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
            {estado === "terminado" ? (
              <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
            ) : (
              <path d="M8 5v14l11-7z" />
            )}
          </svg>
        </button>
      )}
    </div>
  );
}

/** Botón de compra de un tamaño (MacBook Pro 14″ / 16″) con su precio desde. */
function BotonModelo({ slug, etiqueta }: { slug: string; etiqueta: string }) {
  const { producto } = useProducto(slug);
  const desde = producto ? precioDesde(producto) : null;
  return (
    <Link href={`/productos/${slug}`} className="flex items-center justify-between gap-4 rounded-2xl border border-linea px-5 py-4 transition-colors hover:border-lima">
      <span className="text-lg font-semibold">{etiqueta}</span>
      <span className="text-right text-sm text-niebla">
        {desde != null ? `Desde ${formatoCOP(desde)}` : "…"}
        <span className="ml-2 text-lima" aria-hidden="true">›</span>
      </span>
    </Link>
  );
}

export function PaginaVitrina({ vitrina }: { vitrina: Vitrina }) {
  const { producto } = useProducto(vitrina.producto ?? vitrina.slug);
  const { tema } = useTema();
  const claro = tema === "claro";
  // Videos sobre blanco (Duo, iPad mini): en tema oscuro usan la versión con fondo negro si la hay;
  // si no, van en tarjetas blancas redondeadas. Videos sobre negro (Pro Max, MacBook Pro): en tema claro
  // van en tarjetas negras redondeadas, como hace Apple.
  const versionOscura = (m: Medio) => vitrina.fondo === "blanco" && !claro && !!m.oscuro;
  const enTarjeta = (m: Medio) => (vitrina.fondo === "negro" ? claro : !claro && !m.oscuro);
  const fondoVideo = (m: Medio) => (vitrina.fondo === "negro" || versionOscura(m) ? "bg-black" : "bg-white");
  const video = (m: Medio, etiqueta: string, className: string) => (
    <VideoVitrina key={`${m.video}-${versionOscura(m)}`} slug={vitrina.slug} medio={m} oscuro={versionOscura(m)} etiqueta={etiqueta} className={className} />
  );
  const tarjeta = `contenedor [&_video]:rounded-[2rem] ${vitrina.fondo === "negro" ? "[&_video]:bg-black" : "[&_video]:bg-white"}`;
  const desde = producto ? precioDesde(producto) : null;
  const tono = "text-niebla";
  const caps = producto ? [...new Set(producto.variantes.map((v) => v.capacidadGB))].sort((a, b) => (a ?? 0) - (b ?? 0)) : [];
  // Con varios tamaños, "Comprar" lleva a la sección donde se elige el tamaño.
  const enlaceCompra = vitrina.modelos ? "#comprar" : `/productos/${vitrina.producto ?? vitrina.slug}`;

  const bloque = (b: Bloque, i: number) => {
    switch (b.tipo) {
      case "portada":
        return (
          <section key={i} className="overflow-hidden pt-14 pb-10 text-center md:pt-20">
            <Aparecer className="contenedor">
              <h1 className="text-[2.6rem] font-semibold tracking-[-0.03em] md:text-7xl">{vitrina.nombre}</h1>
              <p className="mt-3 text-2xl font-light texto-franja md:text-4xl">{b.lema}</p>
            </Aparecer>
            {video(b.medio, vitrina.nombre, enTarjeta(b.medio) ? `${tarjeta} mt-6` : "mx-auto mt-6 max-w-[1100px]")}
            <Aparecer className="contenedor" retraso={200}>
              <p className={`mx-auto max-w-xl text-lg leading-relaxed ${tono}`}>{b.texto}</p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <BotonEnlace href={enlaceCompra}>Comprar</BotonEnlace>
                {desde != null && <span className={tono}>Desde {formatoCOP(desde)}</span>}
              </div>
            </Aparecer>
          </section>
        );
      case "medio":
        return (
          <section key={i} className="py-16 md:py-24">
            <Aparecer className="contenedor max-w-3xl text-center">
              <p className={`text-lg font-medium text-lima`}>{b.antetitulo}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl md:text-6xl">{b.titulo}</h2>
            </Aparecer>
            {video(
              b.medio,
              b.titulo,
              b.enmarcado || enTarjeta(b.medio) ? `${tarjeta} mt-10` : "mx-auto mt-10 max-w-[1300px]",
            )}
            <Aparecer className="contenedor mt-10 max-w-2xl">
              <p className={`text-lg leading-relaxed md:text-xl ${tono}`}>{b.texto}</p>
            </Aparecer>
          </section>
        );
      case "cifras":
        return (
          <section key={i} className="contenedor py-14 md:py-20">
            {b.titulo && (
              <Aparecer>
                <h2 className="mb-10 text-center text-3xl font-semibold tracking-[-0.02em] text-balance md:text-5xl">{b.titulo}</h2>
              </Aparecer>
            )}
            <div className="grid gap-x-8 gap-y-10 border-y border-linea py-10 sm:grid-cols-2 lg:grid-cols-4">
              {b.items.map((c, k) => (
                <Aparecer key={c.valor} retraso={k * 120}>
                  <p className="text-5xl font-semibold tracking-tight texto-franja md:text-6xl">{c.valor}</p>
                  <p className={`mt-3 leading-snug ${tono}`}>{c.etiqueta}</p>
                </Aparecer>
              ))}
            </div>
          </section>
        );
      case "galeria":
        return (
          <section key={i} className="contenedor py-16 md:py-24">
            <Aparecer className="max-w-3xl">
              <p className={`text-lg font-medium text-lima`}>{b.antetitulo}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl md:text-6xl">{b.titulo}</h2>
            </Aparecer>
            <div className={`mt-10 grid gap-6 ${b.items.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
              {b.items.map((it, k) => (
                <Aparecer key={it.video} retraso={k * 150}>
                  <article className="overflow-hidden rounded-[2rem] bg-superficie">
                    {video(it, it.titulo, `aspect-[16/10] ${fondoVideo(it)} [&_video]:h-full ${it.bucle ? "[&_video]:object-cover" : "[&_video]:object-contain"}`)}
                    <div className="p-7">
                      <h3 className="text-xl font-semibold">{it.titulo}</h3>
                      <p className={`mt-2 leading-relaxed ${tono}`}>{it.texto}</p>
                    </div>
                  </article>
                </Aparecer>
              ))}
            </div>
          </section>
        );
    }
  };

  return (
    <div className="overflow-x-clip bg-negro text-hueso">
      {/* Barra fija como la de Apple: nombre + comprar */}
      <div
        className="sticky top-16 z-30 border-b border-linea bg-negro/80 backdrop-blur-md"
      >
        <div className="contenedor flex h-12 items-center justify-between gap-4">
          <span className="text-lg font-semibold">{vitrina.nombre}</span>
          <div className="flex items-center gap-4 text-sm">
            <a href="#especificaciones" className={`hidden sm:inline ${tono} hover:underline`}>Especificaciones</a>
            <Link href={enlaceCompra} className="rounded-full bg-franja px-4 py-1.5 font-medium text-tinta">Comprar</Link>
          </div>
        </div>
      </div>

      {vitrina.bloques.map(bloque)}

      {/* Especificaciones y compra */}
      <section id="especificaciones" className="contenedor scroll-mt-32 py-20">
        <Aparecer>
          <h2 className="text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl md:text-6xl">Especificaciones</h2>
          {vitrina.modelos && producto && <p className={`mt-3 ${tono}`}>Del {producto.nombre}. Configuración estándar; otras configuraciones, por cotización.</p>}
        </Aparecer>
        {producto ? (
          <div className="mt-10 grid gap-12 md:grid-cols-[1fr_2fr]">
            <div>
              <p className={`text-sm ${tono}`}>Colores</p>
              <ul className="mt-3 space-y-2">
                {producto.colores.map((c) => (
                  <li key={c.nombre} className="flex items-center gap-3">
                    <span className="size-5 rounded-full ring-1 ring-black/15" style={{ background: c.hex }} aria-hidden="true" />
                    {c.nombre}
                  </li>
                ))}
              </ul>
              <p className={`mt-8 text-sm ${tono}`}>{producto.tipo === "mac" ? "Almacenamiento (SSD)" : "Capacidad"}</p>
              <p className="mt-2">{caps.map((c) => formatoCapacidad(c)).join(" · ")}</p>
              {desde != null && (
                <>
                  <p className={`mt-8 text-sm ${tono}`}>Precio</p>
                  <p className="mt-1 text-2xl font-light">Desde {formatoCOP(desde)}</p>
                  <p className={`mt-1 text-sm ${tono}`}>Realiza el 50% del pago al confirmar tu pedido y el 50% restante al momento de recibirlo. Envío sin costo.</p>
                </>
              )}
              {vitrina.modelos ? (
                <div id="comprar" className="mt-8 scroll-mt-32">
                  <p className={`text-sm ${tono}`}>Elige el tamaño</p>
                  <div className="mt-3 grid gap-3">
                    {vitrina.modelos.map((m) => <BotonModelo key={m.slug} {...m} />)}
                  </div>
                </div>
              ) : (
                <BotonEnlace href={enlaceCompra} className="mt-6">Elegir color y capacidad</BotonEnlace>
              )}
            </div>
            <dl className="divide-y divide-linea">
              {Object.entries(producto.especificaciones).map(([k, v]) => (
                <div key={k} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr]">
                  <dt className={tono}>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className={`mt-6 ${tono}`}>Cargando…</p>
        )}
        <p className={`mt-12 text-xs ${tono}`}>Videos e información: Apple Inc. Algunas funciones dependen del idioma o la región.</p>
      </section>
    </div>
  );
}
