"use client";
/**
 * Trae la tasa del dólar de /api/tasa al abrir la página y cada 30 minutos, y la
 * guarda en la capa de datos. Las vistas en vivo recalculan los precios solas.
 * Nunca reemplaza una tasa real guardada por la tasa de referencia de respaldo.
 * Con Supabase no hace nada: la base actualiza la tasa sola cada hora (pg_cron).
 */
import { useEffect } from "react";
import { FUENTE_DATOS } from "@/config/tienda";
import { repos } from "@/lib/datos";
import { tasaValida } from "@/lib/dominio/moneda";

const CADA_MS = 30 * 60 * 1000;
/** Netlify/Vercel: /api/tasa (servidor). GitHub Pages: tasa.json que genera el flujo de publicación. */
const URL_TASA = process.env.NEXT_PUBLIC_TASA_URL || "/api/tasa";

export function SincronizarTasa() {
  useEffect(() => {
    if (FUENTE_DATOS === "supabase") return;
    let vivo = true;
    const sincronizar = async () => {
      try {
        const r = await fetch(URL_TASA, { cache: "no-store" });
        const tasa = tasaValida(await r.json());
        if (!vivo || !tasa) return;
        const d = repos().dolar;
        if (tasa.fuente === "referencia" && (await d.obtener()).fuente !== "referencia") return;
        await d.guardar(tasa);
      } catch {
        /* sin conexión: se queda la última tasa guardada */
      }
    };
    sincronizar();
    const id = window.setInterval(sincronizar, CADA_MS);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, []);
  return null;
}
