/**
 * Eventos de uso anônimos (analytics próprio, sem cookies e sem terceiros).
 * Nunca incluem nome, e-mail, data ou cidade do usuário.
 */
export const EVENT_NAMES = [
  "view",
  "plan_click",
  "waitlist_open",
  "waitlist_submit",
  // Experiência gratuita (Etapa 2). Só contam que aconteceu: nunca a data, o nome ou a cidade.
  "day_generated",
  "locked_click",
  "card_shared",
] as const;
export type EventName = (typeof EVENT_NAMES)[number];
