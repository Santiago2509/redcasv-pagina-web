import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Encabezado de sección con la franja degradada y corte diagonal,
 * tomado directamente de la cabecera de los catálogos de Redcasv.
 */
export function Franja({
  titulo,
  detalle,
  enlace,
  id,
}: {
  titulo: ReactNode;
  detalle?: ReactNode;
  enlace?: { href: string; texto: string };
  id?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4" id={id}>
      <div className="bg-franja corte-franja py-2.5 pr-14 pl-5 text-negro md:py-3 md:pr-16 md:pl-6">
        <h2 className="text-xl leading-none font-medium tracking-tight md:text-2xl">{titulo}</h2>
        {detalle && <p className="mt-1 text-sm leading-tight font-normal opacity-80">{detalle}</p>}
      </div>
      {enlace && (
        <Link
          href={enlace.href}
          className="shrink-0 pb-1 text-sm text-niebla underline-offset-4 transition-colors hover:text-lima hover:underline"
        >
          {enlace.texto}
        </Link>
      )}
    </div>
  );
}
