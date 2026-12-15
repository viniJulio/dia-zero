import { describe, expect, it, vi } from "vitest";
import { parseISODate } from "./dates";
import type { FetchLike } from "./net";
import { clima, resumoDaChuva } from "./weather";
import { _internal, evento, mesmoDia, parseItems } from "./wikidata";

const D = (s: string) => {
  const p = parseISODate(s);
  if (!p) throw new Error(`data inválida no teste: ${s}`);
  return p;
};

/** Resposta falsa de fetch. */
const json = (body: unknown, status = 200): ReturnType<FetchLike> =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body });

const TODAY = "2026-12-15";

/* ---------- Clima (NASA POWER) ---------- */

// Resposta real da API (São Paulo, 15/01/1990), com o formato original.
const powerOk = {
  type: "Feature",
  properties: {
    parameter: {
      T2M: { "19900115": 22.73 },
      T2M_MAX: { "19900115": 27.18 },
      T2M_MIN: { "19900115": 19.31 },
      PRECTOTCORR: { "19900115": 19.72 },
    },
  },
  header: { fill_value: -999.0, time_standard: "LST" },
};

const sp = { latitude: -23.5505, longitude: -46.6333 };

describe("clima (NASA POWER)", () => {
  it("lê temperatura e chuva e arredonda para 1 casa", async () => {
    const f = vi.fn<FetchLike>(() => json(powerOk));
    const c = await clima({ date: D("1990-01-15"), ...sp, today: TODAY }, { fetch: f });
    expect(c.status).toBe("ok");
    if (c.status !== "ok") return;
    expect(c.data).toMatchObject({
      temperaturaMedia: 22.7,
      temperaturaMaxima: 27.2,
      temperaturaMinima: 19.3,
      chuvaMm: 19.7,
      resumoDaChuva: "chuva moderada",
    });
    expect(c.quality).toBe("estimated");
    expect(c.notes.join(" ")).toMatch(/não é o registro de uma estação/i);
    expect(c.sources[0]?.name).toContain("NASA POWER");
  });

  it("pede à fonte só o necessário: data e coordenada arredondada a ~1 km, sem dados pessoais", async () => {
    const f = vi.fn<FetchLike>(() => json(powerOk));
    await clima({ date: D("1990-01-15"), ...sp, today: TODAY }, { fetch: f, userAgent: "teste/1.0" });
    const [url, init] = f.mock.calls[0] as [string, { headers?: Record<string, string> }];
    expect(url).toContain("https://power.larc.nasa.gov/api/temporal/daily/point");
    expect(url).toContain("start=19900115&end=19900115");
    expect(url).toContain("latitude=-23.55&");
    expect(url).toContain("longitude=-46.63&");
    expect(url).toContain("parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR");
    expect(init.headers?.["user-agent"]).toBe("teste/1.0");
  });

  it("valor de preenchimento -999 vira indisponível (nunca vira temperatura)", async () => {
    const bad = {
      properties: { parameter: { T2M: { "19900115": -999 }, T2M_MAX: { "19900115": -999 }, T2M_MIN: { "19900115": -999 }, PRECTOTCORR: { "19900115": -999 } } },
    };
    const c = await clima({ date: D("1990-01-15"), ...sp, today: TODAY }, { fetch: () => json(bad) });
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") {
      expect(c.retryable).toBe(false);
      expect(c.reason).toMatch(/não tem dados/);
    }
  });

  it("qualquer medida faltando já torna o capítulo indisponível", async () => {
    const partial = { properties: { parameter: { T2M: { "19900115": 22 }, T2M_MAX: { "19900115": 27 }, T2M_MIN: { "19900115": 19 } } } };
    const c = await clima({ date: D("1990-01-15"), ...sp, today: TODAY }, { fetch: () => json(partial) });
    expect(c.status).toBe("unavailable");
  });

  it("antes de 1981 nem consulta a fonte", async () => {
    const f = vi.fn<FetchLike>(() => json(powerOk));
    const c = await clima({ date: D("1980-12-31"), ...sp, today: TODAY }, { fetch: f });
    expect(c.status).toBe("unavailable");
    expect(f).not.toHaveBeenCalled();
    const first = await clima({ date: D("1981-01-01"), ...sp, today: TODAY }, { fetch: () => json({ properties: { parameter: {} } }) });
    expect(first.status).toBe("unavailable"); // consultou (sem dado), mas não por ser antes de 1981
    if (first.status === "unavailable") expect(first.reason).not.toMatch(/só começa em 1981/);
  });

  it("dias muito recentes ainda não foram processados (tentar depois)", async () => {
    const f = vi.fn<FetchLike>(() => json(powerOk));
    const c = await clima({ date: D("2026-12-13"), ...sp, today: TODAY }, { fetch: f });
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") expect(c.retryable).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });

  it("falha da fonte (HTTP 500, rede, tempo esgotado) vira indisponível com nova tentativa", async () => {
    const cases: [string, FetchLike, RegExp][] = [
      ["http 500", () => json({}, 500), /fora do ar/],
      ["http 429", () => json({}, 429), /pedidos demais/],
      ["rede", () => Promise.reject(new TypeError("fetch failed")), /fora do ar/],
      ["tempo", () => Promise.reject(Object.assign(new Error("t"), { name: "TimeoutError" })), /demorou demais/],
      ["json inválido", () => Promise.resolve({ ok: true, status: 200, json: async () => Promise.reject(new SyntaxError("x")) }), /fora do ar/],
    ];
    for (const [nome, fetchFn, msg] of cases) {
      const c = await clima({ date: D("1990-01-15"), ...sp, today: TODAY }, { fetch: fetchFn });
      expect(c.status, nome).toBe("unavailable");
      if (c.status === "unavailable") {
        expect(c.retryable, nome).toBe(true);
        expect(c.reason, nome).toMatch(msg);
      }
    }
  });

  it("coordenadas inválidas não chegam à fonte", async () => {
    const f = vi.fn<FetchLike>(() => json(powerOk));
    const c = await clima({ date: D("1990-01-15"), latitude: 123, longitude: 0, today: TODAY }, { fetch: f });
    expect(c.status).toBe("unavailable");
    const n = await clima({ date: D("1990-01-15"), latitude: Number.NaN, longitude: 0, today: TODAY }, { fetch: f });
    expect(n.status).toBe("unavailable");
    expect(f).not.toHaveBeenCalled();
  });

  it("resumo da chuva por faixas", () => {
    expect(resumoDaChuva(0)).toBe("dia seco");
    expect(resumoDaChuva(0.1)).toBe("dia seco");
    expect(resumoDaChuva(1)).toBe("garoa ou chuva muito fraca");
    expect(resumoDaChuva(5)).toBe("chuva fraca");
    expect(resumoDaChuva(19.7)).toBe("chuva moderada");
    expect(resumoDaChuva(30)).toBe("chuva forte");
    expect(resumoDaChuva(80)).toBe("chuva muito forte");
  });
});

/* ---------- Wikidata ---------- */

const binding = (qid: string, label: string, sl: number, desc?: string) => ({
  item: { value: `http://www.wikidata.org/entity/${qid}` },
  itemLabel: { value: label },
  sl: { value: String(sl) },
  ...(desc ? { itemDescription: { value: desc } } : {}),
});
const sparql = (...b: ReturnType<typeof binding>[]) => ({ results: { bindings: b } });

describe("Wikidata: leitura dos resultados", () => {
  it("monta itens com link do Wikidata e descarta rótulo sem tradução, ruído e duplicados", () => {
    const items = parseItems(
      sparql(
        binding("Q1", "Daisuke Ishizu", 23, "futebolista japonês"),
        binding("Q2", "Q95630534", 12), // sem rótulo em pt/en
        binding("Q3", "década de 2000", 126),
        binding("Q4", "mortes em 2000", 26),
        binding("Q5", "J2000.0", 25),
        binding("Q1", "Daisuke Ishizu", 23), // duplicado
        binding("Q6", "queda do Muro de Berlim", 39),
      ),
    );
    expect(items.map((i) => i.nome)).toEqual(["Daisuke Ishizu", "queda do Muro de Berlim"]);
    expect(items[0]).toEqual({
      id: "Q1",
      nome: "Daisuke Ishizu",
      descricao: "futebolista japonês",
      idiomas: 23,
      url: "https://www.wikidata.org/wiki/Q1",
    });
    expect(items[1]?.descricao).toBeNull();
  });

  it("tolera resposta vazia ou mal formada", () => {
    expect(parseItems({})).toEqual([]);
    expect(parseItems({ results: {} })).toEqual([]);
    expect(parseItems({ results: { bindings: [{ item: { value: "x" } }] } })).toEqual([]);
  });
});

describe("Wikidata: consultas", () => {
  it("dia comum: consulta simples com a data exata; dia 1: exige precisão de dia", () => {
    const q15 = _internal.personQuery(D("1990-01-15"), { brazil: false, minSitelinks: 10, limit: 5 });
    expect(q15).toContain('wdt:P569 "1990-01-15T00:00:00Z"^^xsd:dateTime');
    expect(q15).not.toContain("timePrecision");
    const q01 = _internal.personQuery(D("1990-01-01"), { brazil: false, minSitelinks: 10, limit: 5 });
    expect(q01).toContain("wikibase:timePrecision 11");
    expect(q01).toContain('"1990-01-01T00:00:00Z"^^xsd:dateTime');
  });

  it("lista do Brasil filtra por cidadania; a do mundo não", () => {
    const br = _internal.personQuery(D("1990-01-15"), { brazil: true, minSitelinks: 3, limit: 4 });
    const world = _internal.personQuery(D("1990-01-15"), { brazil: false, minSitelinks: 10, limit: 5 });
    expect(br).toContain("wdt:P27 wd:Q155");
    expect(world).not.toContain("wd:Q155");
    expect(br).toContain("wdt:P31 wd:Q5"); // só gente (não personagens fictícios nem obras)
  });

  it("eventos: moeda só conta como evento na lista do Brasil", () => {
    const br = _internal.eventQuery(D("1994-07-01"), { brazil: true, minSitelinks: 5, limit: 3 });
    const world = _internal.eventQuery(D("1994-07-01"), { brazil: false, minSitelinks: 10, limit: 4 });
    expect(br).not.toContain("wd:Q8142");
    expect(world).toContain("wd:Q8142");
    expect(br).toContain("wdt:P17 wd:Q155");
    expect(br + world).toContain("wd:Q39911"); // décadas fora
  });

  it("a data da consulta tem sempre formato fixo (nada de texto livre entra na consulta)", () => {
    expect(_internal.dateLiteral({ y: 987, m: 3, d: 4 })).toBe('"0987-03-04T00:00:00Z"^^xsd:dateTime');
  });
});

/** Fetch falso que responde conforme a lista pedida (Brasil/mundo) olhando a consulta enviada. */
function routed(opts: { brazil?: unknown; world?: unknown; brazilFails?: boolean; worldFails?: boolean }): FetchLike {
  return (url) => {
    const query = decodeURIComponent(new URL(url).searchParams.get("query") ?? "");
    const isBrazil = query.includes("wd:Q155");
    if (isBrazil) return opts.brazilFails ? json({}, 500) : json(opts.brazil ?? sparql());
    return opts.worldFails ? json({}, 500) : json(opts.world ?? sparql());
  };
}

describe("mesmoDia (nascidos na mesma data)", () => {
  it("junta Brasil e mundo, sem repetir quem aparece nas duas listas", async () => {
    const f = routed({
      brazil: sparql(binding("Q10", "Fulano do Brasil", 8, "cantor brasileiro")),
      world: sparql(binding("Q10", "Fulano do Brasil", 8), binding("Q11", "Chris Warren Jr.", 21, "ator")),
    });
    const c = await mesmoDia(D("1990-01-15"), { fetch: f });
    expect(c.status).toBe("ok");
    if (c.status !== "ok") return;
    expect(c.data.noBrasil.map((i) => i.nome)).toEqual(["Fulano do Brasil"]);
    expect(c.data.noMundo.map((i) => i.nome)).toEqual(["Chris Warren Jr."]);
    expect(c.data.data).toBe("1990-01-15");
    expect(c.quality).toBe("crowdsourced");
    expect(c.sources[0]?.license).toMatch(/CC0/);
    expect(c.notes.join(" ")).toMatch(/não de mérito/);
  });

  it("uma lista falhou, a outra veio: mostra o que tem e avisa que pode estar incompleto", async () => {
    const f = routed({ worldFails: true, brazil: sparql(binding("Q10", "Fulano", 8)) });
    const c = await mesmoDia(D("1990-01-15"), { fetch: f });
    expect(c.status).toBe("ok");
    if (c.status === "ok") expect(c.notes.join(" ")).toMatch(/incompleta/);
  });

  it("as duas falharam: indisponível, vale tentar de novo", async () => {
    const c = await mesmoDia(D("1990-01-15"), { fetch: routed({ brazilFails: true, worldFails: true }) });
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") {
      expect(c.retryable).toBe(true);
      expect(c.reason).toMatch(/Wikidata/);
    }
  });

  it("nada encontrado: indisponível sem nova tentativa (não inventa)", async () => {
    const c = await mesmoDia(D("1990-01-15"), { fetch: routed({}) });
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") {
      expect(c.retryable).toBe(false);
      expect(c.reason).toMatch(/exatamente nesta data/);
    }
  });

  it("uma falhou e a outra veio vazia: tentar de novo (pode haver dado)", async () => {
    const c = await mesmoDia(D("1990-01-15"), { fetch: routed({ brazilFails: true }) });
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") expect(c.retryable).toBe(true);
  });

  it("envia o User-Agent informado e pede JSON de SPARQL", async () => {
    const f = vi.fn<FetchLike>(() => json(sparql()));
    await mesmoDia(D("1990-01-15"), { fetch: f, userAgent: "app/1.0 (contato)" });
    const [, init] = f.mock.calls[0] as [string, { headers?: Record<string, string> }];
    expect(init.headers?.["user-agent"]).toBe("app/1.0 (contato)");
    expect(init.headers?.accept).toBe("application/sparql-results+json");
  });
});

describe("evento", () => {
  it("queda do Muro de Berlim em 09/11/1989", async () => {
    const f = routed({ world: sparql(binding("Q3", "Reunificação da Alemanha", 87), binding("Q4", "queda do Muro de Berlim", 39)) });
    const c = await evento(D("1989-11-09"), { fetch: f });
    expect(c.status).toBe("ok");
    if (c.status === "ok") {
      expect(c.data.noMundo.map((i) => i.nome)).toContain("queda do Muro de Berlim");
      expect(c.data.noBrasil).toEqual([]);
    }
  });

  it("sem evento notável na data: indisponível com explicação honesta", async () => {
    const c = await evento(D("1969-07-20"), { fetch: routed({}) });
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") expect(c.reason).toMatch(/nada foi catalogado/);
  });
});
