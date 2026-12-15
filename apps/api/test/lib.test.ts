import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "../src/lib/csv";
import { safeEqual, sha256Hex } from "../src/lib/hash";

describe("csv", () => {
  it("escapa aspas, vírgulas e quebras de linha", () => {
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell("linha1\nlinha2")).toBe('"linha1\nlinha2"');
  });

  it("neutraliza injeção de fórmula", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell("+55 11 99999")).toBe("'+55 11 99999");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });

  it("trata nulos como vazio e monta linhas com CRLF", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(toCsv(["a", "b"], [[1, null]])).toBe("a,b\r\n1,\r\n");
  });
});

describe("hash", () => {
  it("sha256 conhecido", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("safeEqual compara corretamente", async () => {
    expect(await safeEqual("segredo-longo-123", "segredo-longo-123")).toBe(true);
    expect(await safeEqual("segredo-longo-123", "segredo-longo-124")).toBe(false);
    expect(await safeEqual("", "x")).toBe(false);
  });
});
