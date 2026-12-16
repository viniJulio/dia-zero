// Lê apps/web/dist e gera .generated/inline-assets.json (arquivos em base64 + regras de cabeçalho do _headers).
// Uso: npm run inline:assets -w @diazero/api   (depois de construir o site: npm run build)
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, "../../web/dist");
const out = resolve(here, "../.generated/inline-assets.json");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const assets = {};
for (const file of walk(dist)) {
  const key = "/" + relative(dist, file).split("\\").join("/");
  if (key === "/_headers") continue;
  const type = TYPES[extname(file)];
  if (!type) throw new Error(`Tipo de arquivo sem Content-Type conhecido: ${key}`);
  assets[key] = { type, b64: readFileSync(file).toString("base64") };
}
if (!assets["/index.html"]) throw new Error("apps/web/dist/index.html não existe: rode `npm run build` antes.");

// _headers: blocos "/caminho" seguidos de linhas indentadas "Nome: valor".
const rules = [];
let current = null;
for (const raw of readFileSync(join(dist, "_headers"), "utf8").split("\n")) {
  if (!raw.trim() || raw.trim().startsWith("#")) continue;
  if (!/^\s/.test(raw)) {
    const path = raw.trim();
    current = { prefix: path === "/*" ? "/" : path.replace(/\*$/, ""), headers: {} };
    rules.push(current);
  } else if (current) {
    const i = raw.indexOf(":");
    current.headers[raw.slice(0, i).trim().toLowerCase()] = raw.slice(i + 1).trim();
  }
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ assets, rules }));
const total = Object.values(assets).reduce((n, a) => n + a.b64.length, 0);
console.log(`✔ ${Object.keys(assets).length} arquivos embutidos (${Math.round(total / 1024)} KiB em base64), ${rules.length} regras de cabeçalho.`);
