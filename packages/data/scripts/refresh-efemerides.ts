/**
 * Atualiza src/data/efemerides.json — para cada um dos 366 dias do ano, as pessoas nascidas e os eventos mais
 * conhecidos (qualquer ano), a partir do feed "Neste dia" da Wikipédia em português, ranqueados pelo número de
 * idiomas em que cada item tem verbete (Wikidata).
 *
 * Por que snapshot e não consulta ao vivo: o conteúdo é o mesmo para todo mundo, muda pouco, e a API da Wikimedia
 * limita pedidos de clientes anônimos. 732 pedidos feitos UMA vez, devagar, aqui; zero em produção.
 *
 * RETOMÁVEL: grava o snapshot a cada dia concluído (src/data/efemerides.json, com "diasCobertos") e, ao rodar de novo,
 * parte do que já está lá: só busca os dias que faltam. Pode ser interrompido a qualquer momento.
 *
 * Uso:
 *   WIKIMEDIA_UA="NomeDoApp/1.0 (https://seu-site ou seu-email)" NODE_USE_ENV_PROXY=1 npm run refresh:efemerides -w @diazero/data
 * A Wikimedia pede que o User-Agent identifique o app e dê um contato; sem ele o limite de pedidos é BEM menor
 * (neste ambiente: ~1 dia a cada 1–3 min; com identificação costuma levar poucos minutos no total).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DATA_DIR, sleep, writeSnapshot } from "./http";

const UA = process.env.WIKIMEDIA_UA;
const QID = /^Q[1-9]\d{0,12}$/;

interface FeedPage {
  wikibase_item?: string;
  titles?: { normalized?: string };
  description?: string;
}
interface FeedEntry {
  text?: string;
  year?: number;
  pages?: FeedPage[];
}
interface Cand {
  id: string;
  /** Título da página linkada (usado no endereço). */
  titulo: string;
  descricao: string | null;
  ano: number;
  /** Frase do feed ("Croácia adota o euro…"). É o que descreve um EVENTO; a página linkada é só uma das entidades citadas. */
  texto: string;
}

async function get<T>(url: string, accept = "application/json"): Promise<T> {
  for (let tentativa = 1; tentativa <= 8; tentativa++) {
    const res = await fetch(url, { headers: { accept, "user-agent": UA ?? "data-refresh/0.1" }, signal: AbortSignal.timeout(60_000) });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 429 || res.status >= 500) {
      const espera = Number(res.headers.get("retry-after")) || 5 * tentativa;
      console.warn(`  HTTP ${res.status}, esperando ${espera}s (tentativa ${tentativa})`);
      await sleep((espera + 1) * 1000);
      continue;
    }
    throw new Error(`HTTP ${res.status} em ${url}`);
  }
  throw new Error(`Desisti de ${url}`);
}

function candidatos(entradas: FeedEntry[]): Map<string, Cand> {
  const out = new Map<string, Cand>();
  for (const e of entradas) {
    if (typeof e.year !== "number") continue;
    const p = e.pages?.find((x) => x.wikibase_item && QID.test(x.wikibase_item));
    const id = p?.wikibase_item;
    const titulo = p?.titles?.normalized?.trim();
    if (!p || !id || !titulo || out.has(id)) continue;
    out.set(id, { id, titulo, descricao: (p.description ?? "").trim() || null, ano: e.year, texto: (e.text ?? "").trim() });
  }
  return out;
}

interface Rank {
  idiomas: number;
  /** Pessoa com cidadania brasileira (P27). */
  pessoaBR: boolean;
  /** Evento ocorrido no Brasil (P17). */
  eventoBR: boolean;
}

/** UMA consulta por dia para ranquear nascidos e eventos juntos. */
async function ranquear(ids: string[]): Promise<Map<string, Rank>> {
  const query = `SELECT ?item ?sl (BOUND(?p) AS ?pessoaBR) (BOUND(?e) AS ?eventoBR) WHERE {
  VALUES ?item { ${ids.map((i) => `wd:${i}`).join(" ")} }
  ?item wikibase:sitelinks ?sl .
  OPTIONAL { ?item wdt:P27 wd:Q155 . BIND(true AS ?p) }
  OPTIONAL { ?item wdt:P17 wd:Q155 . BIND(true AS ?e) }
}`;
  const body = await get<{ results: { bindings: { item: { value: string }; sl: { value: string }; pessoaBR: { value: string }; eventoBR: { value: string } }[] } }>(
    `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`,
    "application/sparql-results+json",
  );
  const out = new Map<string, Rank>();
  for (const b of body.results.bindings) {
    out.set(b.item.value.slice(b.item.value.lastIndexOf("/") + 1), {
      idiomas: Number(b.sl.value),
      pessoaBR: b.pessoaBR.value === "true",
      eventoBR: b.eventoBR.value === "true",
    });
  }
  return out;
}

