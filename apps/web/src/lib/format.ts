/** Formatação em português do Brasil. Datas ISO (AAAA-MM-DD) são tratadas como dia de calendário, sem fuso. */

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function partes(iso: string): { y: number; m: number; d: number } {
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

/** 1988-03-15 → "15 de março de 1988" */
export function dataPorExtenso(iso: string): string {
  const { y, m, d } = partes(iso);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}

/** 1988-03-15 → "15/03/1988" */
export function dataCurta(iso: string): string {
  const { y, m, d } = partes(iso);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

/** 1988-03 → "março de 1988" */
export function mesPorExtenso(ym: string): string {
  const { y, m } = partes(`${ym}-01`);
  return `${MESES[m - 1]} de ${y}`;
}

export function numero(n: number, casas = 0): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

/** Valor na moeda da época: "R$ 5,32", "Cr$ 12.345,00", "NCz$ 3,50". */
export function valorNaMoeda(valor: number, simbolo: string): string {
  // Valores muito pequenos (moedas antigas em reais de hoje) precisam de mais casas para não virar "0,00".
  const casas = valor !== 0 && Math.abs(valor) < 0.01 ? 4 : 2;
  return `${simbolo} ${numero(valor, casas)}`;
}

export const reais = (valor: number): string => valorNaMoeda(valor, "R$");

/** Primeira letra maiúscula (para "terça-feira" no começo de frase). */
export const capitalizar = (s: string): string => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** Data de hoje no calendário local do navegador (AAAA-MM-DD), para limitar o campo de data. */
export function hojeLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
