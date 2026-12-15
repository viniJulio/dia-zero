import { moonShape, moonSvgPath } from "../lib/moon";

interface Props {
  /** Fração do ciclo: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante. */
  p: number;
  /** Descrição para leitores de tela (ex.: "Lua crescente, 34% iluminada"). */
  label: string;
  className?: string;
}

/** Uma Lua desenhada em SVG, vista do Brasil (hemisfério sul). */
export function MoonPhase({ p, label, className = "size-20" }: Props) {
  const r = 40;
  const shape = moonShape(p, true);
  const d = moonSvgPath(shape, r);
  return (
    <svg viewBox={`${-r - 2} ${-r - 2} ${2 * r + 4} ${2 * r + 4}`} className={className} role="img" aria-label={label}>
      <circle r={r} fill="#2d2a63" />
      {d && <path d={d} fill="#f5b94a" transform={shape.kind === "partial" && shape.mirrored ? "scale(-1 1)" : undefined} />}
      <circle r={r} fill="none" stroke="#f5b94a" strokeOpacity={0.35} strokeWidth={1.5} />
    </svg>
  );
}
