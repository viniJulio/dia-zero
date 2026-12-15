import { describe, expect, it } from "vitest";
import { eraAt, fromReais, toReais } from "./currency";

describe("moedas do Brasil", () => {
  it("identifica a moeda vigente em cada data (inclusive nas bordas)", () => {
    expect(eraAt("1970-05-14")).toBeNull();
    expect(eraAt("1970-05-15")?.currency.name).toBe("cruzeiro");
    expect(eraAt("1986-02-27")?.currency.name).toBe("cruzeiro");
    expect(eraAt("1986-02-28")?.currency.name).toBe("cruzado");
    expect(eraAt("1989-01-15")?.currency.name).toBe("cruzado");
    expect(eraAt("1989-01-16")?.currency.name).toBe("cruzado novo");
    expect(eraAt("1990-03-15")?.currency.name).toBe("cruzado novo");
    expect(eraAt("1990-03-16")?.currency.name).toBe("cruzeiro");
    expect(eraAt("1993-07-31")?.currency.name).toBe("cruzeiro");
    expect(eraAt("1993-08-01")?.currency.name).toBe("cruzeiro real");
    expect(eraAt("1994-06-30")?.currency.name).toBe("cruzeiro real");
    expect(eraAt("1994-07-01")?.currency.name).toBe("real");
    expect(eraAt("2026-12-15")?.currency.name).toBe("real");
  });

  // Valores oficiais do salário mínimo (Ipeadata em R$ de hoje x moeda da época).
  it.each([
    // data, valor em R$ (série Ipeadata convertida), valor oficial na moeda da época, símbolo
    ["1980-05-01", 4149.6 / 2_750_000_000_000, 4149.6, "Cr$"],
    ["1985-01-01", 166_560 / 2_750_000_000_000, 166_560, "Cr$"],
    ["1986-03-01", 804 / 2_750_000_000, 804, "Cz$"],
    ["1990-03-01", 3674.06 / 2_750_000, 3674.06, "NCz$"],
    ["1994-06-01", 147_627.08 / 2_750, 147_627.08, "CR$"],
    ["1994-07-01", 64.79, 64.79, "R$"],
  ] as const)("salário mínimo de %s volta ao valor oficial na moeda da época", (iso, emReais, oficial, simbolo) => {
    const r = fromReais(emReais, iso);
    expect(r?.currency.symbol).toBe(simbolo);
    expect(r?.value).toBeCloseTo(oficial, 2);
  });

  it("toReais é o inverso de fromReais", () => {
    const nominal = 3674.06;
    const reais = toReais(nominal, "1990-03-01");
    expect(reais).not.toBeNull();
    expect(fromReais(reais!, "1990-03-01")?.value).toBeCloseTo(nominal, 2);
  });

  it("antes de 15/05/1970 não converte (não inventa)", () => {
    expect(fromReais(1, "1960-01-01")).toBeNull();
    expect(toReais(1, "1960-01-01")).toBeNull();
  });
});
