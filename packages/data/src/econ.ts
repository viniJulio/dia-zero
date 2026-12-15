import dolarSnapshot from "./data/dolar.json";
import ipcaSnapshot from "./data/ipca.json";
import salarioSnapshot from "./data/salario.json";
import { SOURCES, ok, unavailable, type Chapter } from "./chapter";
import { eraAt, fromReais, FIRST_VALIDATED_DATE, type Currency } from "./currency";
import { addDays, toISODate, type YMD } from "./dates";

/* ---------- Formatos dos snapshots (gerados por scripts/refresh-econ.ts) ---------- */

export interface DolarSnapshot {
  primeiraData: string;
  ultimaData: string;
  /** Data ISO → US$ 1 na MOEDA DA ÉPOCA. */
  valores: Record<string, number>;
  /** "YYYY-MM" → média do mês, já em R$ (05/1970–11/1984, antes da série diária). */
  mediaMensal?: Record<string, number>;
}
export interface SalarioSnapshot {
  primeiroMes: string;
  ultimoMesNominal: string;
  ultimoMesReal: string;
  /** "YYYY-MM" → salário mínimo vigente, já convertido para R$ (dividido pela tabela de moedas). */
  nominal: Record<string, number>;
  /** "YYYY-MM" → salário mínimo em R$ do último mês da série (inflação descontada). */
  real: Record<string, number>;
}
export interface IpcaSnapshot {
  primeiroMes: string;
  ultimoMes: string;
  /** "YYYY-MM" → índice IPCA (dez/1993 = 100). */
  indice: Record<string, number>;
}

// Cast por `unknown`: evita que o TypeScript infira milhares de chaves literais a partir do JSON.
const DOLAR = dolarSnapshot as unknown as DolarSnapshot;
const SALARIO = salarioSnapshot as unknown as SalarioSnapshot;
const IPCA = ipcaSnapshot as unknown as IpcaSnapshot;

/** Início do Plano Real: antes disso a inflação mensal chegava a 80%, e valores "do mês" são imprecisos. */
export const PLANO_REAL = "1994-07-01";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-11" → "nov/2026" */
export function mesCurto(ym: string): string {
  const [y, m] = ym.split("-");
  return `${MESES[Number(m) - 1]}/${y}`;
}

