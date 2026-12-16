/**
 * Atualiza src/data/famosos.json — para cada um dos 366 dias do ano (MM-DD), as pessoas mais conhecidas que nasceram
 * nesse dia e mês (qualquer ano, de 1700 a 2012), agrupadas por área (cinema e TV, música, esporte…).
 *
 * Fonte: Wikidata (CC0), consulta por data exata (rápida: o índice de datas faz a maior parte do trabalho).
 * Notoriedade = número de idiomas da Wikipédia em que a pessoa tem verbete (sitelinks): mede alcance, não mérito.
 *
 * RETOMÁVEL: grava a cada dia concluído; ao rodar de novo, só busca os dias que faltam. Roda UMA vez, aqui, devagar;
 * em produção não há nenhum pedido à Wikimedia.
 *
 * Uso:  NODE_USE_ENV_PROXY=1 npm run refresh:famosos -w @diazero/data            (todos os dias que faltam)
 *       NODE_USE_ENV_PROXY=1 npm run refresh:famosos -w @diazero/data -- 03-15   (só um dia, imprime e não grava)
 * Opcional: WIKIMEDIA_UA="NomeDoApp/1.0 (contato)" — sem isso usa um User-Agent genérico.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { CATEGORIAS, RAIZES_POR_CATEGORIA, limparNome, refinarArea, type Categoria } from "../src/famosos-categorias";
import { DATA_DIR, sleep, writeSnapshot } from "./http";

const UA = process.env.WIKIMEDIA_UA ?? "data-refresh/0.1";
const ENDPOINT = "https://query.wikidata.org/sparql";
const ANO_MIN = 1700;
const ANO_MAX = 2012;

interface Bind {
  [k: string]: { value: string } | undefined;
}

async function sparql(query: string): Promise<Bind[]> {
  for (let tentativa = 1; tentativa <= 8; tentativa++) {
    let res: Response;
    try {
      res = await fetch(ENDPOINT, {
        method: "POST", // POST: a lista de datas estoura o limite de tamanho de uma URL (HTTP 431)
        headers: { accept: "application/sparql-results+json", "user-agent": UA, "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ query, format: "json" }),
        signal: AbortSignal.timeout(70_000),
      });
    } catch (e) {
      console.warn(`  falha de rede (${String(e)}), tentativa ${tentativa}`);
      await sleep(5000 * tentativa);
      continue;
    }
    if (res.ok) return ((await res.json()) as { results: { bindings: Bind[] } }).results.bindings;
    if (res.status === 429 || res.status >= 500) {
      const espera = Number(res.headers.get("retry-after")) || 8 * tentativa;
      console.warn(`  HTTP ${res.status}, esperando ${espera}s (tentativa ${tentativa})`);
      await sleep((espera + 1) * 1000);
      continue;
    }
    throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  throw new Error("Desisti da consulta");
}

const qid = (uri: string) => uri.slice(uri.lastIndexOf("/") + 1);

function datas(mm: string, dd: string): string {
  const vals: string[] = [];
  for (let y = ANO_MIN; y <= ANO_MAX; y++) vals.push(`"${String(y).padStart(4, "0")}-${mm}-${dd}T00:00:00Z"^^xsd:dateTime`);
  return vals.join(" ");
}

/** No dia 1, o Wikidata guarda "só o mês/ano" como dia 1: exigimos precisão de dia. */
function corresponde(dd: string): string {
  return dd === "01"
    ? "?item p:P569 [ psv:P569 [ wikibase:timeValue ?dob ; wikibase:timePrecision 11 ] ] ."
    : "?item wdt:P569 ?dob .";
}

interface Pessoa {
  id: string;
  idiomas: number;
  ano: number;
}

/** Só o ranking (rápido, ~3 s): quem nasceu nesse dia e mês, com mais verbetes. Nomes vêm depois, só dos escolhidos. */
async function pessoas(mm: string, dd: string, brasil: boolean): Promise<Pessoa[]> {
  const query = `SELECT ?item ?dob ?sl WHERE {
  VALUES ?dob { ${datas(mm, dd)} }
  ${corresponde(dd)}
  ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${brasil ? 7 : 20})
  ?item wdt:P31 wd:Q5 .
  ${brasil ? "?item wdt:P27 wd:Q155 ." : ""}
} ORDER BY DESC(?sl) LIMIT ${brasil ? 60 : 170}`;
  const out: Pessoa[] = [];
  for (const b of await sparql(query)) {
    if (!b.item || !b.dob || !b.sl) continue;
    out.push({ id: qid(b.item.value), idiomas: Number(b.sl.value), ano: Number(b.dob.value.slice(0, 4)) });
  }
  return out;
}

/* ---------- Área de cada pessoa: ocupação -> área (resolvida UMA vez por ocupação e guardada em cache) ---------- */

const CACHE = resolve(DATA_DIR, "../../scripts/.cache-ocupacoes.json");
/** ocupação (QID) -> áreas a que pertence (ela mesma ou uma classe mais geral). */
const ocupacaoArea: Record<string, Categoria[]> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};

