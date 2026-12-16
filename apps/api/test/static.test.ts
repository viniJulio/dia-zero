import { describe, expect, it } from "vitest";
import { resolveAsset, serveStatic, type StaticSite } from "../src/static";

const b64 = (s: string) => btoa(s);
const site: StaticSite = {
  assets: {
    "/index.html": { type: "text/html; charset=utf-8", b64: b64("<h1>oi</h1>") },
    "/assets/app-123.js": { type: "text/javascript; charset=utf-8", b64: b64("console.log(1)") },
    "/favicon.svg": { type: "image/svg+xml", b64: b64("<svg/>") },
  },
  rules: [
    { prefix: "/", headers: { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'self'" } },
    { prefix: "/assets/", headers: { "cache-control": "public, max-age=31536000, immutable" } },
  ],
};
const get = (path: string, init?: RequestInit) => serveStatic(new Request(`https://x.test${path}`, init), site);

describe("arquivos do site dentro do Worker", () => {
  it("a raiz e as telas do site devolvem o index.html (como o modo single-page-application)", async () => {
    for (const p of ["/", "/descobrir", "/privacidade", "/qualquer-coisa"]) {
      const r = get(p);
      expect(r.status, p).toBe(200);
      expect(await r.text()).toBe("<h1>oi</h1>");
      expect(r.headers.get("content-type")).toContain("text/html");
    }
  });

  it("arquivo existente: tipo certo, cabeçalhos de segurança e cache longo só em /assets/", async () => {
    const js = get("/assets/app-123.js");
    expect(js.headers.get("content-type")).toContain("text/javascript");
    expect(js.headers.get("cache-control")).toContain("immutable");
    expect(js.headers.get("content-security-policy")).toBe("default-src 'self'");
    expect(await js.text()).toBe("console.log(1)");
    expect(get("/favicon.svg").headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  });

  it("arquivo com extensão que não existe = 404 (não vira index.html)", () => {
    expect(get("/assets/sumiu.js").status).toBe(404);
    expect(get("/robots.txt").status).toBe(404);
  });

  it("só GET e HEAD; HEAD não leva corpo", async () => {
    expect(get("/", { method: "POST", body: "x" }).status).toBe(405);
    const head = get("/", { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.headers.get("content-length")).toBe("11");
    expect(await head.text()).toBe("");
  });

  it("endereço malformado = 400", () => {
    expect(get("/%E0%A4%A").status).toBe(400);
  });

  it("resolveAsset não confunde pasta com tela", () => {
    expect(resolveAsset("/assets/app-123.js", site.assets)?.key).toBe("/assets/app-123.js");
    expect(resolveAsset("/descobrir", site.assets)?.key).toBe("/index.html");
    expect(resolveAsset("/x.png", site.assets)).toBeNull();
  });
});
