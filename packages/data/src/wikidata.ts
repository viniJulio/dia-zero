import { SOURCES, ok, unavailable, type Chapter, type ChapterId } from "./chapter";
import { toISODate, type YMD } from "./dates";
import { efemerides, type EfemeridesSnapshot } from "./efemerides";
import { famososDoDia, type Famoso, type FamososSnapshot } from "./famosos";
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
const NOT_EVENT_CLASSES = [
  "wd:Q39911", // década
  "wd:Q577", // ano
  "wd:Q578", // século
  "wd:Q205892", // data do calendário
  "wd:Q13406463", // lista da Wikimedia
  "wd:Q4167836", // categoria da Wikimedia
  "wd:Q4167410", // página de desambiguação
  "wd:Q3186692", // época astronômica
  "wd:Q5398426", // série de televisão (a "estreia" não é um acontecimento)
  "wd:Q15416", // programa de televisão
  "wd:Q11424", // filme
  "wd:Q482994", // álbum
  "wd:Q134556", // single
  "wd:Q7889", // jogo eletrônico
].join(" ");
/** Rótulos que sobram mesmo assim (ex.: "mortes em 2000", "década de 2000", "J2000.0"). */
const NOISE_LABEL =
  /^(d[ée]cada|s[ée]culo|mil[êe]nio|segundo mil[ée]nio|mortes|nascimentos|mortos|nascidos|anos?)\b|^J\d{4}(\.\d)?$|^\d{1,2}(º)? de [a-zçãé]+ de \d{3,4}$|^\d{3,4}$/i;

export interface Item {
  id: string; // QID, ex.: "Q123"
  nome: string;
  descricao: string | null;
  /** Em quantas edições da Wikipédia o item tem verbete. */
  idiomas: number;
  url: string;
  /** Só no plano B ("mesmo dia e mês"): o ano em que aconteceu/nasceu. */
  ano?: number;
}

export interface ListasPorLugar {
  data: string;
  /**
   * "mesma_data": mesmo dia, mês E ano do nascimento.
   * "mesmo_dia_do_ano": mesmo dia e mês, mas em OUTROS anos (plano B quando não há nada na data exata).
   */
  modo: "mesma_data" | "mesmo_dia_do_ano";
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
  modo: ListasPorLugar["modo"] = "mesma_data",
): Chapter<ListasPorLugar> {
  const fontes = [SOURCES.wikidata];
  if (r.noBrasil.length === 0 && r.noMundo.length === 0) {
    // Se alguma consulta falhou, talvez haja dados: tentar de novo faz sentido. Senão, simplesmente não há.
    if (r.failures.length > 0) return unavailable(id, describeFailure("O Wikidata", r.failures[0]), fontes, true);
    return unavailable(id, emptyReason, fontes);
  }
  const extra = r.failures.length > 0 ? ["Parte da lista não pôde ser carregada agora; ela pode estar incompleta."] : [];
  return ok(id, "crowdsourced", { data: toISODate(date), modo, noBrasil: r.noBrasil, noMundo: r.noMundo }, fontes, [...notes, ...extra]);
}

/**
 * Plano B: nada com a data completa => efemérides do mesmo dia e mês em outros anos (snapshot local), claramente
 * rotuladas. Não usa rede: só há dois resultados possíveis, "ok" ou "não há nada neste dia".
 */
function planoB(
  id: ChapterId,
  tipo: "births" | "events",
  date: YMD,
  limites: { brasil: number; mundo: number },
  vazio: string,
  nota: string,
  snap?: EfemeridesSnapshot,
): Chapter<ListasPorLugar> {
  const fontes = [SOURCES.wikipedia, SOURCES.wikidata];
  const r = efemerides(tipo, date, limites, snap);
  if (r.noBrasil.length === 0 && r.noMundo.length === 0) return unavailable(id, vazio, fontes);
  return ok(id, "crowdsourced", { data: toISODate(date), modo: "mesmo_dia_do_ano", noBrasil: r.noBrasil, noMundo: r.noMundo }, fontes, [nota]);
}

/* ---------- Capítulos ---------- */