/** "1994-07-01" → "01/07/1994" */
export function dataBR(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

const ymKey = (d: YMD) => `${String(d.y).padStart(4, "0")}-${String(d.m).padStart(2, "0")}`;

/* ---------- Dólar ---------- */

export interface DolarData {
  /** "diaria": cotação de um dia. "media_do_mes": só existe a média do mês (nascidos de 05/1970 a 11/1984). */
  tipo: "diaria" | "media_do_mes";
  /** Data da cotação usada (pode ser anterior ao nascimento: fim de semana/feriado). Nula na média do mês. */
  dataDaCotacao: string | null;
  /** Mês da média (YYYY-MM). Nulo na cotação diária. */
  mesDaMedia: string | null;
  /** US$ 1 vale quanto, na moeda vigente na época. */
  valorNaMoedaDaEpoca: number;
  moeda: Currency;
  /** Cotação mais recente que temos e a data dela. */
  cotacaoAtual: { data: string; valor: number };
  /** Só para quem nasceu na era do real: quantas vezes o dólar subiu em reais (hoje ÷ época). */
  vezesEmReais: number | null;
}

const MAX_LOOKBACK_DAYS = 7;

export function dolar(birth: YMD, snap: DolarSnapshot = DOLAR): Chapter<DolarData> {
  const birthIso = toISODate(birth);
  const lastIso = snap.ultimaData;
  const lastValue = snap.valores[lastIso];
  if (lastValue === undefined) return unavailable("dolar", "Cotação atual indisponível.", [SOURCES.bcbDolar], true);
  const cotacaoAtual = { data: lastIso, valor: lastValue };

  // Antes da série diária (28/11/1984): média do mês do Ipeadata, se a moeda da época tiver conversão validada.
  if (birthIso < snap.primeiraData) {
    const ym = ymKey(birth);
    const media = snap.mediaMensal?.[ym];
    const conv = media === undefined ? null : fromReais(media, birthIso);
    if (!conv) {
      return unavailable(
        "dolar",
        `Só temos o dólar a partir de maio de 1970 (média do mês) e, dia a dia, desde ${dataBR(snap.primeiraData)}. Antes disso a conversão entre as moedas da época não é confiável.`,
        [SOURCES.ipeaCambio],
      );
    }
    return ok(
      "dolar",
      "official",
      {
        tipo: "media_do_mes",
        dataDaCotacao: null,
        mesDaMedia: ym,
        valorNaMoedaDaEpoca: conv.value,
        moeda: conv.currency,
        cotacaoAtual,
        vezesEmReais: null,
      },
      [SOURCES.ipeaCambio],
      [
        `A cotação diária do Banco Central só começa em ${dataBR(snap.primeiraData)}. Para ${mesCurto(ym)} mostramos a média do mês.`,
        `Na época a moeda era o ${conv.currency.name} (${conv.currency.symbol}). O valor é mostrado nessa moeda, sem conversão.`,
      ],
    );
  }

  const fontes = [SOURCES.bcbDolar];
  // Fim de semana/feriado: usa o último dia útil anterior (até 7 dias).
  let used = birth;
  let value: number | undefined;
  for (let back = 0; back <= MAX_LOOKBACK_DAYS; back++) {
    used = back === 0 ? birth : addDays(birth, -back);
    value = snap.valores[toISODate(used)];
    if (value !== undefined) break;
  }
  if (value === undefined) {
    return unavailable("dolar", "Não encontramos cotação do dólar para essa data.", fontes);
  }

  const usedIso = toISODate(used);
  const era = eraAt(usedIso);
  if (!era) return unavailable("dolar", "Moeda da época fora da faixa validada.", fontes);

  const notes: string[] = [];
  if (usedIso !== birthIso) {
    notes.push(`Não houve cotação em ${dataBR(birthIso)} (fim de semana ou feriado). Usamos a de ${dataBR(usedIso)}, último dia útil anterior.`);
  }
  if (era.currency.code !== "BRL") {
    notes.push(`Na época a moeda era o ${era.currency.name} (${era.currency.symbol}). O valor é mostrado nessa moeda, sem conversão.`);
  }

  return ok(
    "dolar",
    "official",
    {
      tipo: "diaria",
      dataDaCotacao: usedIso,
      mesDaMedia: null,
      valorNaMoedaDaEpoca: value,
      moeda: era.currency,
      cotacaoAtual,
      vezesEmReais: era.currency.code === "BRL" ? Math.round((lastValue / value) * 100) / 100 : null,
    },
    fontes,
    notes,
  );
}

/* ---------- Salário mínimo ---------- */

export interface SalarioData {
  mes: string; // YYYY-MM
  /** Valor nominal na moeda da época; null antes de 15/05/1970 (conversão não validada). */
  nominalNaMoedaDaEpoca: { valor: number; moeda: Currency } | null;
  /** Poder de compra: o salário mínimo da época, em R$ do mês de referência. */
  realEmReaisDeHoje: number | null;
  mesDeReferencia: string; // YYYY-MM do valor "de hoje"
  salarioMinimoAtual: { mes: string; valor: number };
  /** realEmReaisDeHoje ÷ salário atual. 0,68 = comprava 68% do que o salário de hoje compra. */
  proporcaoDoSalarioAtual: number | null;
}

export function salarioMinimo(birth: YMD, snap: SalarioSnapshot = SALARIO): Chapter<SalarioData> {
  const fontes = [SOURCES.ipeaSalario];
  const ym = ymKey(birth);

  if (ym < snap.primeiroMes) {
    return unavailable("salario_minimo", `A série de salário mínimo começa em ${mesCurto(snap.primeiroMes)}.`, fontes);
  }
  const nominalReais = snap.nominal[ym];
  if (nominalReais === undefined) {
    return unavailable("salario_minimo", `Sem dado de salário mínimo para ${mesCurto(ym)}.`, fontes, true);
  }

  const first = `${ym}-01`;
  const last = toISODate({ y: birth.y, m: birth.m, d: new Date(Date.UTC(birth.y, birth.m, 0)).getUTCDate() });
  const birthIso = toISODate(birth);
  const nominal = fromReais(nominalReais, birthIso);

  const real = snap.real[ym] ?? null;
  const atualNominal = snap.nominal[snap.ultimoMesNominal];
  if (atualNominal === undefined) return unavailable("salario_minimo", "Salário mínimo atual indisponível.", fontes, true);

  const notes: string[] = [];
  if (birthIso < FIRST_VALIDATED_DATE) {
    notes.push("Antes de maio de 1970 não mostramos o valor na moeda da época (a conversão entre moedas não foi validada). Mostramos só o poder de compra.");
  }
  if (eraAt(first)?.currency.code !== eraAt(last)?.currency.code || eraAt(first)?.divisor !== eraAt(last)?.divisor) {
    notes.push("Neste mês houve troca de moeda: o valor está na moeda vigente no dia do nascimento.");
  }
  if (birthIso < PLANO_REAL) {
    notes.push("Antes do Plano Real a inflação era altíssima e o valor perdia poder de compra dentro do próprio mês. O poder de compra mostrado é aproximado (média do mês).");
  }

  return ok(
    "salario_minimo",
    "official",
    {
      mes: ym,
      nominalNaMoedaDaEpoca: nominal ? { valor: nominal.value, moeda: nominal.currency } : null,
      realEmReaisDeHoje: real === null ? null : Math.round(real * 100) / 100,
      mesDeReferencia: snap.ultimoMesReal,
      salarioMinimoAtual: { mes: snap.ultimoMesNominal, valor: Math.round(atualNominal * 100) / 100 },
      proporcaoDoSalarioAtual: real === null ? null : Math.round((real / atualNominal) * 100) / 100,
    },
    fontes,
    notes,
  );
}

/* ---------- Poder de compra (IPCA) — capítulo selado ---------- */

export interface PoderDeCompraData {
  mesDoNascimento: string;
  mesDeReferencia: string;
  /** R$ 100 de quando você nasceu valem quanto hoje. */
  valemHoje: number;
  /** O que custa R$ 100 hoje custava quanto quando você nasceu. */
  custavaNaEpoca: number;
  /** Inflação acumulada (IPCA) desde o mês do nascimento, em %. */
  inflacaoAcumuladaPercentual: number;
}

export function poderDeCompra(birth: YMD, snap: IpcaSnapshot = IPCA): Chapter<PoderDeCompraData> {
  const fontes = [SOURCES.ipeaIpca];
  const birthIso = toISODate(birth);
  if (birthIso < PLANO_REAL) {
    return unavailable(
      "poder_de_compra",
      "Antes do Plano Real (jul/1994) a inflação passava de 20% ao mês e o preço mudava muito de um dia para o outro. Um cálculo por mês seria impreciso, então não o mostramos. O poder de compra do salário mínimo da sua época está no capítulo gratuito.",
      fontes,
    );
  }
  const ym = ymKey(birth);
  const then = snap.indice[ym];
  const now = snap.indice[snap.ultimoMes];
  if (then === undefined || now === undefined) {
    return unavailable("poder_de_compra", `Sem índice de preços para ${mesCurto(ym)}.`, fontes, true);
  }
  const ratio = now / then;
  return ok(
    "poder_de_compra",
    "calculated",
    {
      mesDoNascimento: ym,
      mesDeReferencia: snap.ultimoMes,
      valemHoje: Math.round(100 * ratio * 100) / 100,
      custavaNaEpoca: Math.round((100 / ratio) * 100) / 100,
      inflacaoAcumuladaPercentual: Math.round((ratio - 1) * 1000) / 10,
    },
    fontes,
    [
      `Calculado com o IPCA (IBGE), de ${mesCurto(ym)} até ${mesCurto(snap.ultimoMes)}. É uma média de preços da economia: o seu custo de vida pessoal pode ter variado diferente.`,
    ],
  );
}
