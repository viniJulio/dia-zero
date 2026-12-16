/**
 * Ponto de entrada do Worker na publicação "com arquivos embutidos" (wrangler.inline.jsonc).
 * Este arquivo fica fora da checagem de tipos (tsconfig) porque depende de .generated/inline-assets.json,
 * criado por `npm run inline:assets` a partir de apps/web/dist.
 */
import site from "../.generated/inline-assets.json";
import app from "./index";
import { serveStatic, type StaticSite } from "./static";
import type { Env } from "./types";

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) return app.fetch(request, env, ctx);
    return serveStatic(request, site as StaticSite);
  },
};
