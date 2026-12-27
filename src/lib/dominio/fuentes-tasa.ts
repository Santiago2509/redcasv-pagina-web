/**
 * Lectura de las fuentes de la tasa del dólar (funciones puras, probadas en tests/).
 *  1. TRM oficial de la Superintendencia Financiera, publicada en datos.gov.co.
 *  2. Respaldo: tasa de mercado de open.er-api.com (sin clave), si la TRM no responde.
 */
import type { TasaDolar } from "@/types/dominio";

export const URL_TRM = "https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=1";
export const URL_MERCADO = "https://open.er-api.com/v6/latest/USD";

const enRango = (n: number) => Number.isFinite(n) && n >= 1000 && n <= 20000;

/** [{ valor: "3950.12", vigenciadesde: "2026-12-27T00:00:00.000", ... }] */
export function leerRespuestaTRM(json: unknown): TasaDolar | null {
  const fila = Array.isArray(json) ? (json[0] as Record<string, unknown> | undefined) : undefined;
  if (!fila) return null;
  const valor = Number(fila.valor);
  if (!enRango(valor)) return null;
  const fecha = typeof fila.vigenciadesde === "string" ? fila.vigenciadesde.slice(0, 10) : "";
  return { valorCOP: Math.round(valor * 100) / 100, fecha, fuente: "trm" };
}

/** { result: "success", rates: { COP: 3950.1 }, time_last_update_unix: 1766793751 } */
export function leerRespuestaMercado(json: unknown): TasaDolar | null {
  const r = json as { result?: string; rates?: Record<string, unknown>; time_last_update_unix?: number } | null;
  if (!r || r.result !== "success") return null;
  const valor = Number(r.rates?.COP);
  if (!enRango(valor)) return null;
  const fecha = r.time_last_update_unix ? new Date(r.time_last_update_unix * 1000).toISOString().slice(0, 10) : "";
  return { valorCOP: Math.round(valor * 100) / 100, fecha, fuente: "mercado" };
}
