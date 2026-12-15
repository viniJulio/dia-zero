/**
 * Relatório de COBERTURA: de cada 100 pessoas, para quantas cada capítulo tem conteúdo de verdade?
 *
 *  1. Parte offline: percorre as datas de 1900 até hoje (uma a cada 7 dias) nos capítulos que usam só dados locais.
 *  2. Parte ao vivo: sorteia (com semente fixa, repetível) datas e cidades em cada década e consulta de verdade
 *     NASA POWER e Wikidata, para medir clima, "nascidos no mesmo dia" e "evento".
 *
 * Grava docs/cobertura.md. Uso: NODE_USE_ENV_PROXY=1 npm run coverage -w @diazero/data
 *   --sem-rede   só a parte offline
 *   --amostra=N  datas por década na parte ao vivo (padrão 8)
 */
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import efemeridesSnap from "../src/data/efemerides.json";
import { buildDay, municipioPorId, type ChapterId } from "../src/index";
import { daysBetween, addDays, parseISODate, toISODate, type YMD } from "../src/dates";
import { dolar, poderDeCompra, salarioMinimo } from "../src/econ";
import { lua } from "../src/astro";
import { nome } from "../src/names";
import { pool, sleep } from "./http";

const args = process.argv.slice(2);
const semRede = args.includes("--sem-rede");
const amostra = Number(args.find((a) => a.startsWith("--amostra="))?.split("=")[1] ?? 8);

