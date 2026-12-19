"use client";
/**
 * Pantalla de carga con el logo de Redcasv animado en SVG.
 *
 * Secuencia (≈3 s):
 *  0.15 s  los triángulos teal suben desde abajo girando
 *  0.45 s  el triángulo lima cae desde arriba y rebota
 *  0.90 s  "Redcasv" se dibuja trazo a trazo y luego se rellena
 *  1.75 s  "GRUPO EMPRESARIAL" aparece letra por letra
 *  2.05 s  un brillo recorre el logo y la franja degradada se abre debajo
 *  2.90 s  la pantalla sube como un telón y deja ver la portada de la tienda
 *
 * Se muestra una vez por sesión del navegador. Con "reducir movimiento" activo
 * aparece el logo quieto un instante y se desvanece. Un clic, una tecla o
 * intentar bajar con la rueda o el dedo la cierran antes.
 */
import { useEffect, useState } from "react";
import { COLOR_LIMA, COLOR_TEAL, TAGLINE, TRIANGULOS, WORDMARK } from "./logo-geometria";
import s from "./pantalla-carga.module.css";

const CLAVE = "redcasv-intro-vista";
const DURACION_MS = 2900;
const SALIDA_MS = 950;

type Fase = "oculta" | "entrando" | "saliendo";

/** Se decide una sola vez por carga de página (el modo estricto de React monta dos veces). */
let mostrarEnEstaCarga: boolean | null = null;
function debeMostrarse(): boolean {
  if (mostrarEnEstaCarga !== null) return mostrarEnEstaCarga;
  try {
    mostrarEnEstaCarga = sessionStorage.getItem(CLAVE) !== "1";
    sessionStorage.setItem(CLAVE, "1");
  } catch {
    mostrarEnEstaCarga = true; // modo privado: se muestra igual
  }
  return mostrarEnEstaCarga;
}

export function PantallaCarga() {
  const [fase, setFase] = useState<Fase>("entrando");

  useEffect(() => {
    if (!debeMostrarse()) {
      const id = requestAnimationFrame(() => setFase("oculta"));
      return () => cancelAnimationFrame(id);
    }
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reducir ? 700 : DURACION_MS;
    document.documentElement.style.overflow = "hidden";

    const salir = () => setFase((f) => (f === "entrando" ? "saliendo" : f));
    const t1 = window.setTimeout(salir, total);
    // Si el cliente intenta bajar antes de que termine, el telón sube de una vez
    const eventos = ["keydown", "wheel", "touchmove"] as const;
    eventos.forEach((e) => window.addEventListener(e, salir, { once: true, passive: true }));
    return () => {
      window.clearTimeout(t1);
      eventos.forEach((e) => window.removeEventListener(e, salir));
    };
  }, []);

  useEffect(() => {
    if (fase !== "saliendo") return;
    window.scrollTo(0, 0); // la portada queda arriba, justo debajo del telón
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => {
      setFase("oculta");
      document.documentElement.style.overflow = "";
    }, reducir ? 400 : SALIDA_MS);
    return () => window.clearTimeout(t);
  }, [fase]);

  if (fase === "oculta") return null;

  return (
    <div
      className={`${s.pantalla} ${fase === "saliendo" ? s.saliendo : ""}`}
      onClick={() => setFase("saliendo")}
      role="status"
      aria-label="Cargando Redcasv"
    >
      <svg viewBox="-2 76 376 202" className={s.logo} aria-hidden="true">
        <defs>
          {/* Brillo que barre el logo de izquierda a derecha */}
          <linearGradient id="rc-brillo" gradientUnits="userSpaceOnUse" x1="-120" y1="0" x2="-20" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
            <animate attributeName="x1" from="-120" to="400" begin="2.05s" dur="0.8s" fill="freeze" />
            <animate attributeName="x2" from="-20" to="500" begin="2.05s" dur="0.8s" fill="freeze" />
          </linearGradient>
        </defs>

        <g className={s.triangulos}>
          <path d={TRIANGULOS.izq} fill={COLOR_TEAL} className={`${s.tri} ${s.triIzq}`} />
          <path d={TRIANGULOS.der} fill={COLOR_TEAL} className={`${s.tri} ${s.triDer}`} />
          <path d={TRIANGULOS.centro} fill={COLOR_LIMA} className={`${s.tri} ${s.triCentro}`} />
        </g>

        <g className={s.wordmark}>
          {WORDMARK.map((l, i) => (
            <path
              key={l.letra + i}
              d={l.d}
              pathLength={1}
              className={s.letra}
              style={{ animationDelay: `${0.9 + i * 0.075}s, ${1.35 + i * 0.075}s` }}
            />
          ))}
        </g>

        <g fill={COLOR_LIMA}>
          {TAGLINE.map((l, i) => (
            <path
              key={l.letra + i}
              d={l.d}
              className={s.tag}
              style={{ animationDelay: `${1.75 + i * 0.022}s` }}
            />
          ))}
        </g>

        {/* Copia del logo pintada con el brillo */}
        <g fill="url(#rc-brillo)" style={{ mixBlendMode: "overlay" }}>
          <path d={TRIANGULOS.izq} />
          <path d={TRIANGULOS.centro} />
          <path d={TRIANGULOS.der} />
          {WORDMARK.map((l, i) => (
            <path key={i} d={l.d} />
          ))}
        </g>
      </svg>

      <div className={s.franja} aria-hidden="true" />
    </div>
  );
}
