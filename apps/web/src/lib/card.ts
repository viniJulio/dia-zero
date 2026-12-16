import type { ChinesData, Day, DolarData, LuaData, SalarioData, SignoData, VidaData } from "@diazero/data";
import { BRAND } from "@diazero/shared";
import { capitalizar, dataPorExtenso, numero, reais, valorNaMoeda } from "./format";
import { moonShape } from "./moon";

/**
 * Cartão para compartilhar, desenhado no navegador (canvas). Nada é enviado a servidor algum.
 * Só usa dados gratuitos do dia e, se a pessoa digitou, o primeiro nome. A cidade e a hora NÃO entram no cartão.
 */

export const CARD_W = 1080;
export const CARD_H = 1350;

const VOID = "#0a0919";
const NIGHT = "#1a1245";
const IVORY = "#f5efe3";
const GOLD = "#f0c36b";
const VIOLET = "#9d7dff";
const GLIFOS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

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
  const glow = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 2.1);
  glow.addColorStop(0, "rgba(240,195,107,0.28)");
  glow.addColorStop(0.5, "rgba(157,125,255,0.14)");
  glow.addColorStop(1, "rgba(157,125,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // disco escuro
  ctx.fillStyle = "#2b2470";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // parte iluminada (a mesma geometria do desenho na tela)
  const shape = moonShape(p, true);
  const ouro = ctx.createLinearGradient(-r, -r, r, r);
  ouro.addColorStop(0, "#fbe3a5");
  ouro.addColorStop(1, "#d9a645");
  ctx.fillStyle = ouro;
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
  ctx.strokeStyle = "rgba(240,195,107,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Anel do zodíaco em volta da Lua: dois círculos, 12 divisões e os 12 glifos. */
function desenharRoda(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(240,195,107,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,195,107,0.3)";
  ctx.beginPath();
  ctx.arc(0, 0, r - 46, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 46), Math.sin(a) * (r - 46));
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
    const am = a + (15 * Math.PI) / 180;
    ctx.fillStyle = GOLD;
    ctx.font = '30px "Simbolos Astrais", "Noto Sans Symbols", "Segoe UI Symbol", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${GLIFOS[i]}\uFE0E`, Math.cos(am) * (r - 23), Math.sin(am) * (r - 23));
  }
  ctx.restore();
}

