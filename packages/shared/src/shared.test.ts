import { describe, expect, it } from "vitest";
import {
  PLAN_IDS,
  PLAN_PRICING,
  VARIANTS,
  eventSchema,
  formatBRL,
  priceCentsFor,
  waitlistSchema,
} from "./index";

describe("preços", () => {
  it("todo plano tem preço positivo e inteiro em todas as variantes", () => {
    for (const id of PLAN_IDS) {
      for (const v of VARIANTS) {
        const cents = priceCentsFor(id, v);
        expect(Number.isInteger(cents)).toBe(true);
        expect(cents).toBeGreaterThan(0);
      }
    }
  });

  it("a variante b nunca é mais barata que a a (teste de sensibilidade a preço)", () => {
    for (const id of PLAN_IDS) {
      expect(PLAN_PRICING[id].priceCents.b).toBeGreaterThanOrEqual(PLAN_PRICING[id].priceCents.a);
    }
  });

  it("formata em reais com vírgula decimal", () => {
    expect(formatBRL(990)).toBe("R$ 9,90");
    expect(formatBRL(3990)).toBe("R$ 39,90");
  });
});

describe("waitlistSchema", () => {
  const base = { email: "  Ana@Exemplo.COM ", variant: "a", consent: true } as const;

  it("normaliza e-mail (trim + minúsculas)", () => {
    const r = waitlistSchema.parse(base);
    expect(r.email).toBe("ana@exemplo.com");
  });

  it("exige consentimento explícito", () => {
    expect(waitlistSchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(waitlistSchema.safeParse({ email: base.email, variant: "a" }).success).toBe(false);
  });

  it("rejeita e-mail inválido, plano e variante desconhecidos", () => {
    expect(waitlistSchema.safeParse({ ...base, email: "não-é-email" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ ...base, plan: "vip" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ ...base, variant: "z" }).success).toBe(false);
  });

  it("aceita plano válido e transforma campos vazios em undefined", () => {
    const r = waitlistSchema.parse({ ...base, plan: "presente", utmSource: "   " });
    expect(r.plan).toBe("presente");
    expect(r.utmSource).toBeUndefined();
  });
});

describe("eventSchema", () => {
  it("aceita evento válido", () => {
    const r = eventSchema.safeParse({ name: "view", variant: "b", session: "abc12345-def" });
    expect(r.success).toBe(true);
  });

  it("rejeita nome de evento fora da lista e sessão com caracteres estranhos", () => {
    expect(eventSchema.safeParse({ name: "hack", variant: "a", session: "abc12345" }).success).toBe(false);
    expect(eventSchema.safeParse({ name: "view", variant: "a", session: "<script>alert(1)" }).success).toBe(false);
  });
});
