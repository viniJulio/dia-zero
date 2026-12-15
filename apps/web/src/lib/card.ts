import type { Day, DolarData, LuaData, SalarioData, VidaData } from "@diazero/data";
import { BRAND } from "@diazero/shared";
import { capitalizar, dataPorExtenso, numero, reais, valorNaMoeda } from "./format";
import { moonShape } from "./moon";

/**
 * Cartão para compartilhar, desenhado no navegador (canvas). Nada é enviado a servidor algum.
 * Só usa dados gratuitos do dia e, se a pessoa digitou, o primeiro nome. A cidade e a hora NÃO entram no cartão.
 */

export const CARD_W = 1080;
export const CARD_H = 1350;

const NIGHT = "#1f1d45";
const NIGHT_2 = "#2d2a63";
const PAPER = "#faf6ef";
const SUN = "#f5b94a";
const DAWN = "#f26b4e";

/** Pseudo-aleatório repetível (as estrelas do mesmo dia ficam sempre no mesmo lugar). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number): string[] {
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of texto.split(" ")) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (atual && ctx.measureText(tentativa).width > largura) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function desenharLua(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, p: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // brilho suave
  const glow = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 1.7);
  glow.addColorStop(0, "rgba(245,185,74,0.22)");
  glow.addColorStop(1, "rgba(245,185,74,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // disco escuro
  ctx.fillStyle = "#3a3780";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // parte iluminada (a mesma geometria do desenho na tela)
  const shape = moonShape(p, true);
  ctx.fillStyle = SUN;
  if (shape.kind === "full") {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape.kind === "partial") {
    if (shape.mirrored) ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false); // semicírculo da direita, de cima para baixo
    // terminador: de baixo para cima, passando pela esquerda (gibosa) ou pela direita (crescente/minguante)
    ctx.ellipse(0, 0, Math.max(shape.rx * r, 0.001), r, 0, Math.PI / 2, -Math.PI / 2, !shape.gibbous);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(245,185,74,0.4)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Até 3 fatos curtos, só dos capítulos que estão prontos. Nada é inventado para completar. */
export function fatosDoCartao(day: Day): string[] {
  const fatos: string[] = [];
  const lua = day.capitulos.lua;
  if (lua.status === "ok") {
    const d = lua.data as LuaData;
    fatos.push(`${d.fase}, ${d.iluminacaoPercentual}% iluminada`);
  }
  const vida = day.capitulos.vida_em_numeros;
  if (vida.status === "ok") fatos.push(`${numero((vida.data as VidaData).diasVividos)} dias de vida até hoje`);
  const dolar = day.capitulos.dolar;
  const salario = day.capitulos.salario_minimo;
  if (salario.status === "ok" && (salario.data as SalarioData).realEmReaisDeHoje !== null) {
    const s = salario.data as SalarioData;
    fatos.push(`Salário mínimo: ${reais(s.realEmReaisDeHoje as number)} em reais de hoje`);
  } else if (dolar.status === "ok") {
    const d = dolar.data as DolarData;
    fatos.push(`US$ 1 = ${valorNaMoeda(d.valorNaMoedaDaEpoca, d.moeda.symbol)}`);
  }
  return fatos.slice(0, 3);
}

export function textoDoCartao(day: Day, primeiroNome: string): { titulo: string; data: string; semana: string; fatos: string[] } {
  const vida = day.capitulos.vida_em_numeros;
  const semana = vida.status === "ok" ? capitalizar((vida.data as VidaData).diaDaSemana) : "";
  return {
    titulo: primeiroNome ? `${primeiroNome} nasceu em` : "Eu nasci em",
    data: dataPorExtenso(day.nascimento),
    semana,
    fatos: fatosDoCartao(day),
  };
}

export async function desenharCartao(day: Day, primeiroNome: string): Promise<HTMLCanvasElement> {
  // As fontes do site precisam estar carregadas antes de desenhar, senão o canvas usa a fonte padrão.
  if (document.fonts?.load) {
    await Promise.all([
      document.fonts.load('600 80px "Fraunces Variable"', "Aáãçéõú0123456789"),
      document.fonts.load('italic 500 40px "Fraunces Variable"', "Aáãçéõú"),
      document.fonts.load('500 32px "Figtree Variable"', "Aáãçéõú0123456789"),
      document.fonts.load('700 32px "Figtree Variable"', "Aáãçéõú"),
    ]).catch(() => undefined);
  }

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");

  const display = '"Fraunces Variable", Georgia, serif';
  const sans = '"Figtree Variable", system-ui, sans-serif';

  // fundo
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, NIGHT);
  bg.addColorStop(1, NIGHT_2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // estrelas: sempre as mesmas para a mesma data
  const seed = Number(day.nascimento.replaceAll("-", ""));
  const rnd = mulberry32(seed);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * CARD_W;
    const y = rnd() * 540; // só acima do texto
    const r = 0.8 + rnd() * 2.2;
    ctx.globalAlpha = 0.25 + rnd() * 0.6;
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // lua
  const lua = day.capitulos.lua;
  if (lua.status === "ok") desenharLua(ctx, CARD_W / 2, 330, 150, (lua.data as LuaData).anguloDeFase / 360);

  const t = textoDoCartao(day, primeiroNome);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "rgba(250,246,239,0.75)";
  ctx.font = `italic 500 46px ${display}`;
  ctx.fillText(t.titulo, CARD_W / 2, 600);

  ctx.fillStyle = PAPER;
  ctx.font = `600 84px ${display}`;
  const linhasData = quebrar(ctx, t.data, CARD_W - 140);
  linhasData.forEach((l, i) => ctx.fillText(l, CARD_W / 2, 700 + i * 92));
  let y = 700 + linhasData.length * 92;

  if (t.semana) {
    ctx.fillStyle = SUN;
    ctx.font = `700 40px ${sans}`;
    ctx.fillText(t.semana.toUpperCase().split("").join(" "), CARD_W / 2, y + 10);
    y += 40;
  }

  // fatos
  y += 70;
  ctx.font = `500 40px ${sans}`;
  for (const fato of t.fatos) {
    ctx.fillStyle = DAWN;
    ctx.beginPath();
    ctx.arc(CARD_W / 2, y - 62, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAPER;
    const linhas = quebrar(ctx, fato, CARD_W - 160);
    linhas.forEach((l, i) => ctx.fillText(l, CARD_W / 2, y + i * 50));
    y += linhas.length * 50 + 56;
  }

  // rodapé
  ctx.fillStyle = "rgba(250,246,239,0.6)";
  ctx.font = `500 30px ${sans}`;
  const site: string = BRAND.siteUrl; // vazio até o endereço do site ser definido
  ctx.fillText(site ? `${BRAND.name} · ${site.replace(/^https?:\/\//, "")}` : BRAND.name, CARD_W / 2, CARD_H - 70);

  return canvas;
}

export function canvasParaBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("falha ao gerar a imagem"))), "image/png"));
}
