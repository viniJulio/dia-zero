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
