import { describe, expect, it } from "vitest";
import municipiosSnap from "./data/municipios.json";
import { buscarMunicipios, fusoDoMunicipio, municipioPorId, normalizar, UFS } from "./geo";

const ROWS = (municipiosSnap as unknown as { municipios: [number, string, string, number, number][] }).municipios;

describe("integridade do snapshot de municípios", () => {
  it("5.570 municípios, códigos únicos, todos dentro do Brasil e com UF válida", () => {
    expect(ROWS).toHaveLength(5570);
    expect(new Set(ROWS.map((r) => r[0])).size).toBe(5570);
    for (const [id, nome, uf, lat, lon] of ROWS) {
      expect(id, nome).toBeGreaterThan(1_100_000);
      expect(UFS as readonly string[], nome).toContain(uf);
      expect(lat, nome).toBeGreaterThan(-34);
      expect(lat, nome).toBeLessThan(6);
      expect(lon, nome).toBeGreaterThan(-74.5);
      expect(lon, nome).toBeLessThan(-28);
    }
  });

  it("capitais caem onde devem (a sede, não o centro da área)", () => {
    const near = (id: number, lat: number, lon: number) => {
      const m = municipioPorId(id);
      expect(m, String(id)).toBeDefined();
      expect(Math.abs((m?.latitude ?? 0) - lat)).toBeLessThan(0.1);
      expect(Math.abs((m?.longitude ?? 0) - lon)).toBeLessThan(0.1);
    };
    near(3550308, -23.55, -46.63); // São Paulo
    near(1302603, -3.12, -60.02); // Manaus (o centroide da área ficava a ~55 km)
    near(2304400, -3.73, -38.52); // Fortaleza
    near(5300108, -15.79, -47.88); // Brasília
  });
});

describe("buscarMunicipios", () => {
  it("ignora acento e maiúsculas, e nome exato vem antes de 'começa com'", () => {
    const r = buscarMunicipios("SAO PAULO");
    expect(r[0]).toMatchObject({ nome: "São Paulo", uf: "SP" });
    expect(r.some((m) => m.nome === "São Paulo do Potengi")).toBe(true);
    expect(buscarMunicipios("brasilia")[0]).toMatchObject({ nome: "Brasília", uf: "DF" });
    expect(buscarMunicipios("  BRASÍLIA ")[0]?.id).toBe(5300108);
  });

  it("aceita UF no final para desambiguar (campinas sp, Campinas/SP, Campinas - SP)", () => {
    for (const q of ["campinas sp", "Campinas/SP", "Campinas - SP"]) {
      const r = buscarMunicipios(q);
      expect(r.length, q).toBeGreaterThan(0);
      expect(r.every((m) => m.uf === "SP"), q).toBe(true);
      expect(r[0]?.nome, q).toBe("Campinas");
    }
  });

  it("nomes repetidos em estados diferentes aparecem todos (o usuário escolhe pela UF)", () => {
    const r = buscarMunicipios("bom jesus", 30);
    const ufs = new Set(r.filter((m) => m.nome === "Bom Jesus").map((m) => m.uf));
    expect(ufs.size).toBeGreaterThan(2);
  });

  it("palavra no meio do nome também acha (ex.: 'janeiro' → Rio de Janeiro)", () => {
    expect(buscarMunicipios("janeiro").some((m) => m.nome === "Rio de Janeiro")).toBe(true);
  });

  it("respeita o limite e consultas curtas ou sem resultado devolvem lista vazia", () => {
    expect(buscarMunicipios("sao", 5)).toHaveLength(5);
    expect(buscarMunicipios("a")).toEqual([]);
    expect(buscarMunicipios("")).toEqual([]);
    expect(buscarMunicipios("xyzzyqwerty")).toEqual([]);
    expect(buscarMunicipios("%%%")).toEqual([]);
  });

  it("não quebra com caracteres estranhos (nada é executado como padrão de busca)", () => {
    expect(buscarMunicipios("(.*)")).toEqual([]);
    expect(buscarMunicipios("'; DROP TABLE x;--")).toEqual([]);
  });

  it("normalizar", () => {
    expect(normalizar("  São  João d'Aliança!")).toBe("sao joao d aliança".normalize("NFD").replace(/[̀-ͯ]/g, ""));
  });
});

describe("fuso horário", () => {
  it("todo estado mapeia para um fuso IANA que existe no sistema", () => {
    for (const uf of UFS) {
      const tz = fusoDoMunicipio({ id: 1, uf });
      expect(() => new Intl.DateTimeFormat("en-US", { timeZone: tz }), uf).not.toThrow();
    }
  });

  it("casos conhecidos", () => {
    expect(fusoDoMunicipio({ id: 3550308, uf: "SP" })).toBe("America/Sao_Paulo");
    expect(fusoDoMunicipio({ id: 1302603, uf: "AM" })).toBe("America/Manaus");
    expect(fusoDoMunicipio({ id: 1200401, uf: "AC" })).toBe("America/Rio_Branco");
    expect(fusoDoMunicipio({ id: 2605459, uf: "PE" })).toBe("America/Noronha"); // Fernando de Noronha
    expect(fusoDoMunicipio({ id: 2611606, uf: "PE" })).toBe("America/Recife");
  });
});
