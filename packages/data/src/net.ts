/**
 * Chamadas de rede dos provedores "ao vivo" (clima, Wikidata).
 *
 * Regras:
 *  - `fetch` é injetável: os testes usam respostas gravadas, nunca a internet.
 *  - Sempre há limite de tempo; falha de rede/fonte vira capítulo "indisponível" (retryable), nunca erro 500.
 *  - Não enviamos dados do usuário a terceiros além do estritamente necessário (coordenada do município e a data).
 */

export type FetchLike = (input: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export interface NetDeps {
  fetch?: FetchLike;
  /** Limite de tempo por chamada, em ms (padrão 8000). */
  timeoutMs?: number;
  /**
   * User-Agent. A Wikimedia exige um identificador com contato; defina em produção
   * (ex.: variável WIKIMEDIA_UA no Worker). O padrão é genérico de propósito.
   */
  userAgent?: string;
}

export const DEFAULT_USER_AGENT = "data-client/0.1 (contato a definir antes do lançamento)";
export const DEFAULT_TIMEOUT_MS = 8000;

export type SourceErrorKind = "timeout" | "network" | "http" | "parse";

export class SourceError extends Error {
  constructor(
    readonly kind: SourceErrorKind,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "SourceError";
  }
}

export async function fetchJson<T>(url: string, deps: NetDeps = {}, accept = "application/json"): Promise<T> {
  const doFetch: FetchLike = deps.fetch ?? ((u, i) => fetch(u, i));
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let res: Awaited<ReturnType<FetchLike>>;
  try {
    res = await doFetch(url, {
      headers: { accept, "user-agent": deps.userAgent ?? DEFAULT_USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const name = (e as { name?: string } | null)?.name;
    if (name === "TimeoutError" || name === "AbortError") throw new SourceError("timeout", `Tempo esgotado (${timeoutMs} ms)`);
    throw new SourceError("network", `Falha de rede: ${String(e)}`);
  }
  if (!res.ok) throw new SourceError("http", `HTTP ${res.status}`, res.status);
  try {
    return (await res.json()) as T;
  } catch {
    throw new SourceError("parse", "Resposta não é JSON válido");
  }
}

/** Mensagem curta, em português, para o motivo "indisponível" quando a fonte falha. */
export function describeFailure(sourceName: string, e: unknown): string {
  if (e instanceof SourceError) {
    if (e.kind === "timeout") return `${sourceName} demorou demais para responder. Tente de novo em instantes.`;
    if (e.kind === "http" && e.status === 429) return `${sourceName} recebeu pedidos demais agora. Tente de novo em instantes.`;
  }
  return `${sourceName} está fora do ar no momento. Tente de novo em instantes.`;
}
