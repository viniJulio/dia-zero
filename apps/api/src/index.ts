import { buildDay, buscarMunicipios } from "@diazero/data";
import {
  WAITLIST_CONSENT_TEXT,
  VARIANTS,
  daySchema,
  eventSchema,
  municipiosQuerySchema,
  priceCentsFor,
  waitlistSchema,
} from "@diazero/shared";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { toCsv } from "./lib/csv";
import { safeEqual, sha256Hex } from "./lib/hash";
import { purgeExpired, rateLimit } from "./lib/ratelimit";
import type { Env } from "./types";

type AppContext = Context<{ Bindings: Env }>;

const app = new Hono<{ Bindings: Env }>().basePath("/api");

app.use("*", secureHeaders());
// Respostas da API nunca devem ser guardadas em cache.
app.use("*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

/* ---------- utilidades ---------- */

/** Lê o corpo JSON; devolve undefined se for inválido (a validação rejeita depois). */
async function readJson(c: AppContext): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}

/**
 * Aplica limite de requisições por (IP + rota). O IP vira um hash salgado; nunca é gravado.
 * Devolve uma Response de erro se o limite foi excedido ou se o servidor está mal configurado.
 */
async function guard(c: AppContext, route: string, limit: number, windowSec: number): Promise<Response | null> {
  const salt = c.env.HASH_SALT;
  if (!salt || salt.length < 16) {
    console.error("HASH_SALT ausente ou curto demais (mín. 16 caracteres).");
    return c.json({ error: "server_misconfigured" }, 503);
  }
  const ip = c.req.header("cf-connecting-ip") ?? "local";
  const key = (await sha256Hex(`${salt}:${route}:${ip}`)).slice(0, 32);
  const { allowed } = await rateLimit(c.env.DB, key, limit, windowSec);

  // Faxina ocasional (~1% das chamadas), sem precisar de agendador.
  if (Math.random() < 0.01) c.executionCtx.waitUntil(purgeExpired(c.env.DB));

  return allowed ? null : c.json({ error: "rate_limited" }, 429);
}

const nullable = <T>(v: T | undefined): T | null => (v === undefined ? null : v);

/* ---------- rotas públicas ---------- */

app.get("/health", (c) => c.json({ ok: true, time: new Date().toISOString() }));

