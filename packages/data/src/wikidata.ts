import { SOURCES, ok, unavailable, type Chapter, type ChapterId } from "./chapter";
import { toISODate, type YMD } from "./dates";
import { describeFailure, fetchJson, type NetDeps } from "./net";

/**
 * Pessoas nascidas na MESMA data e eventos ocorridos na MESMA data, a partir do Wikidata (CC0).
 *
 * Ranqueamos por "número de idiomas da Wikipédia em que o item tem verbete" (sitelinks): é um indicador
 * simples e público de notoriedade — e só isso. Não afirmamos que são "as pessoas mais importantes".
 * Os links apontam para o próprio item no Wikidata (sempre existe); não dependemos de verbete na Wikipédia em português.
 */

const ENDPOINT = "https://query.wikidata.org/sparql";
const Q_HUMAN = "wd:Q5";
const Q_BRAZIL = "wd:Q155";
const Q_CURRENCY = "wd:Q8142";
/** Classes que não são "eventos" de verdade: décadas, anos, séculos, datas, listas, categorias, desambiguação, moedas, épocas. */
const NOT_EVENT_CLASSES = "wd:Q39911 wd:Q577 wd:Q578 wd:Q205892 wd:Q13406463 wd:Q4167836 wd:Q4167410 wd:Q3186692";
/** Rótulos que sobram mesmo assim (ex.: "mortes em 2000", "década de 2000", "J2000.0"). */
const NOISE_LABEL = /^(d[ée]cada|s[ée]culo|mil[êe]nio|segundo mil[ée]nio|mortes|nascimentos|mortos|nascidos|anos?)\b|^J\d{4}(\.\d)?$/i;

export interface Item {
  id: string; // QID, ex.: "Q123"
  nome: string;
  descricao: string | null;
  /** Em quantas edições da Wikipédia o item tem verbete. */
  idiomas: number;
  url: string;
}

export interface ListasPorLugar {
  data: string;
  noBrasil: Item[];
  noMundo: Item[];
}

interface Binding {
  [key: string]: { value: string } | undefined;
}
interface SparqlResponse {
  results?: { bindings?: Binding[] };
}

/* ---------- Consultas (a data vem só de números validados: nada do usuário é interpolado) ---------- */

function dateLiteral({ y, m, d }: YMD): string {
  const pad = (n: number, w: number) => String(Math.trunc(n)).padStart(w, "0");
  return `"${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}T00:00:00Z"^^xsd:dateTime`;
}

/**
 * O Wikidata guarda datas só de mês/ano como o dia 1 ("1990" vira 1990-01-01). Por isso, no dia 1 de qualquer mês
 * exigimos precisão de DIA (mais lento, ~3 s); nos demais dias a consulta simples já é exata e responde em <1 s.
 */
function matchDate(prop: "P569" | "P585" | "P580", date: YMD): string {
  const lit = dateLiteral(date);
  if (date.d !== 1) return `?item wdt:${prop} ${lit} .`;
  return `?item p:${prop} [ psv:${prop} [ wikibase:timeValue ${lit} ; wikibase:timePrecision 11 ] ] .`;
}

function personQuery(date: YMD, opts: { brazil: boolean; minSitelinks: number; limit: number }): string {
  return `SELECT ?item ?itemLabel ?itemDescription ?sl WHERE {
  ${matchDate("P569", date)}
  ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${opts.minSitelinks})
  ?item wdt:P31 ${Q_HUMAN} .
  ${opts.brazil ? `?item wdt:P27 ${Q_BRAZIL} .` : ""}
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
} ORDER BY DESC(?sl) LIMIT ${opts.limit}`;
}

function eventQuery(date: YMD, opts: { brazil: boolean; minSitelinks: number; limit: number }): string {
  // No Brasil, moeda nova (ex.: o Real) conta como evento; no mundo, não (senão viram "som usbeque" etc.).
  const badClasses = opts.brazil ? NOT_EVENT_CLASSES : `${NOT_EVENT_CLASSES} ${Q_CURRENCY}`;
  return `SELECT ?item ?itemLabel ?itemDescription (MAX(?s) AS ?sl) WHERE {
  { ${matchDate("P585", date)} } UNION { ${matchDate("P580", date)} }
  ${opts.brazil ? `?item wdt:P17 ${Q_BRAZIL} .` : ""}
  ?item wikibase:sitelinks ?s . FILTER(?s >= ${opts.minSitelinks})
  FILTER NOT EXISTS { ?item wdt:P31 ?bad . VALUES ?bad { ${badClasses} } }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
} GROUP BY ?item ?itemLabel ?itemDescription ORDER BY DESC(?sl) LIMIT ${opts.limit}`;
}

/* ---------- Execução e leitura ---------- */

