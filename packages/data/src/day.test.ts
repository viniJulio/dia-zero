import { describe, expect, it, vi } from "vitest";
import { CHAPTER_IDS, CHAPTER_TIER } from "./chapter";
import { buildDay, type Day, type DayInput } from "./day";
import type { FetchLike } from "./net";

const SP = 3550308;
const TODAY = "2026-12-15";

const json = (body: unknown, status = 200): ReturnType<FetchLike> =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body });

const power = {
  properties: {
    parameter: {
      T2M: { "19900115": 22.73 },
      T2M_MAX: { "19900115": 27.18 },
      T2M_MIN: { "19900115": 19.31 },
      PRECTOTCORR: { "19900115": 19.72 },
    },
  },
};
const sparqlPeople = {
  results: {
    bindings: [{ item: { value: "http://www.wikidata.org/entity/Q1" }, itemLabel: { value: "Chris Warren Jr." }, sl: { value: "21" } }],
  },
};

/** Fetch falso por host: NASA e Wikidata. Registra os hosts chamados. */
function fakeNet() {
  const hosts: string[] = [];
  const fetch: FetchLike = (url) => {
    const host = new URL(url).host;
    hosts.push(host);
    if (host === "power.larc.nasa.gov") return json(power);
    if (host === "query.wikidata.org") return json(sparqlPeople);
    return json({}, 404);
  };
  return { fetch, hosts };
}

const base: DayInput = { nascimento: "1990-01-15", municipioId: SP, hoje: TODAY, incluirCompletos: false, nome: "Maria Silva" };

function ok(d: Day | { erro: string }): Day {
  if ("erro" in d) throw new Error(`erro inesperado: ${d.erro}`);
  return d;
}

describe("buildDay: visitante sem compra", () => {
  it("capítulos gratuitos prontos; selados só avisam que existem", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay(base, { fetch }));
    expect(Object.keys(d.capitulos).sort()).toEqual([...CHAPTER_IDS].sort());
    for (const id of CHAPTER_IDS) {
      const c = d.capitulos[id];
      expect(c.tier).toBe(CHAPTER_TIER[id]);
      if (CHAPTER_TIER[id] === "full") expect(c.status, id).toBe("locked");
      else expect(c.status, id).toBe("ok");
    }
    expect(d.municipio).toEqual({ id: SP, nome: "São Paulo", uf: "SP" });
    expect(d.fuso).toBe("America/Sao_Paulo");
  });

  it("capítulo selado avisa quando a data de nascimento já o exclui (não vende o que não vai aparecer)", async () => {
    const { fetch } = fakeNet();
    // 1990: nome existe (desde 1930), mas "R$ 100 de hoje" só desde jul/1994.
    const d90 = ok(await buildDay(base, { fetch }));
    expect(d90.capitulos.nome).toEqual({ id: "nome", tier: "full", status: "locked" });
    expect(d90.capitulos.poder_de_compra).toMatchObject({ status: "locked", semDadosParaEstaData: expect.stringMatching(/julho de 1994/) });
    // 1925: nenhum dos dois existe.
    const d25 = ok(await buildDay({ ...base, nascimento: "1925-06-10" }, { fetch }));
    expect(d25.capitulos.nome).toMatchObject({ status: "locked", semDadosParaEstaData: expect.stringMatching(/1930/) });
    expect(d25.capitulos.poder_de_compra).toMatchObject({ status: "locked", semDadosParaEstaData: expect.any(String) });
    // 2005: os dois existem.
    const d05 = ok(await buildDay({ ...base, nascimento: "2005-06-10" }, { fetch }));
    expect(d05.capitulos.poder_de_compra).toEqual({ id: "poder_de_compra", tier: "full", status: "locked" });
    // O aviso não pode carregar conteúdo do capítulo.
    expect(JSON.stringify(d25)).not.toMatch(/valemHoje|posicaoNaDecada/);
  });

  it("semFontesAoVivo (prévia no navegador): não chama a rede e explica o motivo nos capítulos ao vivo", async () => {
    const { fetch, hosts } = fakeNet();
    const d = ok(await buildDay({ ...base, semFontesAoVivo: true, incluirCompletos: true }, { fetch }));
    expect(hosts).toEqual([]);
    for (const id of ["clima", "evento", "mesmo_dia"] as const) {
      expect(d.capitulos[id], id).toMatchObject({ status: "unavailable", retryable: false, reason: expect.stringMatching(/prévia/) });
    }
    // O que é calculado aqui continua funcionando normalmente.
    expect(d.capitulos.lua.status).toBe("ok");
    expect(d.capitulos.dolar.status).toBe("ok");
  });

  it("NÃO consulta o Wikidata nem calcula nada dos capítulos selados (não gasta fonte nem vaza conteúdo)", async () => {
    const { fetch, hosts } = fakeNet();
    const d = ok(await buildDay(base, { fetch }));
    expect(hosts).toEqual(["power.larc.nasa.gov"]); // só o clima, que é gratuito
    const texto = JSON.stringify(d);
    expect(texto).not.toMatch(/Chris Warren|posicaoNaDecada|longitudeEcliptica|valemHoje/);
  });

  it("a lua usa o horário local com horário de verão histórico (SP, jan/1990 = UTC-2)", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay({ ...base, hora: "12:00" }, { fetch }));
    const lua = d.capitulos.lua;
    if (lua.status !== "ok") throw new Error("lua indisponível");
    expect((lua.data as { instante: string }).instante).toBe("1990-01-15T14:00:00.000Z");
    expect(d.hora).toBe("12:00");
  });

  it("sem hora: meio-dia local e hora nula na resposta", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay(base, { fetch }));
    expect(d.hora).toBeNull();
    const lua = d.capitulos.lua;
    if (lua.status === "ok") expect((lua.data as { horaInformada: boolean }).horaInformada).toBe(false);
  });

  it("resposta é JSON puro (sem funções/Date) e cabe em poucos KB", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay(base, { fetch }));
    const texto = JSON.stringify(d);
    expect(JSON.parse(texto)).toEqual(d);
    expect(texto.length).toBeLessThan(12_000);
  });
});

