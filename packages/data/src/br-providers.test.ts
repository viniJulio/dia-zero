import { describe, expect, it } from "vitest";
import dolarSnap from "./data/dolar.json";
import ipcaSnap from "./data/ipca.json";
import nomesSnap from "./data/nomes.json";
import salarioSnap from "./data/salario.json";
import { dolar, poderDeCompra, salarioMinimo } from "./econ";
import { parseISODate } from "./dates";
import { nome, primeiroNome } from "./names";

const D = (s: string) => {
  const p = parseISODate(s);
  if (!p) throw new Error(`data inválida no teste: ${s}`);
  return p;
};

/** Estreita o tipo: o teste falha com mensagem clara se o capítulo não estiver "ok". */
function okData<T>(c: { status: string; data?: T; reason?: string }): T {
  if (c.status !== "ok") throw new Error(`esperado ok, veio ${c.status}: ${c.reason ?? ""}`);
  return c.data as T;
}

describe("integridade dos snapshots (protege contra um refresh quebrado)", () => {
  it("dólar: datas ordenadas, valores positivos, de 1984-11-28 até hoje", () => {
    const keys = Object.keys(dolarSnap.valores);
    expect(keys.length).toBeGreaterThan(10_000);
    expect([...keys].sort()).toEqual(keys);
    expect(keys[0]).toBe("1984-11-28");
    expect(keys[keys.length - 1]).toBe(dolarSnap.ultimaData);
    expect(Object.values(dolarSnap.valores as Record<string, number>).every((v) => v > 0)).toBe(true);
  });

  it("dólar: média mensal contínua de 1970-05 a 1984-11 (cobre o que a série diária não cobre)", () => {
    const meses = Object.keys((dolarSnap as unknown as { mediaMensal: Record<string, number> }).mediaMensal);
    expect(meses).toHaveLength(175);
    expect(meses[0]).toBe("1970-05");
    expect(meses[meses.length - 1]).toBe("1984-11");
    expect((dolarSnap as unknown as { mediaMensalValidacao: { maiorDiferencaRelativa: number } }).mediaMensalValidacao.maiorDiferencaRelativa).toBeLessThan(0.02);
  });

  it("salário mínimo: mensal contínuo de 1940-07 sem buracos", () => {
    const months = Object.keys(salarioSnap.nominal);
    expect(months[0]).toBe("1940-07");
    for (let i = 1; i < months.length; i++) {
      const [py, pm] = (months[i - 1] as string).split("-").map(Number) as [number, number];
      const [cy, cm] = (months[i] as string).split("-").map(Number) as [number, number];
      expect(cy * 12 + cm - (py * 12 + pm)).toBe(1);
    }
  });

  it("IPCA: mensal contínuo de 1979-12 e índice dez/1993 = 100", () => {
    expect((ipcaSnap.indice as Record<string, number>)["1993-12"]).toBeCloseTo(100, 5);
    const months = Object.keys(ipcaSnap.indice);
    expect(months[0]).toBe("1979-12");
    expect(months.length).toBe(
      (Number(ipcaSnap.ultimoMes.slice(0, 4)) - 1979) * 12 + Number(ipcaSnap.ultimoMes.slice(5)) - 12 + 1,
    );
  });

  it("nomes: 10 décadas de 1930 a 2020, 1000 nomes em ordem decrescente, sem repetição", () => {
    const decadas = Object.keys(nomesSnap.decadas);
    expect(decadas).toEqual(["1930", "1940", "1950", "1960", "1970", "1980", "1990", "2000", "2010", "2020"]);
    for (const d of decadas) {
      const rows = (nomesSnap.decadas as unknown as Record<string, [string, number][]>)[d] as [string, number][];
      expect(rows).toHaveLength(1000);
      expect(new Set(rows.map((r) => r[0])).size).toBe(1000);
      for (let i = 1; i < rows.length; i++) expect((rows[i] as [string, number])[1]).toBeLessThanOrEqual((rows[i - 1] as [string, number])[1]);
      expect(rows.every(([n]) => /^[a-z]+$/.test(n))).toBe(true);
    }
  });
});

