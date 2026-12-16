import { describe, expect, it } from "vitest";
import snapshotReal from "./data/famosos.json";
import { CATEGORIAS, limparNome, refinarArea } from "./famosos-categorias";
import { famosos, famososDoDia } from "./famosos";

/**
 * Protege contra um arquivo de snapshot quebrado ou incompleto (ele é gerado por scripts/refresh-famosos.ts, que baixa
 * 366 dias do Wikidata e pode ser interrompido no meio).
 */
type Linha = [string, string, string | null, number, number, string];
interface Bruto {
  diasCobertos: number;
  dias: Record<string, { mundo: Linha[]; br: Linha[] } | undefined>;
}
const raw = snapshotReal as unknown as Bruto;
const chaves = Object.keys(raw.dias);
const areas = new Set(CATEGORIAS.map((c) => c.id as string));

describe("snapshot real de famosos", () => {
  it("cobre os 366 dias do ano (inclusive 29 de fevereiro) e o número declarado confere", () => {
    expect(raw.diasCobertos).toBe(chaves.length);
    expect(chaves).toHaveLength(366);
    for (const k of chaves) {
      expect(k).toMatch(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
      const [mm, dd] = k.split("-").map(Number) as [number, number];
      expect(dd).toBeLessThanOrEqual(new Date(Date.UTC(2024, mm, 0)).getUTCDate());
    }
  });

  it("linhas bem formadas: QID, nome, verbetes > 0, ano plausível, área conhecida, sem repetição no dia", () => {
    for (const k of chaves) {
      const ids = new Set<string>();
      for (const lista of [raw.dias[k]?.mundo ?? [], raw.dias[k]?.br ?? []]) {
        let anterior = Infinity;
        for (const [id, nome, descricao, verbetes, ano, area] of lista) {
          expect(id, k).toMatch(/^Q[1-9]\d*$/);
          expect(nome.trim().length, `${k} ${id}`).toBeGreaterThan(0);
          // um nome que é só o QID significa que o rótulo não foi encontrado
          expect(nome, `${k} ${id}`).not.toMatch(/^Q\d+$/);
          expect(descricao === null || typeof descricao === "string", k).toBe(true);
          expect(verbetes, k).toBeGreaterThan(0);
          expect(verbetes, `${k} ${id}: ordem decrescente`).toBeLessThanOrEqual(anterior);
          expect(ano, k).toBeGreaterThanOrEqual(1700);
          expect(ano, k).toBeLessThanOrEqual(2012);
          expect(areas.has(area), `${k} ${id}: área ${area}`).toBe(true);
          expect(ids.has(id), `${k}: ${id} repetido`).toBe(false);
          ids.add(id);
          anterior = verbetes;
        }
      }
    }
  });

  it("todo dia tem bastante gente do mundo e quase todo dia tem brasileiros", () => {
    const poucos = chaves.filter((k) => (raw.dias[k]?.mundo.length ?? 0) < 15);
    expect(poucos, `dias com menos de 15 pessoas do mundo: ${poucos.join(", ")}`).toEqual([]);
    const semBr = chaves.filter((k) => (raw.dias[k]?.br.length ?? 0) === 0);
    expect(semBr.length / chaves.length).toBeLessThan(0.05);
  });

  it("o arquivo inteiro cabe no orçamento (o Worker carrega tudo na memória)", () => {
    expect(JSON.stringify(raw).length).toBeLessThan(2_200_000);
  });

  it("o capítulo gratuito funciona em qualquer data do ano, com no máximo 5 destaques e o resto contado", () => {
    for (const k of chaves) {
      const [m, d] = k.split("-").map(Number) as [number, number];
      const c = famosos({ y: 1990, m, d });
      expect(c.status, k).toBe("ok");
      if (c.status !== "ok") continue;
      expect(c.data.destaques.length).toBeGreaterThan(0);
      expect(c.data.destaques.length).toBeLessThanOrEqual(5);
      const total = famososDoDia({ y: 1990, m, d }).length;
      expect(c.data.destaques.length + c.data.restantes.total).toBe(total);
    }
  });
});

describe("refinarArea (área pela descrição do Wikidata)", () => {
  it("vale a ocupação que aparece PRIMEIRO na descrição", () => {
    expect(refinarArea("ex-primeiro-ministro dos Países Baixos (2010–2024)", "ciencia")).toBe("politica");
    expect(refinarArea("cantora e atriz sul-coreana", "cinema")).toBe("musica");
    expect(refinarArea("atriz, cantora e dubladora japonesa", "musica")).toBe("cinema");
    expect(refinarArea("economista e político brasileiro", "politica")).toBe("ciencia");
    expect(refinarArea("futebolista francês", "cinema")).toBe("esporte");
    expect(refinarArea("empresário e filantropo americano", "musica")).toBe("outros");
    expect(refinarArea("apresentadora, atriz e empresária norte-americana", "outros")).toBe("cinema");
  });

  it("sem palavra reconhecida (ou sem descrição), mantém a área calculada pelas ocupações", () => {
    expect(refinarArea(null, "letras")).toBe("letras");
    expect(refinarArea("", "musica")).toBe("musica");
    expect(refinarArea("figura enigmática", "politica")).toBe("politica");
  });

  it("não confunde palavras parecidas (ex.: 'atores' dentro de outra palavra, 'dj' em 'adjunto')", () => {
    expect(refinarArea("adjunto da corte", "outros")).toBe("outros");
    expect(refinarArea("fatores de risco", "ciencia")).toBe("ciencia");
  });
});

describe("limparNome", () => {
  it("tira datas entre parênteses do fim do nome, e só elas", () => {
    expect(limparNome("Isabel de França (1764-1794)")).toBe("Isabel de França");
    expect(limparNome("Ramzi Yousef (nascido 1968)")).toBe("Ramzi Yousef");
    expect(limparNome("Luís de Bourbon (1729–1765)")).toBe("Luís de Bourbon");
    expect(limparNome("André 3000")).toBe("André 3000");
    expect(limparNome("Taylor Swift")).toBe("Taylor Swift");
    expect(limparNome("Nome (banda)")).toBe("Nome (banda)");
  });
});

describe("refinarArea (líderes e juristas)", () => {
  it("papa, presidente e juíza vão para Política e história", () => {
    expect(refinarArea("256.° Papa da Igreja Católica (1810–1903)", "letras")).toBe("politica");
    expect(refinarArea("presidente-Interino do governo da Espanha", "ciencia")).toBe("politica");
    expect(refinarArea("juíza da Suprema Corte dos Estados Unidos", "outros")).toBe("politica");
    expect(refinarArea("último líder da União Soviética de 1985 a 1991", "cinema")).toBe("politica");
  });
});