describe("buildDay: conteúdo completo (compra verificada ou conferência interna)", () => {
  it("calcula os selados também (nascido em 1990: tudo, menos poder de compra, que só existe após o Plano Real)", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay({ ...base, incluirCompletos: true }, { fetch }));
    for (const id of CHAPTER_IDS) {
      expect(d.capitulos[id].status, id).toBe(id === "poder_de_compra" ? "unavailable" : "ok");
    }
    const nome = d.capitulos.nome;
    if (nome.status === "ok") expect((nome.data as { posicaoNaDecada: number }).posicaoNaDecada).toBe(1);
  });

  it("nascido após o Plano Real tem poder de compra", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay({ ...base, nascimento: "1998-05-20", incluirCompletos: true }, { fetch }));
    expect(d.capitulos.poder_de_compra.status).toBe("ok");
  });

  it("sem nome digitado, só o capítulo do nome fica indisponível", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay({ ...base, nome: undefined, incluirCompletos: true }, { fetch }));
    expect(d.capitulos.nome.status).toBe("unavailable");
    expect(d.capitulos.ceu.status).toBe("ok");
  });
});

describe("buildDay: falhas isoladas e dados fora da cobertura", () => {
  it("NASA fora do ar: só o clima fica indisponível (com nova tentativa); o resto segue", async () => {
    const fetch: FetchLike = () => Promise.reject(new TypeError("fetch failed"));
    const d = ok(await buildDay({ ...base, incluirCompletos: true }, { fetch }));
    const clima = d.capitulos.clima;
    expect(clima.status).toBe("unavailable");
    if (clima.status === "unavailable") expect(clima.retryable).toBe(true);
    expect(d.capitulos.lua.status).toBe("ok");
    expect(d.capitulos.dolar.status).toBe("ok");
    expect(d.capitulos.nome.status).toBe("ok");
  });

  it("bebê dos anos 1960: sem dólar nem clima, mas com lua, salário real e vida em números", async () => {
    const { fetch, hosts } = fakeNet();
    const d = ok(await buildDay({ ...base, nascimento: "1965-03-10", incluirCompletos: true }, { fetch }));
    expect(d.capitulos.dolar.status).toBe("unavailable");
    expect(d.capitulos.clima.status).toBe("unavailable");
    expect(d.capitulos.poder_de_compra.status).toBe("unavailable");
    expect(d.capitulos.lua.status).toBe("ok");
    expect(d.capitulos.salario_minimo.status).toBe("ok");
    expect(d.capitulos.vida_em_numeros.status).toBe("ok");
    expect(hosts).not.toContain("power.larc.nasa.gov"); // nem consulta o clima antes de 1981
  });

  it("nascido em 29/02 funciona", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay({ ...base, nascimento: "1996-02-29" }, { fetch }));
    expect(d.capitulos.vida_em_numeros.status).toBe("ok");
  });
});

describe("buildDay: entradas inválidas são recusadas antes de qualquer consulta", () => {
  const cases: [string, Partial<DayInput>, string][] = [
    ["data impossível", { nascimento: "2023-02-29" }, "data_invalida"],
    ["data malformada", { nascimento: "15/01/1990" }, "data_invalida"],
    ["antes de 1900", { nascimento: "1899-12-31" }, "data_invalida"],
    ["no futuro", { nascimento: "2026-12-16" }, "data_no_futuro"],
    ["hora inválida", { hora: "25:00" }, "hora_invalida"],
    ["hora sem zero", { hora: "7:5" }, "hora_invalida"],
    ["município inexistente", { municipioId: 1234567 }, "municipio_desconhecido"],
  ];
  it.each(cases)("%s", async (_nome, patch, erro) => {
    const f = vi.fn<FetchLike>(() => json({}));
    expect(await buildDay({ ...base, ...patch }, { fetch: f })).toEqual({ erro });
    expect(f).not.toHaveBeenCalled();
  });

  it("hoje é aceito; hora vazia é o mesmo que sem hora", async () => {
    const { fetch } = fakeNet();
    const d = ok(await buildDay({ ...base, nascimento: TODAY, hora: "" }, { fetch }));
    expect(d.hora).toBeNull();
  });
});