// Eventos anônimos (funil do teste de demanda).
app.post("/events", bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json({ error: "payload_too_large" }, 413) }), async (c) => {
  const blocked = await guard(c, "events", 120, 60);
  if (blocked) return blocked;

  const parsed = eventSchema.safeParse(await readJson(c));
  if (!parsed.success) return c.json({ error: "invalid_input" }, 400);
  const e = parsed.data;

  await c.env.DB.prepare(
    `INSERT INTO events (name, plan, variant, session, ref, utm_source, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
  )
    .bind(e.name, nullable(e.plan), e.variant, e.session, nullable(e.ref), nullable(e.utmSource), new Date().toISOString())
    .run();

  return c.body(null, 204);
});

// Lista de espera + interesse em plano.
app.post("/waitlist", bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json({ error: "payload_too_large" }, 413) }), async (c) => {
  // Versão de demonstração: sem responsável real pelos dados, não coletamos e-mail de ninguém.
  if (c.env.DEMO_MODE === "1") return c.json({ error: "demo_mode" }, 503);
  const blocked = await guard(c, "waitlist", 8, 60);
  if (blocked) return blocked;

  const parsed = waitlistSchema.safeParse(await readJson(c));
  if (!parsed.success) return c.json({ error: "invalid_input" }, 400);
  const d = parsed.data;

  // Honeypot preenchido = robô. Respondemos "ok" igual, sem gravar nada.
  if (d.website) return c.json({ ok: true });

  const now = new Date().toISOString();
  const statements = [
    c.env.DB.prepare(
      `INSERT OR IGNORE INTO waitlist
         (email, consent_text, consent_at, variant, ref, utm_source, utm_medium, utm_campaign, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?3)`,
    ).bind(
      d.email,
      WAITLIST_CONSENT_TEXT,
      now,
      d.variant,
      nullable(d.ref),
      nullable(d.utmSource),
      nullable(d.utmMedium),
      nullable(d.utmCampaign),
    ),
  ];
  if (d.plan) {
    statements.push(
      c.env.DB.prepare(
        `INSERT OR IGNORE INTO plan_interest (email, plan, variant, price_cents, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)`,
      ).bind(d.email, d.plan, d.variant, priceCentsFor(d.plan, d.variant), now),
    );
  }
  await c.env.DB.batch(statements);

  // Resposta idêntica exista o e-mail ou não (não revela quem já está na lista).
  return c.json({ ok: true });
});

/* ---------- o dia do nascimento ---------- */

// Busca de município para o campo "onde você nasceu". Não envolve dado pessoal.
app.get("/municipios", async (c) => {
  const blocked = await guard(c, "municipios", 120, 60);
  if (blocked) return blocked;
  const q = municipiosQuerySchema.safeParse(c.req.query("q") ?? "");
  if (!q.success) return c.json({ resultados: [] });
  const resultados = buscarMunicipios(q.data, 8).map(({ id, nome, uf }) => ({ id, nome, uf }));
  return c.json({ resultados });
});

/**
 * Monta o dia do nascimento. POST (e não GET) de propósito: nome e data de nascimento são dados pessoais
 * e não devem aparecer na URL, em logs de acesso nem em caches. Nada disso é gravado.
 *
 * Sem credencial, os capítulos "selados" nem são calculados (só avisam que existem). Até a Etapa 3 (pagamento)
 * existir, o único jeito de liberá-los é o ADMIN_TOKEN, para conferência interna.
 */
app.post("/day", bodyLimit({ maxSize: 2 * 1024, onError: (c) => c.json({ error: "payload_too_large" }, 413) }), async (c) => {
  const blocked = await guard(c, "day", 20, 60);
  if (blocked) return blocked;

  const parsed = daySchema.safeParse(await readJson(c));
  if (!parsed.success) return c.json({ error: "invalid_input" }, 400);

  // Credencial opcional. Se enviada e errada, avisamos (401) em vez de rebaixar em silêncio.
  let incluirCompletos = false;
  const auth = c.req.header("authorization");
  if (auth) {
    const token = c.env.ADMIN_TOKEN;
    const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token || token.length < 16 || !(await safeEqual(given, token))) return c.json({ error: "unauthorized" }, 401);
    incluirCompletos = true;
  }

  const r = parsed.data;
  const day = await buildDay(
    { nome: r.nome, nascimento: r.nascimento, hora: r.hora, municipioId: r.municipioId, incluirCompletos },
    { userAgent: c.env.WIKIMEDIA_UA },
  );
  if ("erro" in day) return c.json({ error: day.erro }, 400);
  return c.json(day);
});

/* ---------- painel (protegido por ADMIN_TOKEN) ---------- */

app.use("/admin/*", async (c, next) => {
  const token = c.env.ADMIN_TOKEN;
  if (!token || token.length < 16) {
    return c.json({ error: "admin_disabled" }, 503);
  }
  const blocked = await guard(c, "admin", 20, 60);
  if (blocked) return blocked;

  const header = c.req.header("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!(await safeEqual(given, token))) return c.json({ error: "unauthorized" }, 401);
  await next();
});

const ratio = (num: number, den: number): number | null => (den > 0 ? Math.round((num / den) * 1000) / 1000 : null);

app.get("/admin/stats", async (c) => {
  const db = c.env.DB;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

  const [total, recent, funnel, clicks, interest] = await db.batch<Record<string, unknown>>([
    db.prepare("SELECT COUNT(*) AS n FROM waitlist"),
    db.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE created_at >= ?1").bind(sevenDaysAgo),
    db.prepare("SELECT variant, name, COUNT(DISTINCT session) AS sessions FROM events GROUP BY variant, name"),
    db.prepare(
      `SELECT plan, variant, COUNT(DISTINCT session) AS sessions
         FROM events WHERE name = 'plan_click' AND plan IS NOT NULL GROUP BY plan, variant ORDER BY plan, variant`,
    ),
    db.prepare(
      `SELECT plan, variant, price_cents AS priceCents, COUNT(*) AS signups
         FROM plan_interest GROUP BY plan, variant, price_cents ORDER BY plan, variant`,
    ),
  ]);

  const sessionsBy = new Map<string, number>();
  for (const r of funnel?.results ?? []) {
    sessionsBy.set(`${r.variant}:${r.name}`, Number(r.sessions));
  }
  const byVariant = Object.fromEntries(
    VARIANTS.map((v) => {
      const viewed = sessionsBy.get(`${v}:view`) ?? 0;
      const clicked = sessionsBy.get(`${v}:plan_click`) ?? 0;
      const submitted = sessionsBy.get(`${v}:waitlist_submit`) ?? 0;
      const generated = sessionsBy.get(`${v}:day_generated`) ?? 0;
      const lockedClicked = sessionsBy.get(`${v}:locked_click`) ?? 0;
      const cardShared = sessionsBy.get(`${v}:card_shared`) ?? 0;
      return [
        v,
        {
          sessionsViewed: viewed,
          sessionsClickedPlan: clicked,
          sessionsSubmitted: submitted,
          clickRate: ratio(clicked, viewed),
          submitRate: ratio(submitted, viewed),
          // Experiência gratuita: quem descobriu o próprio dia, quem tocou num capítulo trancado, quem compartilhou o cartão.
          sessionsGeneratedDay: generated,
          sessionsLockedClick: lockedClicked,
          sessionsCardShared: cardShared,
          generatedRate: ratio(generated, viewed),
          lockedClickRateOfGenerated: ratio(lockedClicked, generated),
        },
      ];
    }),
  );

  return c.json({
    generatedAt: new Date().toISOString(),
    waitlist: { total: Number(total?.results?.[0]?.n ?? 0), last7days: Number(recent?.results?.[0]?.n ?? 0) },
    byVariant,
    planClicks: clicks?.results ?? [],
    planInterest: interest?.results ?? [],
    note: "Sessões renovam a cada dia: a mesma pessoa pode contar em mais de um dia. Use como tendência, não como número exato.",
  });
});

app.get("/admin/waitlist.csv", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT w.email, w.created_at, w.variant, w.ref, w.utm_source, w.utm_medium, w.utm_campaign,
            (SELECT group_concat(p.plan, '|') FROM plan_interest p WHERE p.email = w.email) AS plans
       FROM waitlist w ORDER BY w.created_at DESC LIMIT 10000`,
  ).all<Record<string, unknown>>();

  const headers = ["email", "criado_em", "variante", "origem", "utm_source", "utm_medium", "utm_campaign", "planos"] as const;
  const rows = results.map((r) => [r.email, r.created_at, r.variant, r.ref, r.utm_source, r.utm_medium, r.utm_campaign, r.plans]);
  // BOM (﻿) para o Excel abrir os acentos corretamente.
  return new Response("﻿" + toCsv(headers, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="lista-de-espera.csv"',
      "Cache-Control": "no-store",
    },
  });
});

/* ---------- erros ---------- */

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  console.error("Erro não tratado:", err);
  return c.json({ error: "internal_error" }, 500);
});

export default app;
