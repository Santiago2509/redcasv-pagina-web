import { COLOR_LIMA, COLOR_TEAL, TAGLINE, TRIANGULOS, WORDMARK } from "./logo-geometria";

interface Props {
  /** "completo" incluye GRUPO EMPRESARIAL; "compacto" es para el header. */
  variante?: "completo" | "compacto" | "simbolo";
  className?: string;
  titulo?: string;
}

const VIEWBOX = {
  completo: "-2 76 376 202",
  compacto: "-2 76 376 158",
  simbolo: "72 76 228 90",
};

export function Logo({ variante = "completo", className, titulo = "Redcasv Grupo Empresarial" }: Props) {
  return (
    <svg viewBox={VIEWBOX[variante]} className={className} role="img" aria-label={titulo}>
      <path d={TRIANGULOS.izq} fill={COLOR_TEAL} />
      <path d={TRIANGULOS.centro} fill={COLOR_LIMA} />
      <path d={TRIANGULOS.der} fill={COLOR_TEAL} />
      {variante !== "simbolo" && (
        <g fill={COLOR_LIMA}>
          {WORDMARK.map((l, i) => (
            <path key={i} d={l.d} />
          ))}
        </g>
      )}
      {variante === "completo" && (
        <g fill={COLOR_LIMA}>
          {TAGLINE.map((l, i) => (
            <path key={i} d={l.d} />
          ))}
        </g>
      )}
    </svg>
  );
}
