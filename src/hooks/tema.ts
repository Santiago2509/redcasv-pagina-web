"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Tema del sitio. Se guarda en localStorage; sin elección, se usa el oscuro (marca Redcasv). */
export type Tema = "oscuro" | "claro";
export const CLAVE_TEMA = "redcasv-tema";

/** Corre en <head> antes de pintar, para que no parpadee el tema equivocado. */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem("${CLAVE_TEMA}");document.documentElement.dataset.tema=t==="claro"?"claro":"oscuro"}catch(e){document.documentElement.dataset.tema="oscuro"}`;

const leer = (): Tema => (document.documentElement.dataset.tema === "claro" ? "claro" : "oscuro");

function suscribir(aviso: () => void) {
  const mo = new MutationObserver(aviso);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  return () => mo.disconnect();
}

export function useTema() {
  const tema = useSyncExternalStore(suscribir, leer, () => "oscuro" as Tema);
  const cambiar = useCallback((t?: Tema) => {
    const nuevo = t ?? (leer() === "claro" ? "oscuro" : "claro");
    document.documentElement.dataset.tema = nuevo;
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo);
    } catch {}
  }, []);
  return { tema, cambiar };
}
