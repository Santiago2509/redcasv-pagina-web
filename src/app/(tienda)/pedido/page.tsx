"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Boton } from "@/components/ui/Boton";

export default function ConsultarPedido() {
  const [codigo, setCodigo] = useState("");
  const router = useRouter();
  return (
    <div className="contenedor max-w-xl py-16 md:py-24">
      <h1 className="text-3xl font-extralight tracking-tight md:text-4xl">Consulta tu pedido</h1>
      <p className="mt-3 text-niebla">Escribe el código que te dimos al confirmar, por ejemplo RC-2612-K7MP.</p>
      <form
        className="mt-8 flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (codigo.trim()) router.push(`/pedido/${encodeURIComponent(codigo.trim().toUpperCase())}`);
        }}
      >
        <label htmlFor="codigo" className="sr-only">Código del pedido</label>
        <input
          id="codigo"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="RC-AAMM-XXXX"
          className="flex-1 rounded-full border border-linea bg-superficie px-5 py-3 text-base uppercase placeholder:normal-case placeholder:text-niebla focus:border-turquesa focus:outline-none"
        />
        <Boton type="submit">Consultar</Boton>
      </form>
    </div>
  );
}