describe("dólar", () => {
  it("primeiro dia da série: Cr$ 2.828 (moeda da época, sem converter)", () => {
    const d = okData(dolar(D("1984-11-28")));
    expect(d.valorNaMoedaDaEpoca).toBe(2828);
    expect(d.moeda.symbol).toBe("Cr$");
    expect(d.vezesEmReais).toBeNull(); // comparação em reais só faz sentido na era do real
  });

  it("início do Plano Real: US$ 1 = R$ 1,00 em 01/07/1994", () => {
    const d = okData(dolar(D("1994-07-01")));
    expect(d.valorNaMoedaDaEpoca).toBe(1);
    expect(d.moeda.code).toBe("BRL");
    expect(d.vezesEmReais).toBeGreaterThan(4);
  });

  it("fim de semana usa o último dia útil e avisa", () => {
    const c = dolar(D("1994-07-02")); // sábado
    expect(c.status).toBe("ok");
    if (c.status !== "ok") return;
    expect(c.data.dataDaCotacao).toBe("1994-07-01");
    expect(c.notes.join(" ")).toMatch(/último dia útil/);
  });

  it("virada de 1999 (sábado, 01/01/2000) usa 31/12/1999", () => {
    const d = okData(dolar(D("2000-01-01")));
    expect(d.dataDaCotacao).toBe("1999-12-31");
    expect(d.valorNaMoedaDaEpoca).toBeGreaterThan(1.7);
    expect(d.valorNaMoedaDaEpoca).toBeLessThan(1.9);
  });

  it("antes da série diária (28/11/1984): média do mês do Ipeadata, rotulada como tal", () => {
    const d = okData(dolar(D("1980-05-20")));
    expect(d.tipo).toBe("media_do_mes");
    expect(d.mesDaMedia).toBe("1980-05");
    expect(d.dataDaCotacao).toBeNull();
    expect(d.moeda.symbol).toBe("Cr$");
    expect(d.valorNaMoedaDaEpoca).toBeCloseTo(49.79, 2);
    expect(d.vezesEmReais).toBeNull();
    const c = dolar(D("1980-05-20"));
    if (c.status !== "ok") throw new Error("esperado ok");
    expect(c.notes.join(" ")).toMatch(/média do mês/);
    expect(c.sources[0]?.name).toMatch(/Ipeadata/);
  });

  it("véspera da série diária (27/11/1984) usa a média de novembro/1984; no dia 28 já é diária", () => {
    const antes = okData(dolar(D("1984-11-27")));
    expect(antes.tipo).toBe("media_do_mes");
    expect(antes.mesDaMedia).toBe("1984-11");
    // Coerente com a primeira cotação diária (Cr$ 2.828): a média do mês fica na mesma ordem de grandeza.
    expect(antes.valorNaMoedaDaEpoca).toBeGreaterThan(2500);
    expect(antes.valorNaMoedaDaEpoca).toBeLessThan(3000);
    expect(okData(dolar(D("1984-11-28"))).tipo).toBe("diaria");
  });

  it("antes de 15/05/1970 é indisponível com motivo (não inventa)", () => {
    const c = dolar(D("1970-05-14"));
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") expect(c.reason).toMatch(/maio de 1970/);
    expect(dolar(D("1960-05-05")).status).toBe("unavailable");
    expect(dolar(D("1970-05-15")).status).toBe("ok");
  });

  it("explica a moeda quando não é real", () => {
    const c = dolar(D("1990-05-10"));
    if (c.status !== "ok") throw new Error("esperado ok");
    expect(c.notes.join(" ")).toMatch(/cruzeiro/);
    expect(c.sources[0]?.license).toMatch(/ODbL/);
    expect(c.quality).toBe("official");
  });
});

describe("salário mínimo", () => {
  it.each([
    ["1980-05-20", 4149.6, "Cr$"],
    ["1986-03-15", 804, "Cz$"],
    ["1990-03-10", 3674.06, "NCz$"],
    ["1994-06-10", 147_627.08, "CR$"],
    ["1994-07-15", 64.79, "R$"],
  ] as const)("valores oficiais de %s: %d %s", (iso, valor, simbolo) => {
    const d = okData(salarioMinimo(D(iso)));
    expect(d.nominalNaMoedaDaEpoca?.valor).toBeCloseTo(valor, 2);
    expect(d.nominalNaMoedaDaEpoca?.moeda.symbol).toBe(simbolo);
  });

  it("poder de compra em R$ de hoje (valores conferidos na fonte)", () => {
    expect(okData(salarioMinimo(D("1980-05-20"))).realEmReaisDeHoje).toBeCloseTo(1106.58, 2);
    expect(okData(salarioMinimo(D("1990-03-10"))).realEmReaisDeHoje).toBeCloseTo(622.37, 2);
    expect(okData(salarioMinimo(D("2010-01-15"))).realEmReaisDeHoje).toBeCloseTo(1293.26, 2);
  });

  it("antes de maio/1970: só poder de compra, sem moeda da época", () => {
    const c = salarioMinimo(D("1960-01-10"));
    if (c.status !== "ok") throw new Error("esperado ok");
    expect(c.data.nominalNaMoedaDaEpoca).toBeNull();
    expect(c.data.realEmReaisDeHoje).toBeCloseTo(1295.26, 2);
    expect(c.notes.join(" ")).toMatch(/maio de 1970/);
  });

  it("antes de jul/1940 é indisponível", () => {
    expect(salarioMinimo(D("1940-06-30")).status).toBe("unavailable");
    expect(salarioMinimo(D("1940-07-01")).status).toBe("ok");
  });

  it("avisa sobre inflação alta e sobre troca de moeda no mês", () => {
    const c = salarioMinimo(D("1989-01-10"));
    if (c.status !== "ok") throw new Error("esperado ok");
    const txt = c.notes.join(" ");
    expect(txt).toMatch(/troca de moeda/);
    expect(txt).toMatch(/Plano Real/);
  });

  it("no mês de referência, a proporção com o salário atual é 1", () => {
    const d = okData(salarioMinimo(D(`${salarioSnap.ultimoMesReal}-10`)));
    expect(d.proporcaoDoSalarioAtual).toBeCloseTo(1, 1);
  });
});

