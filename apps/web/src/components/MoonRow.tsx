import { moonShape, moonSvgPath } from "../lib/moon";

/**
 * Fileira decorativa com as 8 fases da Lua, desenhada em SVG.
 * `p` é a fração do ciclo: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante.
 */
function litPath(r: number, p: number): { d: string; mirrored: boolean } | null {
  const shape = moonShape(p, false); // desenho decorativo no estilo do hemisfério norte
  const d = moonSvgPath(shape, r);
  return d ? { d, mirrored: shape.kind === "partial" && shape.mirrored } : null;
}

const PHASES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];

export function MoonRow({ className = "" }: { className?: string }) {
  const r = 14;
  const gap = 12;
  const width = PHASES.length * (2 * r) + (PHASES.length - 1) * gap;
  return (
    <svg
      viewBox={`0 0 ${width} ${2 * r}`}
      className={className}
      role="img"
      aria-label="As oito fases da Lua, da nova à minguante"
    >
      {PHASES.map((p, i) => {
        const cx = r + i * (2 * r + gap);
        const lit = litPath(r, p);
        return (
          <g key={p} transform={`translate(${cx} ${r})`}>
            <circle r={r} fill="currentColor" opacity={0.1} />
            {lit && (
              <path d={lit.d} fill="#f0c36b" transform={lit.mirrored ? "scale(-1 1)" : undefined} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
