import efemeridesSnapshot from "./data/efemerides.json";
import type { YMD } from "./dates";
import type { Item } from "./wikidata";

/**
 * Plano B dos capítulos "mesmo dia" e "evento": quando não há ninguém/nada com a DATA COMPLETA igual à do nascimento
 * (comum para quem nasceu depois de ~2005), mostramos o que aconteceu no mesmo DIA E MÊS em outros anos.
 * Isso é rotulado como tal para o usuário; nunca se passa por "no mesmo dia e ano".
 *
 * Os dados vêm de um snapshot dos 366 dias (scripts/refresh-efemerides.ts): feed "Neste dia" da Wikipédia em
 * português (texto sob CC BY-SA 4.0: o crédito é obrigatório), ranqueado pelo número de idiomas em que cada item
 * tem verbete (Wikidata, CC0). Sem rede em produção: não falha, não tem limite de requisições.
 */

export type TipoDeEfemeride = "births" | "events";

/** [QID, título da página, descrição, nº de idiomas com verbete, ano, frase do evento (só em eventos)] */
type Linha = [string, string, string | null, number, number] | [string, string, string | null, number, number, string];
interface Par {
  br: Linha[];
  mundo: Linha[];
}
export interface EfemeridesSnapshot {
  dias: Record<string, { births: Par; events: Par } | undefined>;
}

const SNAPSHOT = efemeridesSnapshot as unknown as EfemeridesSnapshot;

export interface EfemeridesResultado {
  noBrasil: Item[];
  noMundo: Item[];
}

const dois = (n: number) => String(n).padStart(2, "0");

function paraItem(linha: Linha): Item {
  const [id, titulo, descricao, idiomas, ano] = linha;
  const frase = linha.length === 6 ? linha[5] : undefined;
  return {
    id,
    // Em eventos, o que descreve o acontecimento é a frase do feed; o título é só a página linkada (ex.: "Croácia").
    nome: frase || titulo,
    descricao,
    idiomas,
    ano,
    url: `https://pt.wikipedia.org/wiki/${encodeURIComponent(titulo.replaceAll(" ", "_"))}`,
  };
}

/** Efemérides do dia e mês (qualquer ano), mais "famosas" primeiro. Síncrono: só lê o snapshot. */
export function efemerides(
  tipo: TipoDeEfemeride,
  date: YMD,
  limites: { brasil: number; mundo: number },
  snap: EfemeridesSnapshot = SNAPSHOT,
): EfemeridesResultado {
  const par = snap.dias[`${dois(date.m)}-${dois(date.d)}`]?.[tipo];
  if (!par) return { noBrasil: [], noMundo: [] };
  return {
    noBrasil: par.br.slice(0, limites.brasil).map(paraItem),
    noMundo: par.mundo.slice(0, limites.mundo).map(paraItem),
  };
}
