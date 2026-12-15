/** Utilidades dos scripts de atualização de snapshots (rodam na máquina do desenvolvedor, não no Worker). */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = resolve(HERE, "../src/data");

// User-Agent genérico de propósito: não enviamos dados do projeto/usuário a serviços externos.
// Antes de produção, defina um contato real para Wikimedia (veja docs/fontes-de-dados.md).
const UA = "dia-zero-data-refresh/0.1";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getJson<T = unknown>(url: string, tries = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (e) {
      lastError = e;
      if (attempt < tries) await sleep(1000 * attempt * attempt);
    }
  }
  throw new Error(`Falha ao buscar ${url}: ${String(lastError)}`);
}

/** Grava JSON compacto e estável (chaves ordenadas pelo chamador). */
export function writeSnapshot(file: string, value: unknown): void {
  mkdirSync(DATA_DIR, { recursive: true });
  const path = resolve(DATA_DIR, file);
  writeFileSync(path, JSON.stringify(value) + "\n", "utf8");
  console.log(`gravado ${path}`);
}

/** Executa tarefas com no máximo `limit` em paralelo, preservando a ordem dos resultados. */
export async function pool<T, R>(items: readonly T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i] as T, i);
    }
  });
  await Promise.all(workers);
  return out;
}
