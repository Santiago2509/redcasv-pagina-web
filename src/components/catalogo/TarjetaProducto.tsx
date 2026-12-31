import Link from "next/link";
import { enlaceProducto } from "@/data/vitrinas";
import { formatoCOP, precioDesde, stockTotal } from "@/lib/dominio/catalogo";
import type { ProductoConVariantes } from "@/types/dominio";
import { VisualProducto } from "./VisualProducto";

export function TarjetaProducto({ producto }: { producto: ProductoConVariantes }) {
  const desde = precioDesde(producto);
  const enBodega = stockTotal(producto) > 0;

  return (
    <Link href={enlaceProducto(producto.slug)} className="group block focus-visible:outline-offset-4">
      <VisualProducto
        producto={producto}
        className="aspect-[4/5] rounded-2xl border border-linea transition-colors duration-300 group-hover:border-turquesa/60"
      />
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg leading-snug font-normal tracking-tight">{producto.nombre}</h3>
          {desde != null && <p className="mt-1 text-sm text-niebla">Desde {formatoCOP(desde)}</p>}
        </div>
        {producto.nuevo && (
          <span className="mt-1 shrink-0 rounded-full border border-lima/50 px-2.5 py-0.5 text-xs text-lima">Nuevo</span>
        )}
      </div>
      <div className="mt-3 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
        <ul className="flex flex-wrap gap-1.5" aria-label={`Colores: ${producto.colores.map((c) => c.nombre).join(", ")}`}>
          {producto.colores.map((c) => (
            <li
              key={c.nombre}
              className="size-3.5 rounded-full ring-1 ring-hueso/20"
              style={{ background: c.hex }}
              title={c.nombre}
            />
          ))}
        </ul>
        <span className="text-xs text-niebla">{enBodega ? "Entrega inmediata" : "Bajo pedido"}</span>
      </div>
    </Link>
  );
}

export function TarjetaEsqueleto() {
  return (
    <div aria-hidden="true">
      <div className="aspect-[4/5] animate-pulse rounded-2xl bg-superficie" />
      <div className="mt-4 h-5 w-2/3 animate-pulse rounded bg-superficie" />
      <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-superficie" />
    </div>
  );
}

export function GrillaProductos({ productos }: { productos?: ProductoConVariantes[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
      {productos
        ? productos.map((p) => <TarjetaProducto key={p.id} producto={p} />)
        : Array.from({ length: 4 }, (_, i) => <TarjetaEsqueleto key={i} />)}
    </div>
  );
}
