/**
 * Entrega dos arquivos do site (HTML, JS, CSS, fontes) por dentro do Worker.
 *
 * Existe para publicar a partir de ambientes em que o envio de arquivos estáticos da Cloudflare não funciona
 * (o recurso "assets" usa uma senha temporária própria, que um proxy de credenciais sobrescreve). O deploy normal
 * (`npm run deploy`) NÃO usa este arquivo: usa o recurso de arquivos estáticos da Cloudflare, que não conta nas
 * requisições do plano gratuito. Aqui cada arquivo conta como uma requisição ao Worker.
 *
 * Reproduz o que a configuração normal faz: `not_found_handling: single-page-application` e os cabeçalhos de
 * `apps/web/public/_headers`.
 */

export interface InlineAsset {
  type: string;
  /** Conteúdo em base64 (decodificado só na primeira vez que o arquivo é pedido). */
  b64: string;
}
export interface HeaderRule {
  /** "/" vale para tudo; "/assets/" vale para caminhos que começam assim. */
  prefix: string;
  headers: Record<string, string>;
}
export interface StaticSite {
  assets: Record<string, InlineAsset>;
  rules: HeaderRule[];
}

const decoded = new WeakMap<InlineAsset, Uint8Array>();

function bytesOf(asset: InlineAsset): Uint8Array {
  let b = decoded.get(asset);
  if (!b) {
    const bin = atob(asset.b64);
    b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    decoded.set(asset, b);
  }
  return b;
}

/** Arquivo pedido, ou o index.html para endereços de tela do site (como "/descobrir"); nulo para arquivo inexistente. */
export function resolveAsset(pathname: string, assets: Record<string, InlineAsset>): { key: string; asset: InlineAsset } | null {
  const direct = pathname === "/" ? "/index.html" : pathname;
  const hit = assets[direct];
  if (hit) return { key: direct, asset: hit };
  const last = pathname.split("/").pop() ?? "";
  // Sem extensão = endereço de uma tela do site (o React decide o que mostrar, inclusive o "não encontrada").
  if (!last.includes(".")) {
    const index = assets["/index.html"];
    if (index) return { key: "/index.html", asset: index };
  }
  return null;
}

export function serveStatic(request: Request, site: StaticSite): Response {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  const found = resolveAsset(pathname, site.assets);
  if (!found) return new Response("Not Found", { status: 404 });

  const headers = new Headers({ "content-type": found.asset.type });
  for (const rule of site.rules) {
    if (rule.prefix === "/" || pathname.startsWith(rule.prefix)) for (const [k, v] of Object.entries(rule.headers)) headers.set(k, v);
  }
  if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=0, must-revalidate");

  const body = bytesOf(found.asset);
  headers.set("content-length", String(body.length));
  return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });
}
