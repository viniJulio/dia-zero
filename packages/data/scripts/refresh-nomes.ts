/**
 * Atualiza src/data/nomes.json — ranking dos 1.000 nomes mais frequentes por década de nascimento
 * (IBGE, Nomes no Brasil, Censo 2022). A API só devolve 30 itens por página e não tem busca por nome,
 * então pré-baixamos o topo de cada década (34 páginas × 10 décadas = 340 requisições, uma vez).
 *
 * Uso: npm run refresh:nomes -w @diazero/data
 */
import { getJson, pool, writeSnapshot } from "./http";

interface Item {
  nome: string;
  percent: number;
  frequencia: number;
  rank: number;
}
interface Page {
  totalPages: number;
  items: Item[];
}

const DECADES = [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
const TOP = 1000;
const PAGE_SIZE = 30;
const PAGES = Math.ceil(TOP / PAGE_SIZE); // 34

const url = (decade: number, page: number) =>
  `https://servicodados.ibge.gov.br/api/v3/nomes/2022/localidade/0/ranking/nome?decada=${decade}&page=${page}`;

const porDecada: Record<string, [string, number][]> = {};

for (const decade of DECADES) {
  const pages = await pool(
    Array.from({ length: PAGES }, (_, i) => i + 1),
    3,
    (page) => getJson<Page>(url(decade, page)),
  );
  const rows: [string, number][] = [];
  for (const p of pages) {
    for (const it of p.items) {
      if (rows.length >= TOP) break;
      rows.push([it.nome, it.frequencia]);
    }
  }
  // Sanidade: ordem por frequência decrescente e ranking contínuo a partir de 1.
  for (let i = 1; i < rows.length; i++) {
    if ((rows[i]![1] as number) > (rows[i - 1]![1] as number)) throw new Error(`década ${decade}: fora de ordem em ${rows[i]![0]}`);
  }
  if (rows.length < TOP) throw new Error(`década ${decade}: só ${rows.length} nomes`);
  porDecada[String(decade)] = rows;
  console.log(`${decade}: ${rows.length} nomes (1º ${rows[0]![0]}, ${TOP}º ${rows[TOP - 1]![0]})`);
}

writeSnapshot("nomes.json", {
  fonte: "ibgeNomes",
  geradoEm: new Date().toISOString().slice(0, 10),
  topPorDecada: TOP,
  observacao:
    "Cada linha: [nome (minúsculo, sem acento), frequência]. Ordem = ranking. Frequência = pessoas VIVAS no Censo 2022 nascidas na década com esse primeiro nome (não é o total de nascimentos da época). O campo `percent` da API é a parcela da população TOTAL do Censo, por isso não é guardado.",
  decadas: porDecada,
});
