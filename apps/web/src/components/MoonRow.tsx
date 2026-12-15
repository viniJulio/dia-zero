/**
 * Fileira decorativa com as 8 fases da Lua, desenhada em SVG.
 * `p` é a fração do ciclo: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante.
 */
function litPath(r: number, p: number): { d: string; mirrored: boolean } | null {
  const frac = p % 1;
  if (frac === 0) return null; // lua nova: nada iluminado
  if (frac === 0.5) return { d: `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, mirrored: false };

  const waxing = frac < 0.5;
  const q = waxing ? frac : 1 - frac; // 0..0,5
  const rx = Math.abs(Math.cos(2 * Math.PI * q)) * r; // meia-largura do terminador
  const gibbous = q > 0.25;
  // Semicírculo da direita + curva do terminador (côncava no crescente, convexa no gibosa).
  const d = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${gibbous ? 1 : 0} 0 ${-r}Z`;
  return { d, mirrored: !waxing };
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
              <path d={lit.d} fill="#f5b94a" transform={lit.mirrored ? "scale(-1 1)" : undefined} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
