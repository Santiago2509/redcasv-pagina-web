import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variante = "principal" | "secundario" | "fantasma";

const estilos: Record<Variante, string> = {
  principal:
    "bg-franja text-negro font-medium hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100",
  secundario: "border border-linea text-hueso hover:border-turquesa hover:text-white disabled:opacity-40",
  fantasma: "text-niebla hover:text-hueso",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base transition-[filter,color,border-color] duration-200 disabled:cursor-not-allowed";

export function Boton({
  variante = "principal",
  className = "",
  ...props
}: ComponentProps<"button"> & { variante?: Variante }) {
  return <button className={`${base} ${estilos[variante]} ${className}`} {...props} />;
}

export function BotonEnlace({
  href,
  variante = "principal",
  className = "",
  children,
  externo,
}: {
  href: string;
  variante?: Variante;
  className?: string;
  children: ReactNode;
  externo?: boolean;
}) {
  if (externo)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${base} ${estilos[variante]} ${className}`}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={`${base} ${estilos[variante]} ${className}`}>
      {children}
    </Link>
  );
}
