/* eslint-disable @next/next/no-img-element -- en modo local las fotos son data URLs */
import { FOTOS_CATALOGO } from "@/data/fotos-catalogo";
import type { Producto } from "@/types/dominio";

/**
 * Muestra la foto del producto si Redcasv ya la subió. Mientras tanto dibuja
 * un visual tipográfico propio: el número de generación gigante en contorno
 * degradado sobre un resplandor del color elegido. Nunca una imagen rota.
 */
export function VisualProducto({
  producto,
  color,
  tamano = "tarjeta",
  className = "",
  sinSufijo = false,
}: {
  sinSufijo?: boolean;
  producto: Producto;
  color?: string;
  tamano?: "tarjeta" | "ficha" | "mini";
  className?: string;
}) {
  const colorSel = producto.colores.find((c) => c.nombre === color) ?? producto.colores[0];
  const fotos = [...producto.imagenes].sort((a, b) => a.orden - b.orden);
  const foto = fotos.find((f) => f.color === colorSel?.nombre) ?? fotos[0];

  // Sin fotos propias: foto de referencia del catálogo. Si se pidió un color concreto
  // (ficha, carrito) solo se usa la foto de ese color, para no mostrar otro tono.
  const referencias = fotos.length ? [] : (FOTOS_CATALOGO[producto.slug] ?? []);
  const referencia = color
    ? referencias.find((r) => r.colores.includes(color))
    : referencias[0];

  if (foto || referencia) {
    const url = foto ? foto.url : referencia!.url;
    const alt = foto ? foto.alt || producto.nombre : `${producto.nombre}${color ? ` ${color}` : ""}`;
    return (
      <div className={`relative overflow-hidden bg-superficie ${className}`}>
        <img src={url} alt={alt} className="size-full object-contain p-[8%]" loading="lazy" />
      </div>
    );
  }

  let numero = producto.generacion ? String(producto.generacion) : producto.nombre.charAt(0);
  let sufijo = producto.nombre
    .replace(/^iPhone\s*/i, "")
    .replace(String(producto.generacion ?? ""), "")
    .trim();
  // "17e", "16e": la letra va pegada al número
  if (sufijo === "e") {
    numero += "e";
    sufijo = "";
  }
  const hex = colorSel?.hex ?? "#22a99a";
  const gid = `g-${producto.id}-${tamano}`;
  const tamanos = {
    tarjeta: "text-[9rem] md:text-[10rem]",
    ficha: "text-[13rem] md:text-[19rem]",
    mini: "text-[3.25rem]",
  };

  return (
    <div
      className={`relative isolate grid place-items-center overflow-hidden bg-superficie ${className}`}
      aria-hidden="true"
    >
      {/* Resplandor del color seleccionado */}
      <div
        className="absolute inset-0 -z-10 transition-[background] duration-500"
        style={{
          background: `radial-gradient(60% 55% at 50% 58%, ${hex}55 0%, ${hex}14 45%, transparent 75%)`,
        }}
      />
      <svg viewBox="0 0 200 140" className={`w-[86%] ${tamanos[tamano]}`}>
        <defs>
          <linearGradient id={gid} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#2e8a8c" />
            <stop offset="0.5" stopColor="#22a99a" />
            <stop offset="1" stopColor="#7cc242" />
          </linearGradient>
        </defs>
        <text
          x="100"
          y="104"
          textAnchor="middle"
          fontSize={numero.length > 3 ? 64 : numero.length > 2 ? 92 : 112}
          fontWeight="200"
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={tamano === "mini" ? 2.2 : 1.1}
          letterSpacing="-4"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          {numero}
        </text>
      </svg>
      {sufijo && tamano !== "mini" && !sinSufijo && (
        <span
          className={`absolute font-light tracking-tight text-hueso/85 ${
            tamano === "ficha" ? "bottom-[14%] text-2xl md:text-3xl" : "bottom-[12%] text-base"
          }`}
        >
          {sufijo}
        </span>
      )}
    </div>
  );
}
