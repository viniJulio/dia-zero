/**
 * Contrato de todo capítulo do "dia do nascimento".
 *
 * Regras do projeto (docs/fontes-de-dados.md):
 *  1. Todo dado mostra a FONTE e a QUALIDADE (oficial, calculado, estimado, colaborativo).
 *  2. Nunca inventar número para preencher lacuna: sem dado => status "unavailable" com o motivo.
 */

/** Natureza do dado, exibida ao usuário. */
export type Quality =
  | "official" // série oficial publicada por órgão público
  | "calculated" // calculado por nós a partir de fórmulas (astronomia, aritmética de datas)
  | "estimated" // estimativa de modelo (ex.: reanálise de clima)
  | "crowdsourced" // registro colaborativo (Wikipédia/Wikidata)
  | "symbolic"; // a posição/data é calculada, mas o SIGNIFICADO é tradição e entretenimento (astrologia, numerologia, zodíaco chinês)

export interface Source {
  name: string;
  url: string;
  /** Licença do dado, como a fonte a declara (ou "a confirmar"). */
  license: string;
  /** Texto de crédito a exibir junto do dado. */
  attribution: string;
}

export const CHAPTER_IDS = [
  "lua",
  "signo",
  "chines",
  "numero",
  "famosos",
  "epoca",
  "dolar",
  "salario_minimo",
  "vida_em_numeros",
  "clima",
  "nome",
  "poder_de_compra",
  "evento",
  "mesmo_dia",
  "ceu",
] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

/** Capítulos de acesso livre vs. "selados" (pagos). Alinhado a apps/web/src/content.ts. */
export const CHAPTER_TIER: Record<ChapterId, "free" | "full"> = {
  lua: "free",
  signo: "free",
  chines: "free",
  numero: "free",
  famosos: "free",
  epoca: "free",
  clima: "free",
  dolar: "free",
  salario_minimo: "free",
  vida_em_numeros: "free",
  nome: "full",
  poder_de_compra: "full",
  evento: "full",
  mesmo_dia: "full",
  ceu: "full",
};

export interface ChapterOk<T = unknown> {
  id: ChapterId;
  tier: "free" | "full";
  status: "ok";
  quality: Quality;
  data: T;
  sources: Source[];
  /** Observações para o usuário (ex.: "cotação de 14/01, último dia útil"). */
  notes: string[];
}

export interface ChapterUnavailable {
  id: ChapterId;
  tier: "free" | "full";
  status: "unavailable";
  /** Motivo em português, pronto para exibir. */
  reason: string;
  /** Verdadeiro se tentar de novo mais tarde pode funcionar (falha de rede/fonte). */
  retryable: boolean;
  sources: Source[];
}

/** Capítulo selado: só o AVISO de que existe (o conteúdo só sai após a compra — Etapa 3). */
export interface ChapterLocked {
  id: ChapterId;
  tier: "full";
  status: "locked";
  /**
   * Preenchido quando já sabemos, só pela data de nascimento, que este capítulo NÃO existe para a pessoa
   * (ex.: "R$ 100 de hoje" antes de jul/1994). Evita vender algo que não vai aparecer. Não vaza conteúdo.
   */
  semDadosParaEstaData?: string;
}

export type Chapter<T = unknown> = ChapterOk<T> | ChapterUnavailable | ChapterLocked;

export function ok<T>(
  id: ChapterId,
  quality: Quality,
  data: T,
  sources: Source[],
  notes: string[] = [],
): ChapterOk<T> {
  return { id, tier: CHAPTER_TIER[id], status: "ok", quality, data, sources, notes };
}

export function unavailable(
  id: ChapterId,
  reason: string,
  sources: Source[] = [],
  retryable = false,
): ChapterUnavailable {
  return { id, tier: CHAPTER_TIER[id], status: "unavailable", reason, retryable, sources };
}

/* ---------- Fontes (centralizadas para manter licença e crédito em um lugar) ---------- */