/** Até 3 fatos curtos, só dos capítulos que estão prontos. Nada é inventado para completar. */
export function fatosDoCartao(day: Day): string[] {
  const fatos: string[] = [];
  const sig = day.capitulos.signo;
  if (sig.status === "ok") {
    const d = sig.data as SignoData;
    // Num dia de virada, sem a hora, o signo é incerto: não afirmamos um só.
    fatos.push(d.solar.incerto ? "Nasceu num dia de virada de signo" : `Sol em ${d.solar.signo.nome} ${d.solar.signo.simbolo}\uFE0E`);
  }
  const lua = day.capitulos.lua;
  if (lua.status === "ok") {
    const d = lua.data as LuaData;
    fatos.push(`${d.fase}, ${d.iluminacaoPercentual}% iluminada`);
  }
  const ch = day.capitulos.chines;
  if (ch.status === "ok") {
    const d = ch.data as ChinesData;
    fatos.push(`${d.animal.nome} de ${d.elemento.nome} no zodíaco chinês`);
  }
  if (fatos.length < 3) {
    const vida = day.capitulos.vida_em_numeros;
    if (vida.status === "ok") fatos.push(`${numero((vida.data as VidaData).diasVividos)} dias de vida até hoje`);
  }
  if (fatos.length < 3) {
    const dolar = day.capitulos.dolar;
    const salario = day.capitulos.salario_minimo;
    if (salario.status === "ok" && (salario.data as SalarioData).realEmReaisDeHoje !== null) {
      const s = salario.data as SalarioData;
      fatos.push(`Salário mínimo: ${reais(s.realEmReaisDeHoje as number)} em reais de hoje`);
    } else if (dolar.status === "ok") {
      const d = dolar.data as DolarData;
      fatos.push(`US$ 1 = ${valorNaMoeda(d.valorNaMoedaDaEpoca, d.moeda.symbol)}`);
    }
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

function estrela4(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

export async function desenharCartao(day: Day, primeiroNome: string): Promise<HTMLCanvasElement> {
  // As fontes do site precisam estar carregadas antes de desenhar, senão o canvas usa a fonte padrão.
  if (document.fonts?.load) {
    await Promise.all([
      document.fonts.load('600 80px "Cormorant Garamond Variable"', "Aáãçéõú0123456789"),
      document.fonts.load('italic 500 40px "Cormorant Garamond Variable"', "Aáãçéõú"),
      document.fonts.load('600 32px "Cinzel Variable"', "AÁÃÇÉÕÚ"),
      document.fonts.load('500 32px "Figtree Variable"', "Aáãçéõú0123456789"),
      document.fonts.load('30px "Simbolos Astrais"', "♈♓\uFE0E"),
    ]).catch(() => undefined);
  }

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");

  const display = '"Cormorant Garamond Variable", Georgia, serif';
  const rotulo = '"Cinzel Variable", Georgia, serif';
  const sans = '"Figtree Variable", system-ui, sans-serif';

  // fundo: noite com um clarão violeta no alto
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, NIGHT);
  bg.addColorStop(0.55, "#110d33");
  bg.addColorStop(1, VOID);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const clarao = ctx.createRadialGradient(CARD_W / 2, 330, 40, CARD_W / 2, 330, 640);
  clarao.addColorStop(0, "rgba(157,125,255,0.38)");
  clarao.addColorStop(1, "rgba(157,125,255,0)");
  ctx.fillStyle = clarao;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // estrelas: sempre as mesmas para a mesma data
  const seed = Number(day.nascimento.replaceAll("-", ""));
  const rnd = mulberry32(seed);
  for (let i = 0; i < 130; i++) {
    const x = rnd() * CARD_W;
    const y = rnd() * CARD_H;
    const r = 0.7 + rnd() * 2;
    ctx.globalAlpha = 0.2 + rnd() * 0.65;
    ctx.fillStyle = rnd() > 0.85 ? GOLD : IVORY;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // moldura dourada fina, com estrelas nos cantos
  ctx.strokeStyle = "rgba(240,195,107,0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, CARD_W - 72, CARD_H - 72);
  ctx.strokeStyle = "rgba(240,195,107,0.25)";
  ctx.strokeRect(52, 52, CARD_W - 104, CARD_H - 104);
  ctx.fillStyle = GOLD;
  for (const [x, y] of [[36, 36], [CARD_W - 36, 36], [36, CARD_H - 36], [CARD_W - 36, CARD_H - 36]] as const) estrela4(ctx, x, y, 16);

  // roda do zodíaco e lua
  desenharRoda(ctx, CARD_W / 2, 360, 250);
  const lua = day.capitulos.lua;
  if (lua.status === "ok") desenharLua(ctx, CARD_W / 2, 360, 140, (lua.data as LuaData).anguloDeFase / 360);

  const t = textoDoCartao(day, primeiroNome);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "rgba(245,239,227,0.8)";
  ctx.font = `italic 500 52px ${display}`;
  ctx.fillText(t.titulo, CARD_W / 2, 700);

  ctx.fillStyle = IVORY;
  ctx.font = `600 96px ${display}`;
  const linhasData = quebrar(ctx, t.data, CARD_W - 170);
  linhasData.forEach((l, i) => ctx.fillText(l, CARD_W / 2, 796 + i * 100));
  let y = 796 + linhasData.length * 100;

  if (t.semana) {
    ctx.fillStyle = GOLD;
    ctx.font = `600 34px ${rotulo}`;
    ctx.fillText(t.semana.toUpperCase().split("").join(" "), CARD_W / 2, y - 6);
    y += 34;
  }

  // fatos
  y += 66;
  for (const fato of t.fatos) {
    ctx.fillStyle = VIOLET;
    estrela4(ctx, CARD_W / 2, y - 48, 11);
    ctx.fillStyle = IVORY;
    // Os glifos dos signos vêm da fonte de símbolos; o resto, da fonte normal.
    ctx.font = `500 40px ${sans}, "Simbolos Astrais"`;
    const linhas = quebrar(ctx, fato, CARD_W - 190);
    linhas.forEach((l, i) => ctx.fillText(l, CARD_W / 2, y + i * 50));
    y += linhas.length * 50 + 52;
  }

  // rodapé
  ctx.fillStyle = "rgba(245,239,227,0.62)";
  ctx.font = `600 26px ${rotulo}`;
  const site: string = BRAND.siteUrl; // vazio até o endereço do site ser definido
  ctx.fillText((site ? `${BRAND.name} · ${site.replace(/^https?:\/\//, "")}` : BRAND.name).toUpperCase().split("").join(" "), CARD_W / 2, CARD_H - 84);

  return canvas;
}

export function canvasParaBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("falha ao gerar a imagem"))), "image/png"));
}