async function resolverOcupacoes(novas: string[]) {
  const raizes = Object.entries(RAIZES_POR_CATEGORIA).flatMap(([cat, qs]) => qs.map((q) => [q, cat as Categoria] as const));
  const porRaiz = new Map(raizes);
  for (let i = 0; i < novas.length; i += 60) {
    const lote = novas.slice(i, i + 60);
    const query = `SELECT DISTINCT ?occ ?raiz WHERE {
  VALUES ?occ { ${lote.map((o) => `wd:${o}`).join(" ")} }
  VALUES ?raiz { ${raizes.map(([q]) => `wd:${q}`).join(" ")} }
  ?occ wdt:P279* ?raiz .
}`;
    for (const o of lote) ocupacaoArea[o] = [];
    for (const b of await sparql(query)) {
      if (!b.occ || !b.raiz) continue;
      const cat = porRaiz.get(qid(b.raiz.value));
      const o = qid(b.occ.value);
      if (cat && !ocupacaoArea[o]!.includes(cat)) ocupacaoArea[o]!.push(cat);
    }
    await sleep(1500);
  }
  writeFileSync(CACHE, JSON.stringify(ocupacaoArea) + "\n");
}

/** Áreas de cada pessoa. Uma pessoa pode ter várias; a principal é decidida em `principal`. */
async function areas(ids: string[]): Promise<Map<string, Map<Categoria, number>>> {
  const ocupacoesDe = new Map<string, string[]>();
  for (let i = 0; i < ids.length; i += 120) {
    const lote = ids.slice(i, i + 120);
    const rows = await sparql(`SELECT ?item ?occ WHERE { VALUES ?item { ${lote.map((x) => `wd:${x}`).join(" ")} } ?item wdt:P106 ?occ . }`);
    for (const b of rows) {
      if (!b.item || !b.occ) continue;
      const id = qid(b.item.value);
      (ocupacoesDe.get(id) ?? ocupacoesDe.set(id, []).get(id)!).push(qid(b.occ.value));
    }
    await sleep(1000);
  }
  const novas = [...new Set([...ocupacoesDe.values()].flat())].filter((o) => !(o in ocupacaoArea));
  if (novas.length > 0) await resolverOcupacoes(novas);
  const out = new Map<string, Map<Categoria, number>>();
  for (const [id, occs] of ocupacoesDe) {
    const cont = new Map<Categoria, number>();
    for (const o of occs) for (const c of ocupacaoArea[o] ?? []) cont.set(c, (cont.get(c) ?? 0) + 1);
    out.set(id, cont);
  }
  return out;
}

/** Nome (pt, senão en) e descrição (só em pt: misturar idiomas deixa a tela desleixada) SÓ dos escolhidos: sem o serviço de rótulos, que é lento. */
async function nomes(ids: string[]): Promise<Map<string, { nome: string; descricao: string | null }>> {
  const out = new Map<string, { nome: string; descricao: string | null }>();
  for (let i = 0; i < ids.length; i += 80) {
    const lote = ids.slice(i, i + 80);
    const rows = await sparql(`SELECT ?item ?nome ?desc WHERE {
  VALUES ?item { ${lote.map((x) => `wd:${x}`).join(" ")} }
  OPTIONAL { ?item rdfs:label ?pt FILTER(LANG(?pt) = "pt") }
  OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
  BIND(COALESCE(?pt, ?en) AS ?nome)
  OPTIONAL { ?item schema:description ?dpt FILTER(LANG(?dpt) = "pt") }
  BIND(?dpt AS ?desc)
}`);
    for (const b of rows) {
      const nome = b.nome?.value?.trim();
      if (!b.item || !nome) continue;
      out.set(qid(b.item.value), { nome, descricao: b.desc?.value?.trim() || null });
    }
    await sleep(800);
  }
  return out;
}

/** [QID, nome, descrição, idiomas, ano de nascimento, área] */
type Linha = [string, string, string | null, number, number, Categoria];
interface Dia {
  mundo: Linha[];
  br: Linha[];
}

/** Área "principal": a que tem mais ocupações da pessoa; no empate, a de maior prioridade. */
function principal(cont: Map<Categoria, number> | undefined): Categoria {
  let melhor: Categoria = "outros";
  let n = 0;
  for (const c of CATEGORIAS) {
    const k = cont?.get(c.id) ?? 0;
    if (k > n) (melhor = c.id), (n = k); // empate: fica a de maior prioridade (vem antes na lista)
  }
  return melhor;
}

const POR_AREA_MUNDO = 5;
const POR_AREA_MUNDO_RECENTES = 3;
const POR_AREA_BR = 4;
const RECENTE = 1945;