export const SOURCES = {
  astronomyEngine: {
    name: "Astronomy Engine",
    url: "https://github.com/cosinekitty/astronomy",
    license: "MIT (biblioteca de cálculo; sem dados de terceiros)",
    attribution: "Posições astronômicas calculadas com Astronomy Engine.",
  },
  bcbDolar: {
    name: "Banco Central do Brasil — SGS, série 1 (dólar, venda)",
    url: "https://dadosabertos.bcb.gov.br/dataset/1-taxa-de-cambio---livre---dolar-americano-venda---diario",
    license: "ODbL 1.0 (atribuição)",
    attribution: "Fonte: Banco Central do Brasil (dados abertos).",
  },
  ipeaCambio: {
    name: "Ipeadata — Taxa de câmbio R$/US$, média mensal (Banco Central, Boletim)",
    url: "https://www.ipeadata.gov.br",
    license: "A confirmar (indício de CC BY 2.5 BR); série do Banco Central do Brasil",
    attribution: "Fonte: Ipeadata (Ipea); dados originais do Banco Central do Brasil.",
  },
  ipeaSalario: {
    name: "Ipeadata — Salário mínimo vigente e real",
    url: "https://www.ipeadata.gov.br",
    license: "A confirmar (indício de CC BY 2.5 BR); série do Ministério da Economia",
    attribution: "Fonte: Ipeadata (Ipea); dados originais do Ministério da Economia.",
  },
  ipeaIpca: {
    name: "Ipeadata — IPCA (índice geral)",
    url: "https://www.ipeadata.gov.br",
    license: "A confirmar (indício de CC BY 2.5 BR); índice do IBGE",
    attribution: "Fonte: Ipeadata (Ipea); índice IPCA do IBGE.",
  },
  ibgeNomes: {
    name: "IBGE — Nomes no Brasil (Censo 2022)",
    url: "https://censo2022.ibge.gov.br/nomes/",
    license: "A confirmar (portal do IBGE: CC BY-ND 3.0 BR)",
    attribution: "Fonte: IBGE, Censo Demográfico 2022 — Nomes no Brasil.",
  },
  ibgeMalhas: {
    name: "IBGE — Malhas e Localidades",
    url: "https://servicodados.ibge.gov.br/api/docs/malhas",
    license: "A confirmar (portal do IBGE: CC BY-ND 3.0 BR)",
    attribution: "Fonte: IBGE (malhas municipais); centro do município calculado por nós.",
  },
  nasaPower: {
    name: "NASA POWER (reanálise MERRA-2)",
    url: "https://power.larc.nasa.gov",
    license: "A confirmar para uso comercial (registro AWS indica CC BY 4.0)",
    attribution: "Fonte: NASA Langley Research Center POWER Project (dados MERRA-2).",
  },
  tradicao: {
    name: "Tradição astrológica ocidental (texto editorial próprio)",
    url: "https://github.com/cosinekitty/astronomy",
    license: "Texto escrito por nós; posições astronômicas pelo Astronomy Engine (MIT)",
    attribution: "Posições calculadas com Astronomy Engine; interpretações são tradição e entretenimento, sem comprovação científica.",
  },
  zodiacoChines: {
    name: "Calendário lunissolar chinês (datas do Ano-Novo calculadas a partir das luas novas)",
    url: "https://pt.wikipedia.org/wiki/Calend%C3%A1rio_chin%C3%AAs",
    license: "Datas: cálculo astronômico; textos: escritos por nós",
    attribution: "Datas do Ano-Novo Chinês conferidas por cálculo astronômico; interpretações são tradição e entretenimento.",
  },
  numerologia: {
    name: "Numerologia pitagórica (redução de dígitos; texto editorial próprio)",
    url: "https://pt.wikipedia.org/wiki/Numerologia",
    license: "Conta aritmética; textos escritos por nós",
    attribution: "Número calculado por redução de dígitos; interpretações são tradição e entretenimento, sem comprovação científica.",
  },
  pew: {
    name: "Pew Research Center — definição de gerações",
    url: "https://www.pewresearch.org/short-reads/2019/01/17/where-millennials-end-and-generation-z-begins/",
    license: "Faixas de anos de uma convenção publicada (fato, sem texto copiado)",
    attribution: "Faixas de anos das gerações: convenção do Pew Research Center.",
  },
  wikipedia: {
    name: "Wikipédia (lista de nascimentos do dia)",
    url: "https://pt.wikipedia.org",
    license: "CC BY-SA 4.0 (atribuição)",
    attribution: "Fonte: Wikipédia, a enciclopédia livre (CC BY-SA 4.0).",
  },
  wikidata: {
    name: "Wikidata",
    url: "https://www.wikidata.org",
    license: "CC0 1.0",
    attribution: "Fonte: Wikidata (CC0).",
  },
} as const satisfies Record<string, Source>;
