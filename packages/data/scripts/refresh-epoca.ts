/**
 * Atualiza src/data/epoca.json: quem era o presidente do Brasil (1889 em diante) e as Copas do Mundo (campeão e data da final).
 * Fonte: Wikidata (CC0). Poucas consultas; roda aqui UMA vez e vira snapshot (produção não faz pedido nenhum).
 *
 * Uso: NODE_USE_ENV_PROXY=1 npm run refresh:epoca -w @diazero/data
 */
import { sleep, writeSnapshot } from "./http";

const UA = process.env.WIKIMEDIA_UA ?? "data-refresh/0.1";

interface Bind {
  [k: string]: { value: string } | undefined;
}
async function sparql(query: string): Promise<Bind[]> {
  for (let tentativa = 1; tentativa <= 6; tentativa++) {
    const res = await fetch("https://query.wikidata.org/sparql", {
      method: "POST",
      headers: { accept: "application/sparql-results+json", "user-agent": UA, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ query, format: "json" }),
      signal: AbortSignal.timeout(70_000),
    });
    if (res.ok) return ((await res.json()) as { results: { bindings: Bind[] } }).results.bindings;
    if (res.status === 429 || res.status >= 500) {
      await sleep((Number(res.headers.get("retry-after")) || 8 * tentativa) * 1000);
      continue;
    }
    throw new Error(`HTTP ${res.status}`);
  }
  throw new Error("Desisti da consulta");
}

const dia = (v?: string) => (v ? v.slice(0, 10) : null);

/* ---------- Presidentes ---------- */
// Q5176750 = "Presidente do Brasil" (cargo). Cada mandato é uma declaração P39 com início (P580) e fim (P582).
const mandatos = await sparql(`SELECT ?p ?pLabel ?ini ?fim WHERE {
  ?p p:P39 ?st . ?st ps:P39 wd:Q5176750 . ?st pq:P580 ?ini . OPTIONAL { ?st pq:P582 ?fim }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
} ORDER BY ?ini`);

type Presidente = [nome: string, inicio: string, fim: string | null];
const brutos: Presidente[] = mandatos.map((b) => [b.pLabel!.value, dia(b.ini!.value)!, dia(b.fim?.value)]);

// Une mandatos seguidos da mesma pessoa (reeleição) e preenche a lacuna de 1992 (Itamar assumiu como interino em 02/10/1992,
// quando o Senado abriu o processo contra Collor; o Wikidata só registra o início em 29/12/1992).
const presidentes: Presidente[] = [];
for (const m of brutos) {
  const ult = presidentes[presidentes.length - 1];
  if (ult && ult[0] === m[0] && ult[2] !== null && m[1] <= nextDay(ult[2])) ult[2] = m[2];
  else presidentes.push([...m]);
}
function nextDay(d: string): string {
  const t = new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000);
  return t.toISOString().slice(0, 10);
}
const itamar = presidentes.find((p) => p[0] === "Itamar Franco");
const collor = presidentes.find((p) => p[0] === "Fernando Collor");
if (itamar && collor && collor[2] === "1992-10-02") itamar[1] = "1992-10-02";

/* ---------- Copas do Mundo ---------- */
const PAISES: Record<string, string> = {
  "Seleção Uruguaia de Futebol": "Uruguai",
  "Seleção Italiana de Futebol": "Itália",
  "Seleção Alemã de Futebol": "Alemanha",
  "Seleção Brasileira de Futebol": "Brasil",
  "Seleção Inglesa de Futebol": "Inglaterra",
  "Seleção Argentina de Futebol": "Argentina",
  "Seleção Francesa de Futebol": "França",
  "Seleção Espanhola de Futebol": "Espanha",
};
const copasRaw = await sparql(`SELECT ?c ?cLabel ?fim ?wLabel WHERE {
  ?c wdt:P3450 wd:Q19317 . ?c wdt:P582 ?fim . ?c wdt:P1346 ?w .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt". }
} ORDER BY ?fim`);
type Copa = [ano: number, final: string, campeao: string];
const copas: Copa[] = copasRaw.filter((b) => /^Copa do Mundo FIFA de \d{4}$/.test(b.cLabel?.value ?? "")).map((b) => {
  const ano = Number(/(\d{4})$/.exec(b.cLabel!.value)![1]);
  const campeao = PAISES[b.wLabel!.value];
  if (!campeao) throw new Error(`Seleção sem tradução: ${b.wLabel!.value}`);
  // O Wikidata traz 29/06/2002; a final (Brasil 2 x 0 Alemanha, Yokohama) foi em 30/06/2002.
  return [ano, ano === 2002 ? "2002-06-30" : dia(b.fim!.value)!, campeao];
});

/* ---------- Conferências (o script se recusa a gravar dados estranhos) ---------- */
const titulosBR = copas.filter((c) => c[2] === "Brasil").map((c) => c[0]);
if (JSON.stringify(titulosBR) !== JSON.stringify([1958, 1962, 1970, 1994, 2002])) throw new Error(`Títulos do Brasil inesperados: ${titulosBR}`);
if (presidentes.length < 35 || presidentes[0]![1] !== "1889-11-15") throw new Error("Lista de presidentes inesperada");
for (let i = 1; i < presidentes.length; i++) {
  const a = presidentes[i - 1]!;
  const b = presidentes[i]!;
  if (a[2] === null || b[1] > nextDay(nextDay(a[2]))) console.warn(`LACUNA entre ${a[0]} (${a[2]}) e ${b[0]} (${b[1]})`);
}

writeSnapshot("epoca.json", {
  fonte: "wikidata",
  geradoEm: new Date().toISOString().slice(0, 10),
  observacao: "presidentes: [nome, início, fim|null] (Wikidata, cargo Q5176750). copas: [ano, data da final, campeão] (Wikidata, P3450=Q19317; final de 2002 corrigida para 30/06).",
  presidentes,
  copas,
});
console.log(`${presidentes.length} presidentes, ${copas.length} copas`);
