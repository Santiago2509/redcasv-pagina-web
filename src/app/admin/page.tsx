"use client";
import Link from "next/link";
import { usePedidos, useProductos } from "@/hooks/datos";
import { formatoCOP } from "@/lib/dominio/catalogo";

export default function ResumenAdmin() {
  const { pedidos } = usePedidos();
  const { productos } = useProductos({ incluirInactivos: true });
  const pendientes = pedidos?.filter((p) => p.estado === "pendiente").length ?? 0;
  const enCurso = pedidos?.filter((p) => ["confirmado", "preparando", "enviado"].includes(p.estado)).length ?? 0;
  const provisionales = productos?.flatMap((p) => p.variantes).filter((v) => v.precioProvisional).length ?? 0;
  const vendido = pedidos?.filter((p) => p.estado !== "cancelado").reduce((s, p) => s + p.totalCOP, 0) ?? 0;

  const datos = [
    { valor: pendientes, texto: "pedidos esperando anticipo", href: "/admin/pedidos" },
    { valor: enCurso, texto: "pedidos en importación o en camino", href: "/admin/pedidos" },
    { valor: provisionales, texto: "variantes con precio provisional", href: "/admin/productos" },
  ];

  return (
    <>
      <h1 className="text-3xl font-extralight tracking-tight">Resumen</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {datos.map((d) => (
          <Link key={d.texto} href={d.href} className="rounded-2xl border border-linea p-5 transition-colors hover:border-turquesa">
            <p className="text-4xl font-extralight">{d.valor}</p>
            <p className="mt-2 text-sm text-niebla">{d.texto}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm text-niebla">Total en pedidos activos y entregados: <span className="text-hueso">{formatoCOP(vendido)}</span></p>
      {provisionales > 0 && (
        <p className="mt-6 max-w-xl rounded-xl border border-alerta/40 bg-alerta/10 p-4 text-sm text-alerta">
          Los precios del catálogo son los de Apple EE. UU. en dólares, sin envío ni ganancia, y se pasan a pesos con el dólar del día. Ajusta cada precio en
          “Productos y precios” antes de publicar la tienda.
        </p>
      )}
    </>
  );
}
