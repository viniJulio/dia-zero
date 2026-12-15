import { afterEach, describe, expect, it, vi } from "vitest";
import { buildDay } from "./day";

// Simula: o clima quebra de forma inesperada (bug/erro de runtime) e o Wikidata nunca responde.
vi.mock("./weather", () => ({
  clima: () => {
    throw new Error("falha inesperada simulada");
  },
}));
vi.mock("./wikidata", () => ({
  mesmoDia: () => new Promise(() => {}), // nunca resolve
  evento: () => new Promise(() => {}),
}));

afterEach(() => vi.useRealTimers());

describe("buildDay: isolamento", () => {
  it("erro inesperado e fonte que não responde não derrubam os outros capítulos", async () => {
    vi.useFakeTimers();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const pronto = buildDay({ nascimento: "1990-01-15", municipioId: 3550308, hoje: "2026-12-15", incluirCompletos: true, nome: "Ana" });
    await vi.advanceTimersByTimeAsync(16_000);
    const d = await pronto;
    if ("erro" in d) throw new Error(d.erro);

    const clima = d.capitulos.clima;
    expect(clima.status).toBe("unavailable");
    if (clima.status === "unavailable") expect(clima.retryable).toBe(true);

    for (const id of ["evento", "mesmo_dia"] as const) {
      const c = d.capitulos[id];
      expect(c.status, id).toBe("unavailable");
      if (c.status === "unavailable") {
        expect(c.retryable, id).toBe(true);
        expect(c.reason, id).toMatch(/Tente de novo/);
      }
    }
    // O resto continua funcionando.
    for (const id of ["lua", "dolar", "salario_minimo", "vida_em_numeros", "nome", "ceu"] as const) {
      expect(d.capitulos[id].status, id).toBe("ok");
    }
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
