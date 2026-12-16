import famososSnapshot from "./data/famosos.json";
import { SOURCES, ok, unavailable, type Chapter } from "./chapter";
import type { YMD } from "./dates";
import { CATEGORIAS, type Categoria } from "./famosos-categorias";

/**
 * "Quem faz aniversário no seu dia": pessoas conhecidas que nasceram no MESMO DIA E MÊS (qualquer ano), de um snapshot do
 * Wikidata (scripts/refresh-famosos.ts). Sem rede em produção. A ordem usa o número de edições da Wikipédia em que a pessoa
 * tem verbete (alcance, não mérito).
 */

/** [QID, nome, descrição (pt), nº de verbetes, ano de nascimento, área] */
type Linha = [string, string, string | null, number, number, Categoria];
interface DiaSnap {
  mundo: Linha[];
  br: Linha[];
}
export interface FamososSnapshot {
  dias: Record<string, DiaSnap | undefined>;
}
const SNAPSHOT = famososSnapshot as unknown as FamososSnapshot;

export interface Famoso {
  id: string;
  nome: string;
  descricao: string | null;
  /** Em quantas edições da Wikipédia há verbete: indicador de alcance. */
  verbetes: number;
  /** Ano de nascimento. */
  ano: number;
  area: Categoria;
  areaTitulo: string;
  brasileiro: boolean;
  url: string;
}

const dois = (n: number) => String(n).padStart(2, "0");
const TITULO = new Map(CATEGORIAS.map((c) => [c.id, c.titulo]));

function paraFamoso(l: Linha, brasileiro: boolean): Famoso {
  return {
    id: l[0],
    nome: l[1],
    descricao: l[2],
    verbetes: l[3],
    ano: l[4],
    area: l[5],
    areaTitulo: TITULO.get(l[5]) ?? "Outros",
    brasileiro,
    url: `https://www.wikidata.org/wiki/${l[0]}`,
  };
}

/** Todos os famosos guardados para o dia e mês (brasileiros primeiro na lista de destaque, depois o mundo). */
export function famososDoDia(date: YMD, snap: FamososSnapshot = SNAPSHOT): Famoso[] {
  const dia = snap.dias[`${dois(date.m)}-${dois(date.d)}`];
  if (!dia) return [];
  return [...dia.br.map((l) => paraFamoso(l, true)), ...dia.mundo.map((l) => paraFamoso(l, false))].sort((a, b) => b.verbetes - a.verbetes);
}

/** Agrupa por área, na ordem de CATEGORIAS (e "Outros" por último). */
export function porArea(lista: Famoso[]): { area: Categoria; titulo: string; pessoas: Famoso[] }[] {
  return CATEGORIAS.map((c) => ({ area: c.id, titulo: c.titulo, pessoas: lista.filter((f) => f.area === c.id) })).filter((g) => g.pessoas.length > 0);
}

export interface FamososData {
  /** "MM-DD" */
  diaEMes: string;
  destaques: Famoso[];
  /** O que existe além dos destaques (fica no capítulo completo). */
  restantes: { total: number; porArea: { titulo: string; quantidade: number }[] };
}

const MAX_DESTAQUES = 5;

/** Escolhe poucos nomes variados para a amostra gratuita: cinema, música, um brasileiro, esporte e o mais conhecido restante. */
export function escolherDestaques(lista: Famoso[]): Famoso[] {
  const escolhidos: Famoso[] = [];
  const pega = (f: Famoso | undefined) => {
    if (f && !escolhidos.includes(f) && escolhidos.length < MAX_DESTAQUES) escolhidos.push(f);
  };
  const melhor = (pred: (f: Famoso) => boolean) => lista.find((f) => pred(f) && !escolhidos.includes(f));
  pega(melhor((f) => f.area === "cinema"));
  pega(melhor((f) => f.area === "musica"));
  pega(melhor((f) => f.brasileiro));
  pega(melhor((f) => f.area === "esporte"));
  for (const f of lista) pega(f);
  return escolhidos.sort((a, b) => b.verbetes - a.verbetes);
}

export function famosos(date: YMD, snap: FamososSnapshot = SNAPSHOT): Chapter<FamososData> {
  const lista = famososDoDia(date, snap);
  if (lista.length === 0) {
    return unavailable("famosos", "Ainda não temos pessoas conhecidas guardadas para este dia e mês.", [SOURCES.wikidata]);
  }
  const destaques = escolherDestaques(lista);
  const resto = lista.filter((f) => !destaques.includes(f));
  const grupos = porArea(resto).map((g) => ({ titulo: g.titulo, quantidade: g.pessoas.length }));
  return ok(
    "famosos",
    "crowdsourced",
    { diaEMes: `${dois(date.m)}-${dois(date.d)}`, destaques, restantes: { total: resto.length, porArea: grupos } },
    [SOURCES.wikidata],
    [
      "Lista colaborativa (Wikidata): pessoas que nasceram no mesmo dia e mês, em qualquer ano. A ordem é pelo número de edições da Wikipédia em que a pessoa tem verbete, o que mede alcance e não mérito. Pode haver omissões.",
    ],
  );
}
