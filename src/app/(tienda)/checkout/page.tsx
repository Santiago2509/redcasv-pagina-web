"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Boton } from "@/components/ui/Boton";
import { DEPARTAMENTOS } from "@/config/colombia";
import { useCarrito } from "@/hooks/datos";
import { ErrorDominio, repos } from "@/lib/datos";
import { formatoCapacidad, formatoCOP } from "@/lib/dominio/catalogo";
import { validarCliente } from "@/lib/dominio/pedidos";
import type { DatosCliente } from "@/types/dominio";

const VACIO: DatosCliente = {
  nombre: "", tipoDocumento: "CC", documento: "", telefono: "", correo: "",
  departamento: "", ciudad: "", direccion: "", notas: "",
};

function Campo({
  k, etiqueta, children, ancho, errores,
}: { k: string; etiqueta: string; children: React.ReactNode; ancho?: boolean; errores: Record<string, string> }) {
  return (
    <div className={ancho ? "sm:col-span-2" : undefined}>
      <label htmlFor={k} className="text-sm text-niebla">{etiqueta}</label>
      {children}
      {errores[k] && <p id={`${k}-error`} className="mt-1 text-sm text-error">{errores[k]}</p>}
    </div>
  );
}

export default function PaginaCheckout() {
  const { resumen } = useCarrito();
  const router = useRouter();
  const [datos, setDatos] = useState<DatosCliente>(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");

  const campo = (k: keyof DatosCliente) => ({
    id: k,
    name: k,
    value: datos[k] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setDatos((d) => ({ ...d, [k]: e.target.value })),
    "aria-invalid": !!errores[k],
    "aria-describedby": errores[k] ? `${k}-error` : undefined,
  });

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorGeneral("");
    const errs = validarCliente(datos);
    if (!acepta) errs.acepta = "Debes aceptar los términos y el tratamiento de datos";
    setErrores(errs);
    if (Object.keys(errs).length) {
      document.getElementById(Object.keys(errs)[0])?.focus();
      return;
    }
    if (!resumen) return;
    setEnviando(true);
    try {
      const pedido = await repos().pedidos.crear({
        cliente: { ...datos, telefono: datos.telefono.replace(/\D/g, "") },
        items: resumen.lineas.map((l) => l.item),
        metodoPago: "whatsapp",
      });
      await repos().carrito.vaciar();
      router.push(`/pedido/${pedido.codigo}?nuevo=1`);
    } catch (err) {
      setErrorGeneral(err instanceof ErrorDominio ? err.message : "No pudimos crear el pedido. Intenta de nuevo.");
      setEnviando(false);
    }
  };

  if (!resumen) return <div className="contenedor h-[60vh] animate-pulse" />;
  if (resumen.lineas.length === 0 && !enviando) {
    return (
      <div className="contenedor py-24 text-center">
        <h1 className="text-3xl font-light">No hay productos en tu carrito.</h1>
        <Link href="/" className="mt-6 inline-block text-lima underline underline-offset-4">Ver el catálogo</Link>
      </div>
    );
  }

  const estiloInput =
    "mt-1.5 w-full rounded-xl border border-linea bg-superficie px-4 py-3 text-base text-hueso placeholder:text-niebla/60 focus:border-turquesa focus:outline-none aria-[invalid=true]:border-error";

  return (
    <div className="contenedor grid gap-12 pt-10 md:grid-cols-[1fr_22rem] md:pt-14">
      <form onSubmit={enviar} noValidate>
        <h1 className="text-3xl font-extralight tracking-tight md:text-4xl">Datos de entrega</h1>
        <p className="mt-2 text-niebla">El envío a tu ciudad ya está incluido en el precio.</p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <Campo errores={errores} k="nombre" etiqueta="Nombre completo" ancho>
            <input {...campo("nombre")} autoComplete="name" className={estiloInput} />
          </Campo>
          <Campo errores={errores} k="documento" etiqueta="Documento">
            <div className="flex gap-2">
              <select {...campo("tipoDocumento")} aria-label="Tipo de documento" className={`${estiloInput} w-24`}>
                <option value="CC">CC</option>
                <option value="CE">CE</option>
                <option value="NIT">NIT</option>
                <option value="PP">Pasaporte</option>
              </select>
              <input {...campo("documento")} inputMode="numeric" className={estiloInput} />
            </div>
          </Campo>
          <Campo errores={errores} k="telefono" etiqueta="Celular">
            <input {...campo("telefono")} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="300 000 0000" className={estiloInput} />
          </Campo>
          <Campo errores={errores} k="correo" etiqueta="Correo" ancho>
            <input {...campo("correo")} type="email" autoComplete="email" className={estiloInput} />
          </Campo>
          <Campo errores={errores} k="departamento" etiqueta="Departamento">
            <select {...campo("departamento")} className={estiloInput}>
              <option value="">Selecciona</option>
              {DEPARTAMENTOS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Campo>
          <Campo errores={errores} k="ciudad" etiqueta="Ciudad o municipio">
            <input {...campo("ciudad")} autoComplete="address-level2" className={estiloInput} />
          </Campo>
          <Campo errores={errores} k="direccion" etiqueta="Dirección" ancho>
            <input {...campo("direccion")} autoComplete="street-address" placeholder="Calle, número, apartamento o barrio" className={estiloInput} />
          </Campo>
          <Campo errores={errores} k="notas" etiqueta="Notas para la entrega (opcional)" ancho>
            <textarea {...campo("notas")} rows={2} className={estiloInput} />
          </Campo>
        </div>

        <div className="mt-6">
          <label className="flex items-start gap-3 text-sm text-niebla">
            <input
              id="acepta"
              type="checkbox"
              checked={acepta}
              onChange={(e) => setAcepta(e.target.checked)}
              className="mt-0.5 size-4 accent-[#7cc242]"
            />
            <span>
              Acepto los <Link href="/informacion/terminos" className="text-hueso underline underline-offset-4">términos y la política de tratamiento de datos</Link>, y entiendo que pago el 50% al confirmar y el resto al recibir.
            </span>
          </label>
          {errores.acepta && <p className="mt-1 text-sm text-error">{errores.acepta}</p>}
        </div>

        {errorGeneral && <p className="mt-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error" role="alert">{errorGeneral}</p>}

        <Boton type="submit" disabled={enviando} className="mt-8 w-full sm:w-auto">
          {enviando ? "Creando pedido…" : "Confirmar pedido"}
        </Boton>
        <p className="mt-3 text-sm text-niebla">Después te mostramos cómo pagar el anticipo por WhatsApp.</p>
      </form>

      <aside>
        <div className="rounded-2xl border border-linea bg-superficie p-6 md:sticky md:top-24">
          <h2 className="text-lg font-normal">Tu pedido</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {resumen.lineas.map((l) => (
              <li key={l.variante.id} className="flex justify-between gap-3">
                <span>
                  {l.item.cantidad} × {l.producto.nombre}
                  <span className="block text-niebla">{[formatoCapacidad(l.variante.capacidadGB), l.variante.color].filter(Boolean).join(", ")}</span>
                </span>
                <span className="whitespace-nowrap">{formatoCOP(l.subtotalCOP)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-linea pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-niebla">Envío</dt><dd className="text-lima">Incluido</dd></div>
            <div className="flex justify-between text-lg"><dt>Total</dt><dd>{formatoCOP(resumen.totalCOP)}</dd></div>
            <div className="flex justify-between"><dt className="text-niebla">Pagas al pedir</dt><dd className="text-lima">{formatoCOP(resumen.anticipoCOP)}</dd></div>
            <div className="flex justify-between"><dt className="text-niebla">Pagas al recibir</dt><dd>{formatoCOP(resumen.saldoCOP)}</dd></div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
