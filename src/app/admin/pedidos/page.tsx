"use client";
import { useState } from "react";
import { LineaTiempo } from "@/components/catalogo/LineaTiempo";
import { usePedidos } from "@/hooks/datos";
import { repos } from "@/lib/datos";
import { formatoCapacidad, formatoCOP } from "@/lib/dominio/catalogo";
import { ETIQUETA_ESTADO, TRANSICIONES, enlaceWhatsApp } from "@/lib/dominio/pedidos";
import type { EstadoPedido, Pedido } from "@/types/dominio";

const ACCION: Partial<Record<EstadoPedido, string>> = {
  confirmado: "Marcar anticipo recibido",
  preparando: "Pasar a importación",
  enviado: "Marcar en camino",
  entregado: "Marcar entregado y saldo pagado",
  cancelado: "Cancelar pedido",
};

export default function AdminPedidos() {
  const [estado, setEstado] = useState<EstadoPedido | "">("");
  const { pedidos } = usePedidos(estado ? { estado } : undefined);
  const [abierto, setAbierto] = useState<string | null>(null);

  return (
    <>
      <h1 className="text-3xl font-extralight tracking-tight">Pedidos</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        {(["", "pendiente", "confirmado", "preparando", "enviado", "entregado", "cancelado"] as const).map((e) => (
          <button key={e || "todos"} type="button" aria-pressed={estado === e} onClick={() => setEstado(e)}
            className={`rounded-full border px-3.5 py-1.5 text-sm ${estado === e ? "border-lima text-lima" : "border-linea text-niebla hover:text-hueso"}`}>
            {e ? ETIQUETA_ESTADO[e] : "Todos"}
          </button>
        ))}
      </div>

      {pedidos?.length === 0 && <p className="mt-10 text-niebla">No hay pedidos {estado ? "en este estado" : "todavía"}.</p>}

      <ul className="mt-6 divide-y divide-linea border-y border-linea">
        {pedidos?.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setAbierto(abierto === p.id ? null : p.id)} aria-expanded={abierto === p.id}
              className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-4 text-left sm:grid-cols-[9rem_1fr_9rem_10rem]">
              <span className="font-medium">{p.codigo}</span>
              <span className="text-sm text-niebla sm:text-base sm:text-hueso">{p.cliente.nombre} · {p.cliente.ciudad}</span>
              <span className="text-sm sm:text-right">{formatoCOP(p.totalCOP)}</span>
              <span className={`text-sm sm:text-right ${p.estado === "pendiente" ? "text-alerta" : p.estado === "cancelado" ? "text-error" : "text-lima"}`}>{ETIQUETA_ESTADO[p.estado]}</span>
            </button>
            {abierto === p.id && <DetalleAdmin pedido={p} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function DetalleAdmin({ pedido }: { pedido: Pedido }) {
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const cambiar = async (e: EstadoPedido) => {
    if (e === "cancelado" && !confirm(`¿Cancelar el pedido ${pedido.codigo}? Las unidades de bodega vuelven al inventario.`)) return;
    try {
      await repos().pedidos.cambiarEstado(pedido.id, e, nota || undefined);
      setNota("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado");
    }
  };
  const c = pedido.cliente;
  return (
    <div className="mb-6 grid gap-6 rounded-2xl border border-linea bg-superficie p-5 md:grid-cols-2">
      <div className="md:col-span-2"><LineaTiempo pedido={pedido} /></div>
      <div className="text-sm">
        <h3 className="text-niebla">Cliente</h3>
        <p className="mt-2">{c.nombre} · {c.tipoDocumento} {c.documento}</p>
        <p>{c.telefono} · {c.correo}</p>
        <p>{c.direccion}, {c.ciudad}, {c.departamento}</p>
        {c.notas && <p className="mt-1 text-niebla">Nota: {c.notas}</p>}
        <a href={enlaceWhatsApp(`57${c.telefono}`, `Hola ${c.nombre.split(" ")[0]}, te escribimos de Redcasv por tu pedido ${pedido.codigo}.`)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-lima hover:underline">
          Escribirle por WhatsApp
        </a>
      </div>
      <div className="text-sm">
        <h3 className="text-niebla">Productos</h3>
        <ul className="mt-2 space-y-1">
          {pedido.items.map((i) => (
            <li key={i.varianteId}>{i.cantidad} × {i.nombreProducto} {formatoCapacidad(i.capacidadGB)} {i.color} — {formatoCOP(i.precioUnitarioCOP * i.cantidad)} <span className="text-niebla">({i.modalidad === "inmediata" ? "bodega" : "bajo pedido"})</span></li>
          ))}
        </ul>
        <p className="mt-3">Anticipo {formatoCOP(pedido.anticipoCOP)} · Saldo {formatoCOP(pedido.saldoCOP)}</p>
      </div>
      {TRANSICIONES[pedido.estado].length > 0 && (
        <div className="md:col-span-2">
          <label className="text-sm text-niebla">Nota del cambio (opcional)
            <input value={nota} onChange={(e) => setNota(e.target.value)} className="mt-1.5 w-full rounded-xl border border-linea bg-negro px-4 py-2" placeholder="Ej. guía Servientrega 123456" />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {TRANSICIONES[pedido.estado].map((e) => (
              <button key={e} type="button" onClick={() => cambiar(e)}
                className={`rounded-full px-4 py-2 text-sm ${e === "cancelado" ? "border border-error/50 text-error hover:bg-error/10" : "bg-franja font-medium text-negro"}`}>
                {ACCION[e]}
              </button>
            ))}
          </div>
          {error && <p className="mt-2 text-sm text-error">{error}</p>}
        </div>
      )}
    </div>
  );
}
