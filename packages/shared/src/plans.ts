/**
 * Planos e preços do TESTE DE DEMANDA (Etapa 0).
 *
 * Importante: ainda NÃO existe venda. Estes valores são hipóteses a validar.
 * Cada visitante recebe aleatoriamente uma variante de preço ("a" ou "b") para
 * medirmos a sensibilidade a preço sem cobrar ninguém. Os valores são guardados
 * em centavos (inteiros) para evitar erros de ponto flutuante.
 */

export const VARIANTS = ["a", "b"] as const;
export type Variant = (typeof VARIANTS)[number];

export const PLAN_IDS = ["dia_completo", "lembranca", "presente", "familia"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface PlanPricing {
  id: PlanId;
  /** Preço em centavos de real, por variante. */
  priceCents: Record<Variant, number>;
}

export const PLAN_PRICING: Record<PlanId, PlanPricing> = {
  dia_completo: { id: "dia_completo", priceCents: { a: 990, b: 1490 } },
  lembranca: { id: "lembranca", priceCents: { a: 1990, b: 2490 } },
  presente: { id: "presente", priceCents: { a: 2490, b: 2990 } },
  familia: { id: "familia", priceCents: { a: 3990, b: 4990 } },
};

export function priceCentsFor(plan: PlanId, variant: Variant): number {
  return PLAN_PRICING[plan].priceCents[variant];
}

/** Formata centavos como moeda brasileira, ex.: 990 -> "R$ 9,90". */
export function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(cents / 100)
    // O Intl usa espaço não separável; normalizamos para facilitar testes e cópia.
    .replace(/ /g, " ");
}
