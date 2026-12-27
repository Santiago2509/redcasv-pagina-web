"use client";
import { useTasa } from "@/hooks/datos";
import { formatoCOP } from "@/lib/dominio/catalogo";

const FUENTES = {
  trm: "TRM oficial",
  mercado: "tasa de mercado (la TRM no respondió)",
  referencia: "tasa de referencia de la tienda (sin conexión con las fuentes)",
} as const;

function fechaCorta(iso: string) {
  if (!iso) return "";
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
}

/** Muestra con qué dólar se están calculando los precios en pesos. */
export function AvisoTasa({ className = "" }: { className?: string }) {
  const { tasa } = useTasa();
  if (!tasa) return null;
  return (
    <p className={`text-sm text-niebla ${className}`}>
      Dólar hoy: <span className={tasa.fuente === "referencia" ? "text-alerta" : "text-hueso"}>{formatoCOP(tasa.valorCOP)}</span>
      {" · "}
      {FUENTES[tasa.fuente]}
      {tasa.fecha && ` del ${fechaCorta(tasa.fecha)}`}
    </p>
  );
}
