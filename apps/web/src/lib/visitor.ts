import { VARIANTS, type Variant } from "@diazero/shared";

/**
 * Identificação ANÔNIMA do visitante para o teste de demanda.
 * Nada aqui identifica a pessoa e não usamos cookies — apenas o armazenamento local do navegador:
 *  - variante de preço ("a" ou "b"): sorteada uma vez e mantida, para a pessoa ver sempre o mesmo preço;
 *  - id de sessão: aleatório e renovado a cada dia.
 */

const VARIANT_KEY = "dz_variant";
const SESSION_KEY = "dz_session";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // navegação privada / bloqueado
  }
}

const isVariant = (v: unknown): v is Variant => VARIANTS.includes(v as Variant);

export function getVariant(): Variant {
  // ?v=a ou ?v=b força a variante (útil para conferir as telas).
  const forced = new URLSearchParams(window.location.search).get("v");
  const store = storage();
  if (isVariant(forced)) {
    store?.setItem(VARIANT_KEY, forced);
    return forced;
  }
  const saved = store?.getItem(VARIANT_KEY);
  if (isVariant(saved)) return saved;
  const drawn: Variant = Math.random() < 0.5 ? "a" : "b";
  store?.setItem(VARIANT_KEY, drawn);
  return drawn;
}

export function getSessionId(): string {
  const today = new Date().toISOString().slice(0, 10);
  const store = storage();
  try {
    const saved = JSON.parse(store?.getItem(SESSION_KEY) ?? "null") as { day: string; id: string } | null;
    if (saved && saved.day === today && typeof saved.id === "string") return saved.id;
  } catch {
    /* valor corrompido: gera outro */
  }
  const id = crypto.randomUUID();
  store?.setItem(SESSION_KEY, JSON.stringify({ day: today, id }));
  return id;
}

/** Respeita "Não rastrear" (DNT) e "Global Privacy Control": nesses casos não enviamos eventos. */
export function trackingAllowed(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack !== "1" && nav.globalPrivacyControl !== true;
}

/** Origem da visita: só o domínio de quem nos indicou + parâmetros utm da URL. */
export function getAttribution(): { ref?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string } {
  const params = new URLSearchParams(window.location.search);
  const clip = (v: string | null) => (v ? v.slice(0, 100) : undefined);
  let ref: string | undefined;
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) ref = host.slice(0, 100);
    }
  } catch {
    /* referrer inválido */
  }
  return {
    ref,
    utmSource: clip(params.get("utm_source")),
    utmMedium: clip(params.get("utm_medium")),
    utmCampaign: clip(params.get("utm_campaign")),
  };
}
