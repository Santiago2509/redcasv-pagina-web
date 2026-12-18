/**
 * Las ondas de líneas del catálogo de Redcasv, dibujadas con matemática:
 * varias sinusoides con fase y amplitud distintas, con trazo degradado teal → lima.
 * El patrón se repite cada `periodo` px para poder desplazarlo en bucle sin saltos.
 */
interface Props {
  className?: string;
  lineas?: number;
  alto?: number;
  /** Desplazamiento lento continuo (se desactiva con reducir movimiento). */
  animada?: boolean;
  id?: string;
}

const PERIODO = 600;

function onda(i: number, total: number, alto: number): string {
  const centro = alto / 2;
  const amp = alto * (0.12 + 0.28 * Math.sin((i / total) * Math.PI));
  const fase = (i / total) * Math.PI * 0.9;
  const puntos: string[] = [];
  // Dos periodos para el bucle
  for (let x = 0; x <= PERIODO * 2; x += 12) {
    const t = (x / PERIODO) * Math.PI * 2;
    const y = centro + amp * Math.sin(t + fase) * Math.cos(t * 0.5 + fase * 0.6) ** 2 * (1 + 0.15 * Math.sin(t * 3 + i));
    puntos.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`);
  }
  return puntos.join(" ");
}

export function Ondas({ className, lineas = 22, alto = 220, animada = true, id = "ondas" }: Props) {
  const gid = `${id}-grad`;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${PERIODO} ${alto}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2e8a8c" stopOpacity="0" />
          <stop offset="0.25" stopColor="#22a99a" />
          <stop offset="0.6" stopColor="#7cc242" />
          <stop offset="1" stopColor="#7cc242" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${gid})`} fill="none" strokeWidth="0.9" vectorEffect="non-scaling-stroke">
        <g className={animada ? "animate-[deriva_38s_linear_infinite]" : undefined}>
          {Array.from({ length: lineas }, (_, i) => (
            <path key={i} d={onda(i, lineas, alto)} strokeOpacity={0.25 + 0.6 * (i / lineas)} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </g>
      <style>{`@keyframes deriva { to { transform: translateX(-${PERIODO}px); } }`}</style>
    </svg>
  );
}
