// Teste de fumaça da API: exercita o fluxo real contra um servidor em execução.
//
//   1) npm run dev            (ou: npm run dev -w @diazero/api)
//   2) npm run smoke -w @diazero/api
//
// Variáveis opcionais: BASE_URL (padrão http://localhost:8787) e ADMIN_TOKEN
// (se ausente, é lido de apps/api/.dev.vars).
//
// Atenção: o teste de limite de requisições faz o servidor bloquear este IP por ~1 minuto
// (somente para /api/waitlist). Se rodar duas vezes seguidas, espere um minuto.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE_URL ?? "http://localhost:8787";
const here = dirname(fileURLToPath(import.meta.url));

function adminToken() {
  if (process.env.ADMIN_TOKEN) return process.env.ADMIN_TOKEN;
  try {
    const txt = readFileSync(resolve(here, "../.dev.vars"), "utf8");
    return txt.match(/^ADMIN_TOKEN=(.+)$/m)?.[1]?.trim();
  } catch {
    return undefined;
  }
}

let failures = 0;
function check(name, ok, extra = "") {
  console.log(`${ok ? "  ✔" : "  ✘"} ${name}${!ok && extra ? ` — ${extra}` : ""}`);
  if (!ok) failures++;
}

const post = (path, body) =>
  fetch(`${BASE}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const token = adminToken();
const admin = (path, t = token) => fetch(`${BASE}${path}`, { headers: t ? { authorization: `Bearer ${t}` } : {} });

const email = `teste+${Date.now()}@exemplo.com`;
const session = `smoke-${Date.now()}`;

console.log(`Smoke test em ${BASE}\n`);

console.log("Saúde");
{
  const r = await fetch(`${BASE}/api/health`);
  check("GET /api/health = 200", r.status === 200);
  check("cabeçalhos de segurança presentes", r.headers.get("x-content-type-options") === "nosniff");
  check("sem cache", r.headers.get("cache-control") === "no-store");
}

console.log("Eventos");
{
  const base = { variant: "a", session };
  check("evento válido = 204", (await post("/api/events", { ...base, name: "view" })).status === 204);
  check("plan_click com plano = 204", (await post("/api/events", { ...base, name: "plan_click", plan: "presente" })).status === 204);
  check("nome de evento desconhecido = 400", (await post("/api/events", { ...base, name: "hack" })).status === 400);
  check("sessão com caracteres perigosos = 400", (await post("/api/events", { ...base, name: "view", session: "<script>x</script>" })).status === 400);
  const big = await fetch(`${BASE}/api/events`, { method: "POST", headers: { "content-type": "application/json" }, body: "x".repeat(10_000) });
  check("corpo gigante = 413", big.status === 413, `veio ${big.status}`);
}

console.log("Lista de espera");
{
  const ok = { email, variant: "b", plan: "familia", consent: true, utmSource: "smoke" };
  const r1 = await post("/api/waitlist", ok);
  check("cadastro válido = 200", r1.status === 200, `veio ${r1.status}`);
  const r2 = await post("/api/waitlist", { ...ok, plan: "presente" });
  check("mesmo e-mail de novo = 200 (resposta idêntica, sem revelar duplicidade)", r2.status === 200 && (await r2.text()).includes('"ok":true'));
  const bot = await post("/api/waitlist", { ...ok, email: `bot+${Date.now()}@exemplo.com`, website: "http://spam.example" });
  check("honeypot preenchido = 200 mas NÃO grava", bot.status === 200);
  check("sem consentimento = 400", (await post("/api/waitlist", { ...ok, consent: false })).status === 400);
  check("e-mail inválido = 400", (await post("/api/waitlist", { ...ok, email: "isso-nao-e-email" })).status === 400);
}

console.log("Painel (admin)");
if (!token) {
  check("ADMIN_TOKEN disponível para o teste", false, "defina ADMIN_TOKEN ou crie apps/api/.dev.vars");
} else {
  check("sem token = 401", (await admin("/api/admin/stats", "")).status === 401);
  check("token errado = 401", (await admin("/api/admin/stats", "errado-errado-errado-1234")).status === 401);
  const s = await admin("/api/admin/stats");
  check("com token = 200", s.status === 200, `veio ${s.status}`);
  if (s.status === 200) {
    const j = await s.json();
    check("estatísticas: lista de espera >= 1", j.waitlist.total >= 1);
    check("estatísticas: variante a viu >= 1 sessão", j.byVariant.a.sessionsViewed >= 1);
    const fam = j.planInterest.find((p) => p.plan === "familia" && p.variant === "b");
    check("interesse registra preço da variante b (R$ 49,90 = 4990)", fam?.priceCents === 4990, JSON.stringify(fam));
    const pres = j.planInterest.find((p) => p.plan === "presente" && p.variant === "b");
    check("mesmo e-mail pode demonstrar interesse em 2º plano", pres?.signups >= 1);
  }
  const csv = await admin("/api/admin/waitlist.csv");
  const text = await csv.text();
  check("CSV = 200 text/csv", csv.status === 200 && (csv.headers.get("content-type") ?? "").startsWith("text/csv"));
  check("CSV contém o e-mail cadastrado", text.includes(email));
  check("CSV NÃO contém o e-mail do robô (honeypot)", !text.includes("bot+"));
}

console.log("O dia do nascimento");
{
  const SP = 3550308;
  const dia = (body, headers = {}) =>
    fetch(`${BASE}/api/day`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  const pedido = { nome: "Zuleide Xablau", nascimento: "1990-01-15", municipioId: SP };

  const m = await fetch(`${BASE}/api/municipios?q=${encodeURIComponent("sao paulo")}`);
  const mj = await m.json();
  check("busca de município = 200 e acha São Paulo/SP", m.status === 200 && mj.resultados?.[0]?.nome === "São Paulo" && mj.resultados[0].uf === "SP" && mj.resultados[0].id === SP);
  check("busca NÃO expõe coordenadas", !JSON.stringify(mj).includes("latitude"));
  check("busca curta demais = lista vazia", (await (await fetch(`${BASE}/api/municipios?q=a`)).json()).resultados.length === 0);

  const r = await dia(pedido);
  const d = await r.json();
  check("POST /api/day = 200", r.status === 200, `veio ${r.status}`);
  check("sem cache", r.headers.get("cache-control") === "no-store");
  check("lua pronta (cálculo local)", d.capitulos?.lua?.status === "ok");
  check("dólar de 15/01/1990 pronto (snapshot)", d.capitulos?.dolar?.status === "ok");
  check("clima: pronto ou indisponível com motivo (depende da rede)", ["ok", "unavailable"].includes(d.capitulos?.clima?.status));
  check("capítulo selado só avisa que existe", JSON.stringify(d.capitulos?.nome) === JSON.stringify({ id: "nome", tier: "full", status: "locked" }) && d.capitulos?.poder_de_compra?.semDadosParaEstaData?.includes("1994"));
  check("nenhum conteúdo selado vaza na resposta", !/posicaoNaDecada|longitudeEcliptica|valemHoje|noMundo/.test(JSON.stringify(d)));
  check("o nome digitado NÃO é devolvido", !JSON.stringify(d).includes("Zuleide") && !JSON.stringify(d).includes("Xablau"));

  check("credencial errada = 401 (não rebaixa em silêncio)", (await dia(pedido, { authorization: "Bearer errado-errado-errado-1234" })).status === 401);
  if (token) {
    const full = await (await dia({ ...pedido, nome: "Maria Silva" }, { authorization: `Bearer ${token}` })).json();
    check("com ADMIN_TOKEN: nome calculado (Maria = nº 1 dos anos 1990)", full.capitulos?.nome?.data?.posicaoNaDecada === 1);
    check("com ADMIN_TOKEN: mapa do céu calculado", full.capitulos?.ceu?.status === "ok");
  }

  const invalido = async (patch, esperado) => {
    const x = await dia({ ...pedido, ...patch });
    const j = await x.json().catch(() => ({}));
    return x.status === 400 && j.error === esperado;
  };
  check("data impossível = 400 data_invalida", await invalido({ nascimento: "2023-02-30" }, "data_invalida"));
  check("data no futuro = 400 data_no_futuro", await invalido({ nascimento: "2999-01-01" }, "data_no_futuro"));
  check("município inexistente = 400 municipio_desconhecido", await invalido({ municipioId: 1234567 }, "municipio_desconhecido"));
  check("hora inválida = 400", (await dia({ ...pedido, hora: "25:99" })).status === 400);
  check("corpo que não é JSON = 400", (await fetch(`${BASE}/api/day`, { method: "POST", headers: { "content-type": "application/json" }, body: "lixo" })).status === 400);
  check("GET /api/day não existe (dados pessoais nunca na URL)", (await fetch(`${BASE}/api/day?nascimento=1990-01-15&municipioId=${SP}`)).status === 404);
}

console.log("Limite de requisições");
{
  let got429 = false;
  for (let i = 0; i < 12 && !got429; i++) {
    const r = await post("/api/waitlist", { email: `rl+${Date.now()}${i}@exemplo.com`, variant: "a", consent: true });
    if (r.status === 429) got429 = true;
  }
  check("excesso em /api/waitlist = 429", got429);
}

console.log(failures === 0 ? "\nTudo certo ✔" : `\n${failures} verificação(ões) falharam ✘`);
process.exit(failures === 0 ? 0 : 1);
