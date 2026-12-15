import { z } from "zod";
import { EVENT_NAMES } from "./events";
import { PLAN_IDS, VARIANTS } from "./plans";

/** Texto exato do consentimento, gravado junto do cadastro (prova de consentimento — LGPD). */
export const WAITLIST_CONSENT_TEXT =
  "Concordo em receber um e-mail quando o produto abrir e, se eu escolher um plano, sobre ele. Só isso.";

/** Campo curto e opcional vindo da URL/navegador (utm, referrer). Aparado e limitado. */
const shortText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((v) => (v ? v : undefined));

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());

export const waitlistSchema = z.object({
  email,
  plan: z.enum(PLAN_IDS).optional(),
  variant: z.enum(VARIANTS),
  /** O usuário precisa marcar explicitamente — nunca pré-marcado. */
  consent: z.literal(true),
  /** Honeypot: humanos não preenchem. Se vier preenchido, descartamos em silêncio. */
  website: z.string().max(200).optional(),
  ref: shortText,
  utmSource: shortText,
  utmMedium: shortText,
  utmCampaign: shortText,
});
export type WaitlistInput = z.infer<typeof waitlistSchema>;

export const eventSchema = z.object({
  name: z.enum(EVENT_NAMES),
  plan: z.enum(PLAN_IDS).optional(),
  variant: z.enum(VARIANTS),
  /** Id aleatório gerado no navegador, renovado a cada dia. Não identifica a pessoa. */
  session: z.string().trim().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/),
  ref: shortText,
  utmSource: shortText,
});
export type EventInput = z.infer<typeof eventSchema>;

/* ---------- Consulta do "dia do nascimento" ---------- */

/**
 * Pedido à API do dia. Vai no CORPO de um POST (nunca na URL): nome e data de nascimento são dados pessoais
 * e não podem cair em logs de acesso, histórico do navegador ou caches.
 */
export const daySchema = z.object({
  /** Só o primeiro nome é usado (capítulo "nome"); nunca é gravado nem devolvido. */
  nome: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? v : undefined)),
  nascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .or(z.literal(""))
    .optional()
    .transform((v) => (v ? v : undefined)),
  /** Código IBGE do município (7 dígitos), obtido da busca /api/municipios. */
  municipioId: z.number().int().min(1_000_000).max(9_999_999),
});
export type DayRequest = z.infer<typeof daySchema>;

export const municipiosQuerySchema = z.string().trim().min(2).max(60);
