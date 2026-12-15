/**
 * Geometria da parte iluminada da Lua, usada pelo desenho em SVG (tela) e em canvas (cartão).
 * `p` é a fração do ciclo: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante.
 * Na tela do navegador, o ângulo Sol–Lua de 0 a 360° (campo `anguloDeFase`) vira p = ângulo ÷ 360.
 */
export type MoonShape =
  | { kind: "none" } // lua nova: nada iluminado
  | { kind: "full" }
  | {
      kind: "partial";
      /** Meia-largura do terminador (a linha entre claro e escuro), em fração do raio. */
      rx: number;
      /** Mais da metade iluminada (gibosa) ou menos (crescente/minguante). */
      gibbous: boolean;
      /** Espelha o desenho: o lado iluminado fica à esquerda. */
      mirrored: boolean;
    };

/**
 * `hemisferioSul`: no Brasil (quase todo no hemisfério sul) a Lua crescente aparece iluminada do lado ESQUERDO,
 * ao contrário do que se vê nos desenhos do hemisfério norte.
 */
export function moonShape(p: number, hemisferioSul = true): MoonShape {
  const frac = ((p % 1) + 1) % 1;
  if (frac < 0.0025 || frac > 0.9975) return { kind: "none" };
  if (Math.abs(frac - 0.5) < 0.0025) return { kind: "full" };
  const waxing = frac < 0.5;
  const q = waxing ? frac : 1 - frac; // 0..0,5
  const rx = Math.abs(Math.cos(2 * Math.PI * q));
  // No hemisfério norte, a lua crescente é iluminada à direita; no sul, à esquerda.
  const mirrored = hemisferioSul ? waxing : !waxing;
  return { kind: "partial", rx, gibbous: q > 0.25, mirrored };
}

/** Caminho SVG da parte iluminada, para um disco de raio `r` centrado em (0, 0). */
export function moonSvgPath(shape: MoonShape, r: number): string | null {
  if (shape.kind === "none") return null;
  if (shape.kind === "full") return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const rx = shape.rx * r;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${shape.gibbous ? 1 : 0} 0 ${-r}Z`;
}
