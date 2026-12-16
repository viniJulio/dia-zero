import { describe, expect, it } from "vitest";
import { ceu, lua, moonPhaseName } from "./astro";
import { addDays, daysBetween, parseISODate, toISODate, weekdayPt, zonedToUtc, type YMD } from "./dates";
import { vidaEmNumeros } from "./life";

const D = (s: string) => {
  const p = parseISODate(s);
  if (!p) throw new Error(`data inválida no teste: ${s}`);
  return p;
};

describe("datas", () => {
  it("rejeita datas que não existem no calendário", () => {
    expect(parseISODate("2023-02-29")).toBeNull();
    expect(parseISODate("2024-02-29")).toEqual({ y: 2024, m: 2, d: 29 });
    expect(parseISODate("2024-13-01")).toBeNull();
    expect(parseISODate("01/02/2024")).toBeNull();
  });

  it("dia da semana conhecido", () => {
    expect(weekdayPt(D("1969-07-20"))).toBe("domingo"); // chegada à Lua
    expect(weekdayPt(D("1989-11-09"))).toBe("quinta-feira"); // queda do Muro de Berlim
    expect(weekdayPt(D("2000-01-01"))).toBe("sábado");
  });

  it("diferença em dias", () => {
    expect(daysBetween(D("2000-01-01"), D("2026-12-15"))).toBe(9845);
    expect(daysBetween(D("2024-02-28"), D("2024-03-01"))).toBe(2); // ano bissexto
    expect(daysBetween(D("2023-02-28"), D("2023-03-01"))).toBe(1);
  });

  it("fuso: horário de verão histórico de São Paulo", () => {
    // Jan/1990: horário de verão (UTC-2). Meio-dia local = 14:00Z.
    expect(zonedToUtc(D("1990-01-15"), 12, 0, "America/Sao_Paulo").toISOString()).toBe("1990-01-15T14:00:00.000Z");
    // Jul/1990: sem horário de verão (UTC-3).
    expect(zonedToUtc(D("1990-07-15"), 12, 0, "America/Sao_Paulo").toISOString()).toBe("1990-07-15T15:00:00.000Z");
    // Manaus: UTC-4 o ano todo.
    expect(zonedToUtc(D("2010-03-10"), 8, 30, "America/Manaus").toISOString()).toBe("2010-03-10T12:30:00.000Z");
  });
});

describe("lua", () => {
  it("nomeia as 8 fases pelos ângulos principais", () => {
    expect(moonPhaseName(0)).toBe("Lua nova");
    expect(moonPhaseName(359)).toBe("Lua nova");
    expect(moonPhaseName(45)).toBe("Lua crescente");
    expect(moonPhaseName(90)).toBe("Quarto crescente");
    expect(moonPhaseName(135)).toBe("Crescente gibosa");
    expect(moonPhaseName(180)).toBe("Lua cheia");
    expect(moonPhaseName(225)).toBe("Minguante gibosa");
    expect(moonPhaseName(270)).toBe("Quarto minguante");
    expect(moonPhaseName(315)).toBe("Lua minguante");
  });

  it("eclipse lunar total de 08/11/2022 (07:59 em Brasília) é lua cheia", () => {
    const r = lua({ date: D("2022-11-08"), time: { hour: 7, minute: 59 }, tz: "America/Sao_Paulo" });
    expect(r.data.fase).toBe("Lua cheia");
    expect(r.data.iluminacaoPercentual).toBe(100);
    expect(r.data.anguloDeFase).toBeGreaterThan(179);
    expect(r.data.anguloDeFase).toBeLessThan(181);
    expect(r.data.instante).toBe("2022-11-08T10:59:00.000Z");
    expect(r.quality).toBe("calculated");
    expect(r.sources[0]?.name).toContain("Astronomy Engine");
  });

  it("eclipse solar de 21/08/2017 é lua nova", () => {
    const r = lua({ date: D("2017-08-21"), time: { hour: 15, minute: 26 }, tz: "America/Sao_Paulo" });
    expect(r.data.fase).toBe("Lua nova");
    expect(r.data.iluminacaoPercentual).toBe(0);
    // O instante está alguns minutos ANTES da lua nova exata: a lunação anterior já tem quase 29,5 dias.
    expect(r.data.idadeDaLuaEmDias).toBeGreaterThan(29.3);
  });

  it("sem hora informada usa meio-dia local e avisa", () => {
    const r = lua({ date: D("1990-07-15"), tz: "America/Sao_Paulo" });
    expect(r.data.horaInformada).toBe(false);
    expect(r.data.horaLocal).toBe("12:00");
    expect(r.data.instante).toBe("1990-07-15T15:00:00.000Z");
    expect(r.notes.join(" ")).toMatch(/meio-dia/);
  });

  it("idade da lua fica entre 0 e ~29,6 dias e a lua nova anterior é anterior à data", () => {
    for (const iso of ["1950-03-10", "1975-12-31", "1999-09-09", "2010-06-15", "2024-02-29"]) {
      const r = lua({ date: D(iso), tz: "America/Sao_Paulo" });
      expect(r.data.idadeDaLuaEmDias).toBeGreaterThanOrEqual(0);
      expect(r.data.idadeDaLuaEmDias).toBeLessThan(29.6);
      expect(r.data.luaNovaAnterior <= iso).toBe(true);
    }
  });
});

