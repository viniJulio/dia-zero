import type { EventName, PlanId, Variant } from "@diazero/shared";
import { getAttribution, getSessionId, trackingAllowed } from "./visitor";

/** Registra um evento anônimo. Nunca atrapalha a navegação: falhas são ignoradas. */
export function track(name: EventName, variant: Variant, plan?: PlanId): void {
  if (!trackingAllowed()) return;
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
  | { ok: false; reason: "invalid" | "rate_limited" | "unavailable" };

export interface WaitlistPayload {
  email: string;
  variant: Variant;
  plan?: PlanId;
  /** Campo-isca (honeypot): deve ficar vazio. */
  website: string;
}

export async function joinWaitlist(input: WaitlistPayload): Promise<WaitlistResult> {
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
