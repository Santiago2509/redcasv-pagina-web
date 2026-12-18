import { ETIQUETA_ESTADO } from "@/lib/dominio/pedidos";
import type { EstadoPedido, Pedido } from "@/types/dominio";

const CAMINO: EstadoPedido[] = ["pendiente", "confirmado", "preparando", "enviado", "entregado"];

/** Línea de tiempo del pedido: es una secuencia real, por eso va numerada. */
export function LineaTiempo({ pedido }: { pedido: Pedido }) {
  if (pedido.estado === "cancelado") {
    return <p className="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">Este pedido fue cancelado.</p>;
  }
  const actual = CAMINO.indexOf(pedido.estado);
  return (
    <ol className="grid gap-4 sm:grid-cols-5 sm:gap-2">
      {CAMINO.map((e, i) => {
        const hecho = i <= actual;
        const fecha = pedido.historial.findLast((h) => h.estado === e)?.fecha;
        return (
          <li key={e} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
            <span className={`h-1 w-8 shrink-0 rounded-full sm:w-full ${hecho ? "bg-franja" : "bg-linea"}`} aria-hidden="true" />
            <span className={`text-sm ${i === actual ? "text-hueso" : hecho ? "text-niebla" : "text-niebla/50"}`}>
              {ETIQUETA_ESTADO[e]}
              {fecha && <span className="block text-xs text-niebla">{new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short" })}</span>}
              {i === actual && <span className="sr-only"> (estado actual)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
