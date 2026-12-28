/**
 * Escribe public/tasa.json con la tasa del dólar de hoy (TRM oficial o, si falla,
 * tasa de mercado). Lo corre el flujo de GitHub Pages antes de compilar, porque
 * ese sitio es estático y no tiene /api/tasa.
 *   npx tsx scripts/generar-tasa.ts
 * Si ninguna fuente responde no escribe nada: la tienda sigue con la última tasa
 * guardada en cada navegador (o la de referencia).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { leerRespuestaMercado, leerRespuestaTRM, URL_MERCADO, URL_TRM } from "../src/lib/dominio/fuentes-tasa";

async function pedir<T>(url: string, leer: (j: unknown) => T | null): Promise<T | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    return r.ok ? leer(await r.json()) : null;
  } catch {
    return null;
  }
}

const tasa = (await pedir(URL_TRM, leerRespuestaTRM)) ?? (await pedir(URL_MERCADO, leerRespuestaMercado));
if (tasa) {
  mkdirSync("public", { recursive: true });
  writeFileSync("public/tasa.json", JSON.stringify(tasa));
  console.log(`Tasa del dólar: ${tasa.valorCOP} (${tasa.fuente}, ${tasa.fecha})`);
} else {
  console.warn("No se pudo obtener la tasa del dólar; no se escribe public/tasa.json");
}
