import nomesSnapshot from "./data/nomes.json";
import { SOURCES, ok, unavailable, type Chapter } from "./chapter";
import type { YMD } from "./dates";

export interface NomesSnapshot {
  topPorDecada: number;
  /** "1990" → [[nome, frequência], …] em ordem de ranking. */
  decadas: Record<string, [string, number][]>;
}

const NOMES = nomesSnapshot as unknown as NomesSnapshot;

export const PRIMEIRA_DECADA = 1930;

/** Primeiro nome, minúsculo, sem acento e só com letras (é assim que o IBGE agrupa). */
export function primeiroNome(nomeCompleto: string): string {
  const first = nomeCompleto.trim().split(/\s+/)[0] ?? "";
  return first
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

export interface NomeData {
  nome: string; // como o IBGE agrupa (minúsculo, sem acento)
  decada: number;
  /** Posição entre os nomes da década (1 = mais comum); null se está fora do topo guardado. */
  posicaoNaDecada: number | null;
  /** Pessoas vivas no Censo 2022, nascidas na década, com esse primeiro nome. */
  pessoasNaDecada: number | null;
  /** true se não está entre os mais frequentes da década. */
  foraDoTop: boolean;
  topConsiderado: number;
  /** Posição em cada década (para a linha do tempo do nome). null = fora do topo. */
  evolucao: { decada: number; posicao: number | null }[];
}

export function nome(nomeCompleto: string, birth: YMD, snap: NomesSnapshot = NOMES): Chapter<NomeData> {
  const fontes = [SOURCES.ibgeNomes];
  const n = primeiroNome(nomeCompleto);
  if (n.length < 2) {
    return unavailable("nome", "Digite o primeiro nome (pelo menos 2 letras) para ver a história dele.", fontes);
  }
  const decada = Math.floor(birth.y / 10) * 10;
  if (decada < PRIMEIRA_DECADA) {
    return unavailable(
      "nome",
      "O Censo 2022 só tem nomes de pessoas nascidas a partir de 1930 (pessoas mais velhas são raras demais para a estatística).",
      fontes,
    );
  }

  const decadas = Object.keys(snap.decadas)
    .map(Number)
    .sort((a, b) => a - b);
  const lookup = (d: number): { pos: number; freq: number } | null => {
    const list = snap.decadas[String(d)];
    if (!list) return null;
    const idx = list.findIndex(([name]) => name === n);
    const row = idx >= 0 ? list[idx] : undefined;
    return row ? { pos: idx + 1, freq: row[1] } : null;
  };
  if (!snap.decadas[String(decada)]) {
    return unavailable("nome", `Não temos dados de nomes para a década de ${decada}.`, fontes);
  }

  const here = lookup(decada);
  const notes = [
    "Conta pessoas vivas no Censo 2022 nascidas na década com esse primeiro nome; quem já morreu não entra na estatística.",
  ];
  if (!here) {
    notes.push(`O nome não está entre os ${snap.topPorDecada.toLocaleString("pt-BR")} mais frequentes da década. Isso não quer dizer que ninguém tenha esse nome, só que ele é bem menos comum.`);
  }

  return ok(
    "nome",
    "official",
    {
      nome: n,
      decada,
      posicaoNaDecada: here?.pos ?? null,
      pessoasNaDecada: here?.freq ?? null,
      foraDoTop: !here,
      topConsiderado: snap.topPorDecada,
      evolucao: decadas.map((d) => ({ decada: d, posicao: lookup(d)?.pos ?? null })),
    },
    fontes,
    notes,
  );
}
