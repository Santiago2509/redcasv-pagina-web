"use client";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LineaTiempo } from "@/components/catalogo/LineaTiempo";
import { BotonEnlace } from "@/components/ui/Boton";
import { TIENDA } from "@/config/tienda";
import { repos } from "@/lib/datos";
import { formatoCapacidad, formatoCOP } from "@/lib/dominio/catalogo";
import { enlaceWhatsApp, mensajeWhatsApp } from "@/lib/dominio/pedidos";

function DetallePedido({ codigo: codigoProp }: { codigo?: string }) {
  const params = useParams<{ codigo: string }>();
  const codigo = codigoProp ?? params.codigo;
  const nuevo = useSearchParams().get("nuevo") === "1";
  const pedido = useLiveQuery(
    () => (typeof window === "undefined" ? undefined : repos().pedidos.obtener(decodeURIComponent(codigo))),
    [codigo],
  );

  if (pedido === undefined) return <div className="contenedor h-[60vh] animate-pulse" />;
  if (pedido === null) {
    return (
      <div className="contenedor py-24 text-center">
        <h1 className="text-3xl font-light">No encontramos el pedido {codigo}.</h1>
        <p className="mt-3 text-niebla">Revisa el código o escríbenos por WhatsApp.</p>
        <Link href="/pedido" className="mt-6 inline-block text-lima underline underline-offset-4">Buscar otro pedido</Link>
      </div>
    );
  }

  return (
    <div className="contenedor max-w-3xl pt-10 md:pt-14">
      {nuevo && <p className="text-lima">Recibimos tu pedido.</p>}
      <h1 className="mt-2 text-3xl font-extralight tracking-tight md:text-5xl">Pedido <span className="whitespace-nowrap">{pedido.codigo}</span></h1>

      {pedido.estado === "pendiente" && (
        <div className="relative mt-8 overflow-hidden rounded-2xl border border-turquesa/40 bg-superficie p-6">
          <div className="bg-franja absolute inset-x-0 top-0 h-1" aria-hidden="true" />
          <h2 className="text-xl font-light">Para confirmar, paga el anticipo de {formatoCOP(pedido.anticipoCOP)}</h2>
          <p className="mt-2 text-sm leading-relaxed text-niebla">
            Envíanos el pedido por WhatsApp y te compartimos los datos de pago. Apenas recibamos el anticipo empezamos la
            importación. El saldo de {formatoCOP(pedido.saldoCOP)} lo pagas cuando recibas el equipo.
          </p>
          <BotonEnlace href={enlaceWhatsApp(TIENDA.whatsapp, mensajeWhatsApp(pedido))} externo className="mt-5">
            Enviar pedido por WhatsApp
          </BotonEnlace>
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-normal">Estado</h2>
        <div className="mt-4"><LineaTiempo pedido={pedido} /></div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-normal">Productos</h2>
        <ul className="mt-4 divide-y divide-linea border-y border-linea">
          {pedido.items.map((i) => (
            <li key={i.varianteId} className="flex justify-between gap-4 py-4 text-sm">
              <span>
                {i.cantidad} × {i.nombreProducto}
                <span className="block text-niebla">
                  {[formatoCapacidad(i.capacidadGB), i.color].filter(Boolean).join(", ")} · {i.modalidad === "inmediata" ? "En bodega" : "Bajo pedido"}
                </span>
              </span>
              <span className="whitespace-nowrap">{formatoCOP(i.precioUnitarioCOP * i.cantidad)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-niebla">Envío</dt><dd className="text-lima">Incluido</dd></div>
          <div className="flex justify-between text-lg"><dt>Total</dt><dd>{formatoCOP(pedido.totalCOP)}</dd></div>
          <div className="flex justify-between"><dt className="text-niebla">Anticipo (50%)</dt><dd>{formatoCOP(pedido.anticipoCOP)}</dd></div>
          <div className="flex justify-between"><dt className="text-niebla">Saldo al recibir</dt><dd>{formatoCOP(pedido.saldoCOP)}</dd></div>
        </dl>
      </section>

      <section className="mt-10 text-sm text-niebla">
        <h2 className="text-lg font-normal text-hueso">Entrega</h2>
        <p className="mt-3">{pedido.cliente.nombre}</p>
        <p>{[pedido.cliente.direccion, pedido.cliente.ciudad, pedido.cliente.departamento].filter(Boolean).join(", ")}</p>
        {pedido.cliente.telefono && <p>{pedido.cliente.telefono}</p>}
      </section>
    </div>
  );
}

export function PaginaPedido({ codigo }: { codigo?: string }) {
  return (
    <Suspense fallback={<div className="contenedor h-[60vh]" />}>
      <DetallePedido codigo={codigo} />
    </Suspense>
  );
}
