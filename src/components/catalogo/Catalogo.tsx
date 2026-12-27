"use client";
/**
 * Listado con filtros sincronizados con la URL (?gen=17&cap=256&color=Negro&orden=precio-asc).
 * Las opciones de cada filtro salen de las facetas del resultado sin filtrar de variante,
 * así nunca se ofrece una opción que deje la página vacía al abrirla.
 */
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { GrillaProductos } from "@/components/catalogo/TarjetaProducto";
import { BotonEnlace } from "@/components/ui/Boton";
import { TIENDA } from "@/config/tienda";
import { useProductos } from "@/hooks/datos";
import { facetas, formatoCapacidad } from "@/lib/dominio/catalogo";
import type { FiltroProductos, OrdenProductos } from "@/types/dominio";

const ORDENES: { valor: OrdenProductos; texto: string }[] = [
  { valor: "relevancia", texto: "Recomendados" },
  { valor: "precio-asc", texto: "Precio: menor a mayor" },
  { valor: "precio-desc", texto: "Precio: mayor a menor" },
  { valor: "nuevos", texto: "Más nuevos" },
];

const lista = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function Catalogo({ base, mensajeVacio = "Todavía no hay productos en esta categoría." }: { base: FiltroProductos; mensajeVacio?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const gen = lista(params.get("gen")).map(Number);
  const cap = lista(params.get("cap")).map(Number);
  const color = lista(params.get("color"));
  const orden = (params.get("orden") as OrdenProductos) || "relevancia";

  const { productos: todos } = useProductos(base);
  const { productos } = useProductos({
    ...base,
    generaciones: gen.length ? gen : undefined,
    capacidadesGB: cap.length ? cap : undefined,
    colores: color.length ? color : undefined,
    orden,
  });
  const f = useMemo(() => (todos ? facetas(todos) : null), [todos]);

  const actualizar = (clave: string, valores: (string | number)[]) => {
    const p = new URLSearchParams(params.toString());
    if (valores.length) p.set(clave, valores.join(","));
    else p.delete(clave);
    router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
  };
  const alternar = <T extends string | number>(clave: string, actual: T[], v: T) =>
    actualizar(clave, actual.includes(v) ? actual.filter((x) => x !== v) : [...actual, v]);

  const hayFiltros = gen.length + cap.length + color.length > 0;

  if (todos && todos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-linea px-6 py-16 text-center">
        <p className="text-xl font-light">{mensajeVacio}</p>
        <p className="mx-auto mt-2 max-w-md text-niebla">
          Como importamos a pedido, podemos conseguir el que buscas. Escríbenos y te cotizamos.
        </p>
        <BotonEnlace href={`https://wa.me/${TIENDA.whatsapp}`} externo className="mt-6">
          Cotizar por WhatsApp
        </BotonEnlace>
      </div>
    );
  }

  return (
    <>
      {f && (
        <div className="mb-10 space-y-4 border-b border-linea pb-6">
          {f.generaciones.length > 1 && (
            <GrupoFiltro titulo="Generación">
              {f.generaciones.map((g) => (
                <Chip key={g} activo={gen.includes(g)} onClick={() => alternar("gen", gen, g)}>
                  iPhone {g}
                </Chip>
              ))}
            </GrupoFiltro>
          )}
          {f.capacidadesGB.length > 1 && (
            <GrupoFiltro titulo="Capacidad">
              {f.capacidadesGB.map((c) => (
                <Chip key={c} activo={cap.includes(c)} onClick={() => alternar("cap", cap, c)}>
                  {formatoCapacidad(c)}
                </Chip>
              ))}
            </GrupoFiltro>
          )}
          {f.colores.length > 1 && (
            <GrupoFiltro titulo="Color">
              {f.colores.map((c) => (
                <Chip key={c} activo={color.includes(c)} onClick={() => alternar("color", color, c)}>
                  {c}
                </Chip>
              ))}
            </GrupoFiltro>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-sm text-niebla" aria-live="polite">
              {productos ? `${productos.length} ${productos.length === 1 ? "modelo" : "modelos"}` : "Cargando…"}
              {hayFiltros && (
                <button
                  type="button"
                  className="ml-3 text-hueso underline underline-offset-4 hover:text-lima"
                  onClick={() => router.replace(pathname, { scroll: false })}
                >
                  Quitar filtros
                </button>
              )}
            </p>
            <label className="flex items-center gap-2 text-sm text-niebla">
              Ordenar por
              <select
                value={orden}
                onChange={(e) => actualizar("orden", e.target.value === "relevancia" ? [] : [e.target.value])}
                className="rounded-full border border-linea bg-superficie px-3 py-1.5 text-hueso focus:border-turquesa focus:outline-none"
              >
                {ORDENES.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.texto}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {productos && productos.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-xl font-light">Ningún modelo tiene esa combinación.</p>
          <button
            type="button"
            className="mt-4 text-lima underline underline-offset-4"
            onClick={() => router.replace(pathname, { scroll: false })}
          >
            Quitar filtros
          </button>
        </div>
      ) : (
        <GrillaProductos productos={productos} />
      )}
    </>
  );
}

function GrupoFiltro({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <legend className="sr-only">{titulo}</legend>
      <span className="w-24 shrink-0 text-sm text-niebla" aria-hidden="true">
        {titulo}
      </span>
      <div className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 pb-1">{children}</div>
    </fieldset>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm whitespace-nowrap transition-colors ${
        activo ? "border-lima bg-lima/10 text-lima" : "border-linea text-niebla hover:border-niebla hover:text-hueso"
      }`}
    >
      {children}
    </button>
  );
}
