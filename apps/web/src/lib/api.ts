import type { Day } from "@diazero/data";
import type { EventName, PlanId, Variant } from "@diazero/shared";
import { DEMO, PREVIEW } from "./env";
import { getAttribution, getSessionId, trackingAllowed } from "./visitor";

/** Registra um evento anônimo. Nunca atrapalha a navegação: falhas são ignoradas. */
export function track(name: EventName, variant: Variant, plan?: PlanId): void {
  if (PREVIEW || !trackingAllowed()) return; // na prévia não há servidor para receber
  const { ref, utmSource } = getAttribution();
  void fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, variant, plan, session: getSessionId(), ref, utmSource }),
    keepalive: true,
  }).catch(() => undefined);
}

export type WaitlistResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "rate_limited" | "unavailable" | "preview" | "demo" };

export interface WaitlistPayload {
  email: string;
  variant: Variant;
  plan?: PlanId;
  /** Campo-isca (honeypot): deve ficar vazio. */
  website: string;
}

export async function joinWaitlist(input: WaitlistPayload): Promise<WaitlistResult> {
  if (PREVIEW) return { ok: false, reason: "preview" };
  if (DEMO) return { ok: false, reason: "demo" };
  try {
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...input, consent: true, ...getAttribution() }),
    });
    if (res.ok) return { ok: true };
    if (res.status === 400) return { ok: false, reason: "invalid" };
    if (res.status === 429) return { ok: false, reason: "rate_limited" };
    return { ok: false, reason: "unavailable" };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

/* ---------- O dia do nascimento (Etapa 2) ---------- */

/** Mesma lista que a API devolve em GET /api/municipios. */
export interface MunicipioOpcao {
  id: number;
  nome: string;
  uf: string;
}

export async function buscarMunicipios(q: string, signal?: AbortSignal): Promise<MunicipioOpcao[]> {
  // "__PREVIEW__" (e não PREVIEW) para o empacotador remover o motor local do site normal.
  if (__PREVIEW__) return (await import("./local-engine")).buscarMunicipiosLocal(q);
  const res = await fetch(`/api/municipios?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error(`municipios ${res.status}`);
  const body = (await res.json()) as { resultados?: MunicipioOpcao[] };
  return body.resultados ?? [];
}

/** O que mandamos à API: SEM o nome (ele só serve para personalizar a tela e o cartão, e fica no navegador). */
export interface PedidoDoDia {
  nascimento: string;
  hora?: string;
  municipioId: number;
}

export type DiaResultado =
  | { ok: true; dia: Day }
  | { ok: false; motivo: "dados_invalidos" | "muitas_tentativas" | "indisponivel"; erro?: string };

export async function montarDia(pedido: PedidoDoDia, signal?: AbortSignal): Promise<DiaResultado> {
  if (__PREVIEW__) return (await import("./local-engine")).montarDiaLocal(pedido);
  try {
    const res = await fetch("/api/day", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pedido),
      signal,
    });
    if (res.ok) return { ok: true, dia: (await res.json()) as Day };
    if (res.status === 400 || res.status === 422) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, motivo: "dados_invalidos", erro: body.error };
    }
    if (res.status === 429) return { ok: false, motivo: "muitas_tentativas" };
    return { ok: false, motivo: "indisponivel" };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { ok: false, motivo: "indisponivel" };
  }
}