describe("poder de compra (selado)", () => {
  it("jul/1994: R$ 100 viram ~R$ 844 hoje (IPCA 915,93 → 7.734,33)", () => {
    const d = okData(poderDeCompra(D("1994-07-15")));
    expect(d.valemHoje).toBeCloseTo((100 * 7734.33) / 915.93, 1);
    expect(d.custavaNaEpoca).toBeCloseTo((100 * 915.93) / 7734.33, 1);
    expect(d.inflacaoAcumuladaPercentual).toBeCloseTo(744.4, 1);
    // São inversos; a diferença vem só do arredondamento a 2 casas de cada lado.
    expect(Math.abs(d.valemHoje * d.custavaNaEpoca - 10_000)).toBeLessThan(5);
  });

  it("nascido no mês de referência: R$ 100 continuam R$ 100", () => {
    const d = okData(poderDeCompra(D(`${ipcaSnap.ultimoMes}-05`)));
    expect(d.valemHoje).toBe(100);
    expect(d.inflacaoAcumuladaPercentual).toBe(0);
  });

  it("antes do Plano Real é indisponível e aponta o capítulo gratuito", () => {
    const c = poderDeCompra(D("1990-03-10"));
    expect(c.status).toBe("unavailable");
    if (c.status === "unavailable") expect(c.reason).toMatch(/salário mínimo/);
    expect(poderDeCompra(D("1994-06-30")).status).toBe("unavailable");
    expect(poderDeCompra(D("1994-07-01")).status).toBe("ok");
  });
});

describe("nomes (IBGE)", () => {
  it("normaliza o primeiro nome", () => {
    expect(primeiroNome("  José da Silva")).toBe("jose");
    expect(primeiroNome("JOÃO")).toBe("joao");
    expect(primeiroNome("Ana-Clara Souza")).toBe("anaclara");
    expect(primeiroNome("Zoë")).toBe("zoe");
    expect(primeiroNome("")).toBe("");
  });

  it("Maria é o nome nº 1 em toda década e Lucas é o 3º dos anos 1990", () => {
    const m = okData(nome("Maria Aparecida", D("1990-05-05")));
    expect(m.posicaoNaDecada).toBe(1);
    expect(m.decada).toBe(1990);
    expect(m.pessoasNaDecada).toBeGreaterThan(500_000);
    expect(m.evolucao).toHaveLength(10);
    expect(m.evolucao.every((e) => e.posicao === 1)).toBe(true);

    const l = okData(nome("Lucas", D("1995-03-03")));
    expect(l.posicaoNaDecada).toBe(3);
  });

  it("usa a década do nascimento e mostra a evolução (Jéssica: nome dos anos 1990)", () => {
    const j = okData(nome("Jéssica Almeida", D("1992-01-01")));
    expect(j.nome).toBe("jessica");
    expect(j.decada).toBe(1990);
    expect(j.posicaoNaDecada).toBe(5);
    const e = (d: number) => j.evolucao.find((x) => x.decada === d)?.posicao;
    expect(e(1930)).toBeNull(); // nome inexistente no topo antes dos anos 1980
    expect(e(1970)).toBeNull();
    expect(e(1980)).toBe(141);
    expect(e(1990)).toBe(5);
    expect(e(2000)).toBe(69);
  });

  it("nome clássico atravessa as décadas (Miguel: 62º nos anos 1930, 5º nos 2020)", () => {
    const m = okData(nome("Miguel", D("2022-06-01")));
    expect(m.decada).toBe(2020);
    expect(m.evolucao.find((x) => x.decada === 1930)?.posicao).toBe(62);
    expect(m.posicaoNaDecada).toBe(5);
  });

  it("nome raro: ok, porém fora do top, com explicação honesta", () => {
    const c = nome("Xyzzyqwerty", D("1990-05-05"));
    if (c.status !== "ok") throw new Error("esperado ok");
    expect(c.data.foraDoTop).toBe(true);
    expect(c.data.posicaoNaDecada).toBeNull();
    expect(c.notes.join(" ")).toMatch(/mil|1\.000/);
  });

  it("nascido antes de 1930 ou nome curto demais é indisponível", () => {
    expect(nome("Maria", D("1929-12-31")).status).toBe("unavailable");
    expect(nome("Maria", D("1930-01-01")).status).toBe("ok");
    expect(nome("A", D("1990-01-01")).status).toBe("unavailable");
    expect(nome("   ", D("1990-01-01")).status).toBe("unavailable");
  });

  it("cita IBGE como fonte e é rotulado como oficial", () => {
    const c = nome("Maria", D("1990-05-05"));
    if (c.status !== "ok") throw new Error("esperado ok");
    expect(c.quality).toBe("official");
    expect(c.sources[0]?.attribution).toMatch(/IBGE/);
  });
});