const hoje = new Date().toISOString().slice(0, 10);
const today = parseISODate(hoje) as YMD;
const DECADAS = [1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

const pct = (n: number, d: number) => (d === 0 ? "—" : `${Math.round((n / d) * 100)}%`);

/* ---------- 1. Offline ---------- */

type Contagem = { total: number; ok: number };
const offline: Record<string, Record<number, Contagem>> = {};
const bump = (cap: string, decada: number, ok: boolean) => {
  const c = ((offline[cap] ??= {})[decada] ??= { total: 0, ok: 0 });
  c.total++;
  if (ok) c.ok++;
};

for (let d = parseISODate("1900-01-01") as YMD; daysBetween(d, today) >= 0; d = addDays(d, 7)) {
  const decada = Math.floor(d.y / 10) * 10;
  bump("lua", decada, lua({ date: d, tz: "America/Sao_Paulo" }).status === "ok");
  bump("dolar", decada, dolar(d).status === "ok");
  bump("salario_minimo", decada, salarioMinimo(d).status === "ok");
  bump("poder_de_compra", decada, poderDeCompra(d).status === "ok");
  bump("nome", decada, nome("Maria", d).status === "ok");
}

/* ---------- 2. Ao vivo ---------- */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const CIDADES = [3550308, 3304557, 3106200, 2927408, 2304400, 2611606, 4106902, 4314902, 1302603, 1501402, 5208707, 5300108, 3509502, 3170206, 4113700, 2604106, 2910800, 3552205, 5103403, 1200401];
const NOMES = ["Maria", "José", "João", "Ana", "Lucas", "Jéssica", "Pedro", "Carlos", "Fernanda", "Rafael"];

interface Resultado {
  decada: number;
  data: string;
  status: Partial<Record<ChapterId, "ok" | "unavailable" | "locked">>;
  /** "ok" mas sem conteúdo útil (listas vazias não ocorrem: viram unavailable). */
  ms: number;
  retryable: Partial<Record<ChapterId, boolean>>;
}

const ao_vivo: Resultado[] = [];
if (!semRede) {
  const rnd = mulberry32(2026);
  const casos: { decada: number; data: string; cidade: number; nome: string }[] = [];
  for (const decada of DECADAS) {
    for (let i = 0; i < amostra; i++) {
      const inicio = parseISODate(`${decada}-01-01`) as YMD;
      let fim = parseISODate(`${decada + 9}-12-31`) as YMD;
      if (daysBetween(fim, today) < 0) fim = addDays(today, -10);
      const dia = addDays(inicio, Math.floor(rnd() * (daysBetween(inicio, fim) + 1)));
      casos.push({
        decada,
        data: toISODate(dia),
        cidade: CIDADES[Math.floor(rnd() * CIDADES.length)] as number,
        nome: NOMES[Math.floor(rnd() * NOMES.length)] as string,
      });
    }
  }
  console.log(`Consultando ao vivo: ${casos.length} datas…`);
  await pool(casos, 2, async (c, idx) => {
    const t0 = Date.now();
    const r = await buildDay({ nome: c.nome, nascimento: c.data, municipioId: c.cidade, hoje, incluirCompletos: true });
    await sleep(250); // educação com as fontes públicas
    if ("erro" in r) throw new Error(`${c.data}: ${r.erro}`);
    const status: Resultado["status"] = {};
    const retryable: Resultado["retryable"] = {};
    for (const [id, cap] of Object.entries(r.capitulos)) {
      status[id as ChapterId] = cap.status;
      if (cap.status === "unavailable") retryable[id as ChapterId] = cap.retryable;
    }
    ao_vivo.push({ decada: c.decada, data: c.data, status, ms: Date.now() - t0, retryable });
    if ((idx + 1) % 10 === 0) console.log(`  ${idx + 1}/${casos.length}`);
  });
}

/* ---------- Relatório ---------- */

const L: string[] = [];
L.push("# Cobertura dos dados por década");
L.push("");
L.push(`> Gerado automaticamente por \`npm run coverage -w @diazero/data\` em **${hoje}**. Não edite à mão: rode de novo.`);
L.push("");
L.push("Pergunta que este relatório responde: **de cada 100 pessoas nascidas em cada década, para quantas o capítulo mostra algo de verdade** (e não \"indisponível\")?");
L.push("");
L.push("## 1. Capítulos calculados com dados locais (todas as datas de 1900 até hoje, uma a cada 7 dias)");
L.push("");
const colunasOff = ["lua", "dolar", "salario_minimo", "poder_de_compra", "nome"];
L.push(`| Década | ${colunasOff.join(" | ")} |`);
L.push(`|---|${colunasOff.map(() => "---").join("|")}|`);
for (const dec of DECADAS) {
  L.push(`| ${dec}s | ${colunasOff.map((c) => { const x = offline[c]?.[dec]; return x ? pct(x.ok, x.total) : "—"; }).join(" | ")} |`);
}
L.push("");
L.push("Leitura: `lua` e `vida_em_numeros` e `ceu` são cálculo astronômico (cobertura 100% em qualquer data). `nome` usa o nome \"Maria\" só para medir a cobertura de datas (o IBGE só tem nascidos a partir de 1930); a chance de o nome *estar no top 1.000* depende do nome.");
L.push("");

if (!semRede) {
  const colunasLive: ChapterId[] = ["clima", "mesmo_dia", "evento"];
  L.push(`## 2. Capítulos que dependem de fontes ao vivo (amostra sorteada: ${amostra} datas por década, ${ao_vivo.length} no total)`);
  L.push("");
  L.push("Datas e cidades sorteadas com semente fixa (repetível). `ok` = mostrou conteúdo. Indisponível por falha temporária da fonte é contado à parte.");
  L.push("");
  L.push(`| Década | amostra | ${colunasLive.join(" | ")} | falhas temporárias |`);
  L.push(`|---|---|${colunasLive.map(() => "---").join("|")}|---|`);
  for (const dec of DECADAS) {
    const rs = ao_vivo.filter((r) => r.decada === dec);
    const falhas = rs.reduce((n, r) => n + colunasLive.filter((c) => r.retryable[c]).length, 0);
    L.push(
      `| ${dec}s | ${rs.length} | ${colunasLive.map((c) => pct(rs.filter((r) => r.status[c] === "ok").length, rs.length)).join(" | ")} | ${falhas} |`,
    );
  }
  const tot = ao_vivo.length;
  L.push(`| **todas** | ${tot} | ${colunasLive.map((c) => pct(ao_vivo.filter((r) => r.status[c] === "ok").length, tot)).join(" | ")} | ${ao_vivo.reduce((n, r) => n + colunasLive.filter((c) => r.retryable[c]).length, 0)} |`);
  L.push("");
  const tempos = ao_vivo.map((r) => r.ms).sort((a, b) => a - b);
  const q = (p: number) => tempos[Math.min(tempos.length - 1, Math.floor(p * tempos.length))] ?? 0;
  L.push(`Tempo para montar o dia completo (todas as fontes, em paralelo): mediana ${q(0.5)} ms, 90% abaixo de ${q(0.9)} ms, máximo ${tempos[tempos.length - 1] ?? 0} ms.`);
  L.push("");
}

const diasEfemerides = Object.keys((efemeridesSnap as unknown as { dias: Record<string, unknown> }).dias).length;
L.push("## 3. Plano B de \"mesmo dia\" e \"evento\" (efemérides: mesmo dia e mês, em outros anos)");
L.push("");
L.push(
  `O snapshot de efemérides cobre **${diasEfemerides} de 366 dias do ano**. Para quem nasceu num dia que ainda não está no snapshot, e não tem ninguém/nada com a data completa, o capítulo diz que não há. ` +
    "Os números da seção 2 já incluem esse plano B: com o snapshot completo, \"mesmo_dia\" e \"evento\" sobem para perto de 100% nas décadas recentes (comando para completar em docs/fontes-de-dados.md).",
);
L.push("");
L.push("## Regras que explicam os buracos");
L.push("");
L.push("- **dolar**: cotação diária desde 28/11/1984; de mai/1970 a nov/1984, média do mês (Ipeadata); antes de 15/05/1970 não mostramos.");
L.push("- **salario_minimo**: série começa em jul/1940; antes de maio/1970 só mostramos o poder de compra.");
L.push("- **poder_de_compra**: só a partir de jul/1994 (Plano Real). Antes, a inflação mensal passava de 20% e um cálculo por mês seria impreciso.");
L.push("- **nome**: IBGE só cobre nascidos a partir de 1930; fora do top 1.000 da década mostramos \"nome raro\".");
L.push("- **clima**: NASA POWER só tem dados diários a partir de 01/01/1981 e atrasa alguns dias.");
L.push("- **mesmo_dia / evento**: dependem de o Wikidata ter pessoas/eventos com data exata e verbete em vários idiomas; quando não há, dizemos que não há.");
L.push("");

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../../../docs/cobertura.md");
writeFileSync(out, L.join("\n") + "\n", "utf8");
console.log(L.join("\n"));
console.log(`\ngravado ${out}`);

// Garante que os municípios do sorteio existem (falha cedo se o snapshot mudar).
for (const id of CIDADES) if (!municipioPorId(id)) throw new Error(`município do sorteio não existe mais: ${id}`);
