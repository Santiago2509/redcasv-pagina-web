"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Catalogo } from "@/components/catalogo/Catalogo";
import { GrillaProductos } from "@/components/catalogo/TarjetaProducto";

function Resultados() {
  const q = useSearchParams().get("q") ?? "";
  return (
    <>
      <h1 className="text-3xl font-extralight tracking-tight md:text-4xl">
        {q ? <>Resultados para “{q}”</> : "Buscar"}
      </h1>
      <div className="mt-10">{q && <Catalogo base={{ texto: q }} key={q} mensajeVacio={`No encontramos nada con “${q}”.`} />}</div>
    </>
  );
}

export default function PaginaBuscar() {
  return (
    <div className="contenedor pt-10 pb-10 md:pt-14">
      <Suspense fallback={<GrillaProductos />}>
        <Resultados />
      </Suspense>
    </div>
  );
}
