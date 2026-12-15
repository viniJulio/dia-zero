/**
 * Eventos de uso anônimos (analytics próprio, sem cookies e sem terceiros).
 * Nunca incluem nome, e-mail, data ou cidade do usuário.
 */
export const EVENT_NAMES = ["view", "plan_click", "waitlist_open", "waitlist_submit"] as const;
export type EventName = (typeof EVENT_NAMES)[number];
