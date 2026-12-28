/**
 * GET /api/tasa → { valorCOP, fecha, fuente }
 * Corre en el servidor (Vercel). Pregunta la TRM del día y, si no responde, una tasa
 * de mercado. La respuesta se guarda en caché 30 minutos para no saturar las fuentes.
 */
import { TASA_REFERENCIA } from "@/lib/dominio/moneda";
import { leerRespuestaMercado, leerRespuestaTRM, URL_MERCADO, URL_TRM } from "@/lib/dominio/fuentes-tasa";
import type { TasaDolar } from "@/types/dominio";

async function pedir<T>(url: string, leer: (j: unknown) => T | null): Promise<T | null> {
  try {
    const r = await fetch(url, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    return leer(await r.json());
  } catch {
    return null;
  }
}

export async function GET() {
  const tasa: TasaDolar =
    (await pedir(URL_TRM, leerRespuestaTRM)) ?? (await pedir(URL_MERCADO, leerRespuestaMercado)) ?? TASA_REFERENCIA;
  return Response.json(tasa, {
    headers: {
      // Si ninguna fuente respondió, no guardar en caché la tasa de referencia
      "Cache-Control": tasa.fuente === "referencia" ? "no-store" : "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
