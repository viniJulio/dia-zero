/**
 * Moedas do Brasil e conversão para reais de hoje.
 *
 * Várias séries oficiais (ex.: dólar do Banco Central) trazem o valor NA MOEDA DA ÉPOCA, sem converter.
 * A tabela abaixo foi VALIDADA com dados reais (veja docs/fontes-de-dados.md):
 *  - trocas de moeda observadas no dólar do BCB (÷1000 em 1986, 1989 e 1993; ÷2750 em 1994);
 *  - salários mínimos oficiais conhecidos (mai/1980 = Cr$ 4.149,60; jan/1985 = Cr$ 166.560; mar/1986 = Cz$ 804;
 *    mar/1990 = Cr$ 3.674,06; jun/1994 = CR$ 147.627,08; jul/1994 = R$ 64,79).
 * Antes de 15/05/1970 NÃO validamos a conversão: não exibimos valor na moeda da época.
 */

export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

interface Era {
  /** Primeiro dia (YYYY-MM-DD) em que a moeda vigorou. */
  from: string;
  currency: Currency;
  /** Nominal ÷ divisor = reais (R$) de hoje. */
  divisor: number;
}

// Ordem cronológica crescente.
const ERAS: readonly Era[] = [
  { from: "1970-05-15", currency: { code: "BRC", symbol: "Cr$", name: "cruzeiro" }, divisor: 2_750_000_000_000 },
  { from: "1986-02-28", currency: { code: "BRZ", symbol: "Cz$", name: "cruzado" }, divisor: 2_750_000_000 },
  { from: "1989-01-16", currency: { code: "BRN", symbol: "NCz$", name: "cruzado novo" }, divisor: 2_750_000 },
  { from: "1990-03-16", currency: { code: "BRE", symbol: "Cr$", name: "cruzeiro" }, divisor: 2_750_000 },
  { from: "1993-08-01", currency: { code: "BRR", symbol: "CR$", name: "cruzeiro real" }, divisor: 2_750 },
  { from: "1994-07-01", currency: { code: "BRL", symbol: "R$", name: "real" }, divisor: 1 },
];

export const FIRST_VALIDATED_DATE = ERAS[0]!.from;

/** Moeda e divisor vigentes em uma data (YYYY-MM-DD), ou null se anterior à faixa validada. */
export function eraAt(isoDate: string): { currency: Currency; divisor: number } | null {
  let found: Era | null = null;
  for (const era of ERAS) {
    if (isoDate >= era.from) found = era;
    else break;
  }
  return found ? { currency: found.currency, divisor: found.divisor } : null;
}

/** Converte um valor em reais de hoje (como vêm do Ipeadata) para a moeda vigente na data. */
export function fromReais(valueInReais: number, isoDate: string): { value: number; currency: Currency } | null {
  const era = eraAt(isoDate);
  if (!era) return null;
  // Arredonda a 2 casas para remover ruído de ponto flutuante (ex.: 4149.600000000001).
  return { value: Math.round(valueInReais * era.divisor * 100) / 100, currency: era.currency };
}

/** Converte um valor na moeda da época (como vêm do BCB) para reais de hoje. */
export function toReais(nominal: number, isoDate: string): number | null {
  const era = eraAt(isoDate);
  return era ? nominal / era.divisor : null;
}