function qidOf(uri: string): string {
  return uri.slice(uri.lastIndexOf("/") + 1);
}

export function parseItems(body: SparqlResponse): Item[] {
  const out: Item[] = [];
  const seen = new Set<string>();
  for (const b of body.results?.bindings ?? []) {
    const uri = b.item?.value;
    const label = b.itemLabel?.value?.trim();
    const sl = Number(b.sl?.value);
    if (!uri || !label || !Number.isFinite(sl)) continue;
    const id = qidOf(uri);
    // Sem rótulo em pt/en o serviço devolve o próprio QID: não mostramos isso ao usuário.
    if (/^Q\d+$/.test(label) || NOISE_LABEL.test(label) || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      nome: label,
      descricao: b.itemDescription?.value?.trim() || null,
      idiomas: sl,
      url: b.art?.value || `https://www.wikidata.org/wiki/${id}`,
    });
  }
  return out;
}

async function run(query: string, deps: NetDeps): Promise<Item[]> {
  const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  const body = await fetchJson<SparqlResponse>(url, { timeoutMs: 12_000, ...deps }, "application/sparql-results+json");
  return parseItems(body);
}

/** Roda a lista do Brasil e a do mundo juntas; devolve o que deu certo e se alguma falhou. */
async function twoLists(
  build: (brazil: boolean) => string,
  deps: NetDeps,
): Promise<{ noBrasil: Item[]; noMundo: Item[]; failures: unknown[] }> {
  const [br, world] = await Promise.allSettled([run(build(true), deps), run(build(false), deps)]);
  const failures: unknown[] = [];
  const noBrasil = br.status === "fulfilled" ? br.value : (failures.push(br.reason), []);
  let noMundo = world.status === "fulfilled" ? world.value : (failures.push(world.reason), []);
  const brIds = new Set(noBrasil.map((i) => i.id));
  noMundo = noMundo.filter((i) => !brIds.has(i.id));
  return { noBrasil, noMundo, failures };
}

function assemble(
  id: ChapterId,
  date: YMD,
  r: { noBrasil: Item[]; noMundo: Item[]; failures: unknown[] },
  emptyReason: string,
  notes: string[],
): Chapter<ListasPorLugar> {
  const fontes = [SOURCES.wikidata];
  if (r.noBrasil.length === 0 && r.noMundo.length === 0) {
    // Se alguma consulta falhou, talvez haja dados: tentar de novo faz sentido. Senão, simplesmente não há.
    if (r.failures.length > 0) return unavailable(id, describeFailure("O Wikidata", r.failures[0]), fontes, true);
    return unavailable(id, emptyReason, fontes);
  }
  const extra = r.failures.length > 0 ? ["Parte da lista não pôde ser carregada agora; ela pode estar incompleta."] : [];
  return ok(id, "crowdsourced", { data: toISODate(date), noBrasil: r.noBrasil, noMundo: r.noMundo }, fontes, [...notes, ...extra]);
}

/* ---------- Capítulos ---------- */

/** "Nascidos no mesmo dia": pessoas com verbete que fazem aniversário na mesma data completa (dia, mês e ano). */
export async function mesmoDia(date: YMD, deps: NetDeps = {}): Promise<Chapter<ListasPorLugar>> {
  const r = await twoLists(
    (brazil) => personQuery(date, brazil ? { brazil, minSitelinks: 3, limit: 4 } : { brazil, minSitelinks: 10, limit: 5 }),
    deps,
  );
  return assemble(
    "mesmo_dia",
    date,
    r,
    "Não encontramos ninguém com verbete de grande alcance nascido exatamente nesta data. Isso é comum: só uma parte das pessoas está no Wikidata.",
    [
      "Lista colaborativa (Wikidata). A ordem é pelo número de idiomas da Wikipédia em que a pessoa tem verbete, o que é um indicador de alcance e não de mérito. Pode haver omissões.",
    ],
  );
}

/** "O que aconteceu": eventos com data exata igual à do nascimento. */
export async function evento(date: YMD, deps: NetDeps = {}): Promise<Chapter<ListasPorLugar>> {
  const r = await twoLists(
    (brazil) => eventQuery(date, brazil ? { brazil, minSitelinks: 5, limit: 3 } : { brazil, minSitelinks: 10, limit: 4 }),
    deps,
  );
  return assemble(
    "evento",
    date,
    r,
    "Não encontramos um evento de grande repercussão registrado exatamente nesta data. Em muitos dias nada foi catalogado com data exata.",
    [
      "Lista colaborativa (Wikidata): eventos com data exata registrada, ordenados pelo número de idiomas da Wikipédia em que têm verbete. Pode haver omissões ou datas imprecisas, confira a fonte.",
    ],
  );
}

// Exportadas para teste.
export const _internal = { personQuery, eventQuery, dateLiteral };
