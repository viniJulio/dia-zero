/**
 * A roda do zodíaco: arte decorativa (não carrega dados). Os 12 glifos giram devagar; com "reduzir movimento" ficam parados.
 * `children` é desenhado no centro (viewBox 400×400, centro em 200,200).
 */
const GLIFOS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

/** Estrelas e linhas de uma "constelação" desenhada à mão (só decoração). */
const PONTOS: [number, number][] = [
  [118, 150],
  [150, 118],
  [196, 132],
  [246, 108],
  [282, 150],
  [268, 214],
  [222, 238],
  [170, 224],
];

export function Roda({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="roda-brilho" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#9d7dff" stopOpacity="0.38" />
          <stop offset="0.6" stopColor="#5a3fd6" stopOpacity="0.12" />
          <stop offset="1" stopColor="#5a3fd6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="200" fill="url(#roda-brilho)" />

      <g className="origin-center animate-giro [transform-box:fill-box]">
        <circle cx="200" cy="200" r="190" fill="none" stroke="#f0c36b" strokeOpacity="0.55" strokeWidth="1" />
        <circle cx="200" cy="200" r="150" fill="none" stroke="#f0c36b" strokeOpacity="0.35" strokeWidth="1" />
        {GLIFOS.map((g, i) => {
          const a = (i * 30 - 90) * (Math.PI / 180);
          const x = 200 + 170 * Math.cos(a + (15 * Math.PI) / 180);
          const y = 200 + 170 * Math.sin(a + (15 * Math.PI) / 180);
          return (
            <g key={g}>
              <line
                x1={200 + 150 * Math.cos(a)}
                y1={200 + 150 * Math.sin(a)}
                x2={200 + 190 * Math.cos(a)}
                y2={200 + 190 * Math.sin(a)}
                stroke="#f0c36b"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="19"
                fill="#f0c36b"
                className="glifo"
                transform={`rotate(${i * 30 + 15} ${x} ${y})`}
              >
                {g}
                {"︎"}
              </text>
            </g>
          );
        })}
      </g>

      <g className="origin-center animate-giro-inverso [transform-box:fill-box]">
        <circle cx="200" cy="200" r="118" fill="none" stroke="#bba6ff" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="2 7" />
        <circle cx="200" cy="200" r="96" fill="none" stroke="#bba6ff" strokeOpacity="0.25" strokeWidth="1" />
      </g>

      <polyline points={PONTOS.map((p) => p.join(",")).join(" ")} fill="none" stroke="#f5efe3" strokeOpacity="0.22" strokeWidth="1" />
      {PONTOS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.6 : 1.7} fill="#f5efe3" className="animate-cintilar" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
      {children}
    </svg>
  );
}