describe("lua nova anterior no horário local", () => {
  it("usa a data do Brasil, não a de UTC (lua nova de 08/12/2026 às 21h52 em Brasília)", () => {
    // Lua nova: 2026-12-09T00:52Z = 08/12/2026 21:52 em Brasília.
    const r = lua({ date: D("2026-12-09"), time: { hour: 12, minute: 0 }, tz: "America/Sao_Paulo" });
    expect(r.data.luaNovaAnterior).toBe("2026-12-08");
    expect(r.data.idadeDaLuaEmDias).toBeCloseTo(0.6, 1);
  });

  it("quando a lua nova cai de manhã no Brasil, a data local e a de UTC coincidem (25/02/1990)", () => {
    const r = lua({ date: D("1990-03-15"), time: { hour: 14, minute: 30 }, tz: "America/Sao_Paulo" });
    expect(r.data.luaNovaAnterior).toBe("1990-02-25");
  });
});

describe("idade da lua e lua nova anterior em todas as datas", () => {
  it("de 1900 a 2026, a idade bate com o ângulo da fase e nunca passa de um mês (inclusive logo depois da lua nova)", () => {
    let d: YMD = { y: 1900, m: 1, d: 1 };
    const falhas: string[] = [];
    for (let i = 0; i < 127 * 365; i += 2) {
      const x = addDays(d, i);
      const r = lua({ date: x, tz: "America/Sao_Paulo" }).data;
      // A Lua anda em média 12,19°/dia; a órbita elíptica desvia até ~±6°, então 20° é folga segura e ainda pega o erro de ~1 mês.
      const esperadoPorAngulo = r.anguloDeFase / 12.19;
      const ok = r.idadeDaLuaEmDias >= 0 && r.idadeDaLuaEmDias < 29.9 && Math.abs(r.idadeDaLuaEmDias - esperadoPorAngulo) < 1.7;
      if (!ok) falhas.push(`${toISODate(x)}: idade ${r.idadeDaLuaEmDias}, ângulo ${r.anguloDeFase}`);
    }
    expect(falhas.slice(0, 5)).toEqual([]);
  });
});

describe("mapa do céu", () => {
  it("o Sol percorre as constelações REAIS (não as datas do horóscopo)", () => {
    const sol = (iso: string) => ceu({ date: D(iso), tz: "America/Sao_Paulo", hoje: D("2026-01-01") }).data.corpos.find((c) => c.nome === "Sol");
    expect(sol("2000-01-20")?.constelacao).toBe("Capricórnio");
    expect(sol("2000-03-25")?.constelacao).toBe("Peixes");
    expect(sol("2000-07-10")?.constelacao).toBe("Gêmeos");
    expect(sol("2000-11-25")?.constelacao).toBe("Escorpião");
    // Entre ~30/11 e ~17/12 o Sol está de fato em Ofiúco, a 13ª constelação do zodíaco.
    expect(sol("2000-12-05")?.constelacao).toBe("Serpentário (Ofiúco)");
  });

  it("devolve Sol, Lua e cinco planetas com longitude entre 0 e 360", () => {
    const r = ceu({ date: D("1990-01-15"), tz: "America/Sao_Paulo", hoje: D("2026-01-01") });
    expect(r.data.corpos.map((c) => c.nome)).toEqual(["Sol", "Lua", "Mercúrio", "Vênus", "Marte", "Júpiter", "Saturno"]);
    for (const c of r.data.corpos) {
      expect(c.longitudeEcliptica).toBeGreaterThanOrEqual(0);
      expect(c.longitudeEcliptica).toBeLessThan(360);
    }
  });
});

describe("vida em números", () => {
  const hoje = D("2026-12-15");

  it("conta dias, semanas e anos completos", () => {
    const r = vidaEmNumeros(D("2000-01-01"), hoje);
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.data.diasVividos).toBe(9845);
    expect(r.data.semanasVividas).toBe(1406);
    expect(r.data.horasVividas).toBe(9845 * 24);
    expect(r.data.anosCompletos).toBe(26);
    expect(r.data.diaDaSemana).toBe("sábado");
    expect(r.data.voltasDaTerraAoSol).toBeCloseTo(26.96, 1);
    expect(r.data.ciclosDaLua).toBeCloseTo(333.4, 0);
  });

  it("próximo aniversário: este ano ou o que vem", () => {
    const a = vidaEmNumeros(D("1990-12-20"), hoje);
    const b = vidaEmNumeros(D("1990-12-10"), hoje);
    if (a.status !== "ok" || b.status !== "ok") throw new Error("esperado ok");
    expect(a.data.proximoAniversario).toMatchObject({ data: "2026-12-20", diasRestantes: 5, idadeQueVaiCompletar: 36 });
    expect(b.data.proximoAniversario).toMatchObject({ data: "2027-12-10", idadeQueVaiCompletar: 37 });
    expect(a.data.anosCompletos).toBe(35);
    expect(b.data.anosCompletos).toBe(36);
  });

  it("no próprio dia do aniversário, diasRestantes é 0", () => {
    const r = vidaEmNumeros(D("1990-12-15"), hoje);
    if (r.status !== "ok") throw new Error("esperado ok");
    expect(r.data.proximoAniversario.diasRestantes).toBe(0);
    expect(r.data.anosCompletos).toBe(36);
  });

  it("29 de fevereiro: comemora em 28/02 nos anos não bissextos, e avisa", () => {
    const r = vidaEmNumeros(D("1996-02-29"), hoje);
    if (r.status !== "ok") throw new Error("esperado ok");
    expect(r.data.proximoAniversario.data).toBe("2027-02-28");
    expect(r.notes.join(" ")).toMatch(/29 de fevereiro/);
    // Em ano bissexto, comemora em 29/02.
    const r2 = vidaEmNumeros(D("1996-02-29"), D("2027-12-15"));
    if (r2.status !== "ok") throw new Error("esperado ok");
    expect(r2.data.proximoAniversario.data).toBe("2028-02-29");
  });

  it("data no futuro é indisponível (não inventa número)", () => {
    const r = vidaEmNumeros(D("2027-01-01"), hoje);
    expect(r.status).toBe("unavailable");
  });
});
