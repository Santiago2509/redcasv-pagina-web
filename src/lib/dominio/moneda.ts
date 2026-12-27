/**
 * Conversión de dólares a pesos. Funciones puras (probadas en tests/).
 * Regla: el precio en pesos se redondea HACIA ARRIBA para que nunca quede por
 * debajo de lo que Redcasv fijó en dólares.
 */
import { TIENDA } from "@/config/tienda";
import type { TasaDolar, Variante } from "@/types/dominio";

export const TASA_REFERENCIA: TasaDolar = { valorCOP: TIENDA.trmReferencia, fecha: "", fuente: "referencia" };

/** Por debajo de 1 millón se redondea a miles; desde 1 millón, a decenas de mil. */
export function redondearCOP(cop: number): number {
  const paso = cop < 1_000_000 ? 1_000 : 10_000;
  return Math.ceil(Math.round(cop) / paso) * paso;
}

export function usdACOP(usd: number, tasa: TasaDolar): number {
  return redondearCOP(usd * tasa.valorCOP);
}

/** Calcula precioCOP en las variantes que tienen precio en dólares. */
export function aplicarTasa<V extends Variante>(variantes: V[], tasa: TasaDolar): V[] {
  return variantes.map((v) => (v.precioUSD != null && v.precioUSD > 0 ? { ...v, precioCOP: usdACOP(v.precioUSD, tasa) } : v));
}

/** Acepta "1.299,50", "1299.5", "$ 1,299" → número en dólares (o NaN). */
export function leerUSD(texto: string): number {
  const limpio = texto.replace(/[^\d.,]/g, "");
  if (!limpio) return NaN;
  // La última coma o punto con 1-2 dígitos después es el separador decimal
  const m = limpio.match(/^(.*?)[.,](\d{1,2})$/);
  const entero = (m ? m[1] : limpio).replace(/[.,]/g, "");
  return Number(m ? `${entero}.${m[2]}` : entero);
}

export function formatoUSD(usd: number): string {
  return `US$ ${usd.toLocaleString("es-CO", { maximumFractionDigits: 2 })}`;
}

/** Valida y normaliza lo que devuelve /api/tasa. */
export function tasaValida(x: unknown): TasaDolar | null {
  const t = x as Partial<TasaDolar> | null;
  if (!t || typeof t.valorCOP !== "number" || !Number.isFinite(t.valorCOP)) return null;
  if (t.valorCOP < 1000 || t.valorCOP > 20000) return null; // fuera de rango razonable para COP
  if (t.fuente !== "trm" && t.fuente !== "mercado" && t.fuente !== "referencia") return null;
  return { valorCOP: t.valorCOP, fecha: String(t.fecha ?? ""), fuente: t.fuente };
}