/** [QID, título da página, descrição, idiomas com verbete, ano, frase do evento (só em eventos)] */
type Linha = [string, string, string | null, number, number] | [string, string, string | null, number, number, string];
interface Par {
  br: Linha[];
  mundo: Linha[];
}

const LIMITES = {
  births: { br: 5, mundo: 8, minMundo: 10 },
  events: { br: 4, mundo: 8, minMundo: 10 },
} as const;

/** Evento "do Brasil": a frase fala do Brasil/brasileiros, ou a página linkada é do Brasil (país do evento ou cidadania). */
const MENCIONA_BRASIL = /\bbras(il|ileir[oa]s?)\b/i;

function montar(tipo: "births" | "events", cands: Map<string, Cand>, rank: Map<string, Rank>): Par {
  const todos = [...cands.values()]
    .map((c) => {
      const r = rank.get(c.id);
      const brasil = tipo === "births" ? r?.pessoaBR ?? false : (r?.eventoBR ?? false) || (r?.pessoaBR ?? false) || MENCIONA_BRASIL.test(c.texto);
      return { ...c, idiomas: r?.idiomas ?? 0, brasil };
    })
    .filter((c) => c.idiomas > 0)
    .sort((a, b) => b.idiomas - a.idiomas || b.ano - a.ano);
  const L = LIMITES[tipo];
  const linha = (c: (typeof todos)[number]): Linha =>
    tipo === "events" && c.texto ? [c.id, c.titulo, null, c.idiomas, c.ano, c.texto.slice(0, 280)] : [c.id, c.titulo, c.descricao, c.idiomas, c.ano];
  return {
    br: todos.filter((c) => c.brasil).slice(0, L.br).map(linha),
    mundo: todos.filter((c) => !c.brasil && c.idiomas >= L.minMundo).slice(0, L.mundo).map(linha),
  };
}

async function dia(mm: string, dd: string): Promise<{ births: Par; events: Par }> {
  // Um único pedido traz nascidos, eventos, mortes etc. do dia.
  const feed = await get<Record<string, FeedEntry[] | undefined>>(`https://pt.wikipedia.org/api/rest_v1/feed/onthisday/all/${mm}/${dd}`);
  const nascidos = candidatos(feed.births ?? []);
  const eventos = candidatos(feed.events ?? []);
  const ids = [...new Set([...nascidos.keys(), ...eventos.keys()])].slice(0, 300);
  if (ids.length === 0) return { births: { br: [], mundo: [] }, events: { br: [], mundo: [] } };
  await sleep(500);
  const rank = await ranquear(ids);
  return { births: montar("births", nascidos, rank), events: montar("events", eventos, rank) };
}

const ARQUIVO = resolve(DATA_DIR, "efemerides.json");
const dias: Record<string, { births: Par; events: Par }> = existsSync(ARQUIVO) ? (JSON.parse(readFileSync(ARQUIVO, "utf8")).dias ?? {}) : {};
if (Object.keys(dias).length > 0) console.log(`retomando: ${Object.keys(dias).length}/366 dias já prontos`);

function gravar() {
  const ordenado = Object.fromEntries(Object.entries(dias).sort(([a], [b]) => a.localeCompare(b)));
  writeSnapshot("efemerides.json", {
    fonte: "wikipedia",
    geradoEm: new Date().toISOString().slice(0, 10),
    diasCobertos: Object.keys(ordenado).length,
    observacao:
      "Por dia (MM-DD): nascidos e eventos de QUALQUER ano, mais conhecidos primeiro. Cada linha: [QID, título, descrição, nº de idiomas com verbete, ano]. Texto da Wikipédia em português (CC BY-SA 4.0); ranking do Wikidata (CC0). Dias ausentes ainda não foram baixados.",
    dias: ordenado,
  });
}

// 2024 é bissexto: gera os 366 dias (inclui 29/02).
for (let m = 1; m <= 12; m++) {
  const ultimo = new Date(Date.UTC(2024, m, 0)).getUTCDate();
  for (let d = 1; d <= ultimo; d++) {
    const mm = String(m).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    if (dias[`${mm}-${dd}`]) continue;
    const r = await dia(mm, dd);
    dias[`${mm}-${dd}`] = r;
    gravar();
    console.log(`${mm}-${dd}  nascidos: ${r.births.br.length} BR + ${r.births.mundo.length} mundo | eventos: ${r.events.br.length} BR + ${r.events.mundo.length} mundo   [${Object.keys(dias).length}/366]`);
    await sleep(4000);
  }
}
console.log("completo: 366/366");