function famosoParaItem(f: Famoso): Item {
  return { id: f.id, nome: f.nome, descricao: f.descricao, idiomas: f.verbetes, url: f.url, ano: f.ano };
}

/**
 * Plano B de "nascidos no mesmo dia": quem faz aniversário no mesmo dia e mês, em outros anos, a partir do snapshot de
 * famosos (Wikidata, CC0; 366 dias). Sem rede.
 */
function planoBNascidos(date: YMD, snap?: FamososSnapshot): Chapter<ListasPorLugar> {
  const lista = famososDoDia(date, snap);
  const noBrasil = lista.filter((f) => f.brasileiro).slice(0, 3).map(famosoParaItem);
  const noMundo = lista.filter((f) => !f.brasileiro).slice(0, 5).map(famosoParaItem);
  if (noBrasil.length === 0 && noMundo.length === 0) {
    return unavailable("mesmo_dia", "Não encontramos pessoas com verbete que façam aniversário neste dia.", [SOURCES.wikidata]);
  }
  return ok(
    "mesmo_dia",
    "crowdsourced",
    { data: toISODate(date), modo: "mesmo_dia_do_ano", noBrasil, noMundo },
    [SOURCES.wikidata],
    [
      "Ninguém com verbete nasceu exatamente nesta data (só dia e mês iguais, em outros anos). Lista colaborativa do Wikidata; a ordem é pelo número de edições da Wikipédia em que a pessoa tem verbete, o que mede alcance e não mérito.",
    ],
  );
}

/**
 * "Nascidos no mesmo dia": pessoas com verbete que nasceram na mesma data completa (dia, mês e ano).
 * Se não houver ninguém (comum para nascidos depois de ~2005), mostra quem faz aniversário no mesmo dia e mês.
 */
export async function mesmoDia(date: YMD, deps: NetDeps = {}, snapFamosos?: FamososSnapshot): Promise<Chapter<ListasPorLugar>> {
  const r = await twoLists(
    (brazil) => personQuery(date, brazil ? { brazil, minSitelinks: 3, limit: 4 } : { brazil, minSitelinks: 10, limit: 5 }),
    deps,
  );
  const nenhum = r.noBrasil.length === 0 && r.noMundo.length === 0;
  if (nenhum && r.failures.length === 0) return planoBNascidos(date, snapFamosos);
  return assemble(
    "mesmo_dia",
    date,
    r,
    "Não encontramos ninguém com verbete de grande alcance nascido exatamente nesta data.",
    [
      "Lista colaborativa (Wikidata). A ordem é pelo número de idiomas da Wikipédia em que a pessoa tem verbete, o que é um indicador de alcance e não de mérito. Pode haver omissões.",
    ],
  );
}

/** "O que aconteceu": eventos com data exata igual à do nascimento; senão, do mesmo dia e mês em outros anos. */
export async function evento(date: YMD, deps: NetDeps = {}, snapEfemerides?: EfemeridesSnapshot): Promise<Chapter<ListasPorLugar>> {
  const r = await twoLists(
    (brazil) => eventQuery(date, brazil ? { brazil, minSitelinks: 5, limit: 3 } : { brazil, minSitelinks: 10, limit: 4 }),
    deps,
  );
  const nenhum = r.noBrasil.length === 0 && r.noMundo.length === 0;
  if (nenhum && r.failures.length === 0) {
    return planoB(
      "evento",
      "events",
      date,
      { brasil: 2, mundo: 4 },
      "Não encontramos um evento de grande repercussão registrado nesta data.",
      "Nada de grande repercussão ficou registrado com a data exata. Mostramos o que aconteceu no mesmo dia e mês, em outros anos (efemérides da Wikipédia).",
      snapEfemerides,
    );
  }
  return assemble(
    "evento",
    date,
    r,
    "Não encontramos um evento de grande repercussão registrado exatamente nesta data.",
    [
      "Lista colaborativa (Wikidata): eventos com data exata registrada, ordenados pelo número de idiomas da Wikipédia em que têm verbete. Pode haver omissões ou datas imprecisas, confira a fonte.",
    ],
  );
}

// Exportadas para teste.
export const _internal = { personQuery, eventQuery, dateLiteral };
