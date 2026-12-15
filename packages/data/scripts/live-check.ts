/**
 * Verificação ao vivo dos provedores que dependem de rede (clima e Wikidata).
 * Não faz parte dos testes automáticos (que usam respostas gravadas); serve para conferir se as fontes
 * continuam respondendo do jeito esperado.
 *
 * Uso: NODE_USE_ENV_PROXY=1 npm run live-check -w @diazero/data      (o NODE_USE_ENV_PROXY só é preciso atrás de proxy)
 */
import { clima } from "../src/weather";
import { evento, mesmoDia } from "../src/wikidata";
import { parseISODate } from "../src/dates";
import type { Chapter } from "../src/chapter";

const today = new Date().toISOString().slice(0, 10);

const CASES: { label: string; date: string; lat: number; lon: number }[] = [
  { label: "São Paulo, 15/01/1990", date: "1990-01-15", lat: -23.55, lon: -46.63 },
  { label: "Rio de Janeiro, 09/11/1989 (queda do Muro)", date: "1989-11-09", lat: -22.91, lon: -43.17 },
  { label: "Recife, 01/07/1994 (Plano Real)", date: "1994-07-01", lat: -8.05, lon: -34.88 },
  { label: "Manaus, 01/01/2000", date: "2000-01-01", lat: -3.12, lon: -60.02 },
  { label: "Porto Alegre, 20/07/1969 (antes de 1981: deve ser indisponível)", date: "1969-07-20", lat: -30.03, lon: -51.23 },
];

function summarize(c: Chapter<unknown>): string {
  if (c.status === "unavailable") return `indisponível${c.retryable ? " (tentar de novo)" : ""}: ${c.reason}`;
  if (c.status === "locked") return "selado";
  return JSON.stringify(c.data);
}

for (const k of CASES) {
  const date = parseISODate(k.date)!;
  console.log(`\n=== ${k.label}`);
  let t = Date.now();
  const c = await clima({ date, latitude: k.lat, longitude: k.lon, today });
  console.log(`clima     (${Date.now() - t} ms)`, summarize(c));
  t = Date.now();
  const p = await mesmoDia(date);
  console.log(`mesmo_dia (${Date.now() - t} ms)`, p.status === "ok" ? "" : summarize(p));
  if (p.status === "ok") {
    const d = p.data as { noBrasil: { nome: string; idiomas: number }[]; noMundo: { nome: string; idiomas: number }[] };
    console.log("   Brasil:", d.noBrasil.map((i) => `${i.nome} (${i.idiomas})`).join("; ") || "—");
    console.log("   Mundo :", d.noMundo.map((i) => `${i.nome} (${i.idiomas})`).join("; ") || "—");
  }
  t = Date.now();
  const e = await evento(date);
  console.log(`evento    (${Date.now() - t} ms)`, e.status === "ok" ? "" : summarize(e));
  if (e.status === "ok") {
    const d = e.data as { noBrasil: { nome: string; idiomas: number }[]; noMundo: { nome: string; idiomas: number }[] };
    console.log("   Brasil:", d.noBrasil.map((i) => `${i.nome} (${i.idiomas})`).join("; ") || "—");
    console.log("   Mundo :", d.noMundo.map((i) => `${i.nome} (${i.idiomas})`).join("; ") || "—");
  }
}