function escolher(lista: Pessoa[], cat: Map<string, Map<Categoria, number>>, porArea: number, recentes: number): Pessoa[] {
  const escolhidos = new Map<string, Pessoa>();
  const cont = new Map<Categoria, number>();
  const contRec = new Map<Categoria, number>();
  for (const p of lista) {
    const c = principal(cat.get(p.id));
    if ((cont.get(c) ?? 0) < porArea) {
      escolhidos.set(p.id, p);
      cont.set(c, (cont.get(c) ?? 0) + 1);
      if (p.ano >= RECENTE) contRec.set(c, (contRec.get(c) ?? 0) + 1);
    } else if (recentes > 0 && p.ano >= RECENTE && (contRec.get(c) ?? 0) < recentes) {
      escolhidos.set(p.id, p);
      contRec.set(c, (contRec.get(c) ?? 0) + 1);
    }
  }
  return [...escolhidos.values()];
}

async function dia(mm: string, dd: string): Promise<Dia> {
  const mundo = await pessoas(mm, dd, false);
  await sleep(1200);
  const br = await pessoas(mm, dd, true);
  const brIds = new Set(br.map((p) => p.id));
  const soMundo = mundo.filter((p) => !brIds.has(p.id));
  await sleep(1200);
  const cat = await areas([...soMundo, ...br].map((p) => p.id));
  const escMundo = escolher(soMundo, cat, POR_AREA_MUNDO, POR_AREA_MUNDO_RECENTES);
  const escBr = escolher(br, cat, POR_AREA_BR, 0);
  const rot = await nomes([...escMundo, ...escBr].map((p) => p.id));
  const linhas = (l: Pessoa[]): Linha[] =>
    l.flatMap((p) => {
      const r = rot.get(p.id);
      // Sem nome em pt/en o rótulo seria o próprio QID: não mostramos isso ao usuário.
      if (!r || /^Q\d+$/.test(r.nome)) return [];
      return [[p.id, limparNome(r.nome), r.descricao, p.idiomas, p.ano, refinarArea(r.descricao, principal(cat.get(p.id)))] as Linha];
    }).sort((a, b) => b[3] - a[3]);
  return { mundo: linhas(escMundo), br: linhas(escBr) };
}

const so = process.argv[2];
if (so && /^\d\d-\d\d$/.test(so)) {
  const [mm, dd] = so.split("-") as [string, string];
  const t = Date.now();
  const r = await dia(mm, dd);
  console.log(`${so}: ${r.mundo.length} do mundo + ${r.br.length} do Brasil em ${Date.now() - t} ms`);
  for (const [t2, l] of [["MUNDO", r.mundo], ["BRASIL", r.br]] as const) {
    console.log(`--- ${t2}`);
    for (const x of l) console.log(`${x[5].padEnd(10)} ${String(x[3]).padStart(3)} ${x[4]} ${x[1]} — ${x[2] ?? ""}  (${x[0]})`);
  }
  process.exit(0);
}

// Para dividir o trabalho em mais de um processo: FAMOSOS_DE=07-01 FAMOSOS_ATE=12-31 FAMOSOS_ARQUIVO=famosos-b.json (depois,
// `npm run merge:famosos -w @diazero/data -- famosos-b.json famosos-c.json` junta tudo em famosos.json).
// ATENÇÃO: nunca deixe dois processos gravando o MESMO arquivo; cada um mantém o conteúdo na memória e um sobrescreve o outro.
const NOME_ARQUIVO = process.env.FAMOSOS_ARQUIVO ?? "famosos.json";
const DE = process.env.FAMOSOS_DE ?? "01-01";
const ATE = process.env.FAMOSOS_ATE ?? "12-31";
const ARQUIVO = resolve(DATA_DIR, NOME_ARQUIVO);
const dias: Record<string, Dia> = existsSync(ARQUIVO) ? (JSON.parse(readFileSync(ARQUIVO, "utf8")).dias ?? {}) : {};
if (Object.keys(dias).length > 0) console.log(`retomando: ${Object.keys(dias).length}/366 dias já prontos`);

function gravar() {
  const ordenado = Object.fromEntries(Object.entries(dias).sort(([a], [b]) => a.localeCompare(b)));
  writeSnapshot(NOME_ARQUIVO, {
    fonte: "wikidata",
    geradoEm: new Date().toISOString().slice(0, 10),
    diasCobertos: Object.keys(ordenado).length,
    observacao:
      "Por dia (MM-DD): pessoas nascidas nesse dia e mês (1700-2012) com mais verbetes na Wikipédia, do mundo e do Brasil. Cada linha: [QID, nome, descrição, nº de idiomas com verbete, ano de nascimento, área]. Wikidata (CC0).",
    dias: ordenado,
  });
}

for (let m = 1; m <= 12; m++) {
  const ultimo = new Date(Date.UTC(2024, m, 0)).getUTCDate(); // 2024 é bissexto: inclui 29/02
  for (let d = 1; d <= ultimo; d++) {
    const mm = String(m).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    if (dias[`${mm}-${dd}`] || `${mm}-${dd}` < DE || `${mm}-${dd}` > ATE) continue;
    const r = await dia(mm, dd);
    dias[`${mm}-${dd}`] = r;
    gravar();
    console.log(`${mm}-${dd}  mundo ${r.mundo.length} | Brasil ${r.br.length}   [${Object.keys(dias).length}/366]`);
    await sleep(2000);
  }
}
console.log("completo: 366/366");
