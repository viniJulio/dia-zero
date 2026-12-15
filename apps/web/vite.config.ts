// Caminho relativo com extensão .ts (e não o pacote): funciona em qualquer carregador de config do Vite.
import { BRAND } from "../../packages/shared/src/brand.ts";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * Injeta nome/slogan/endereço da marca no index.html a partir de packages/shared/src/brand.ts,
 * para o nome do produto ter uma única fonte. Sem siteUrl, as tags que dependem dele são removidas
 * (um og:image relativo não funciona em redes sociais).
 */
function brandHtml(preview: boolean, demo: boolean): Plugin {
  return {
    name: "brand-html",
    transformIndexHtml(html) {
      const withoutSiteUrl = BRAND.siteUrl
        ? html
        : html
            .split("\n")
            .filter((line) => !line.includes("__SITE_URL__"))
            .join("\n");
      const html2 = preview
        ? withoutSiteUrl.replace(
            "</title>",
            `</title>\n    <meta name="claude:search" content="Prévia navegável de um site brasileiro em que a pessoa informa data, hora e cidade de nascimento e vê, de graça, a fase da lua, o dólar, o salário mínimo, a vida em números e um cartão para compartilhar, com a fonte de cada dado. Parece um site de curiosidades e datas de aniversário." />`,
          )
        : withoutSiteUrl;
      // Demonstração: fora dos buscadores (o endereço é só para quem recebeu o link).
      const html3 = demo ? html2.replace("</title>", `</title>\n    <meta name="robots" content="noindex, nofollow" />`) : html2;
      return html3
        .replaceAll("__BRAND_NAME__", BRAND.name)
        .replaceAll("__TAGLINE__", BRAND.tagline)
        .replaceAll("__SITE_URL__", BRAND.siteUrl);
    },
  };
}

/**
 * Modo prévia (`vite build --mode preview`): a mesma interface, com o motor de dados rodando no navegador e sem servidor.
 * Serve para ver e testar o site sem instalar nada. NUNCA é o que vai para produção (`npm run build` usa o modo normal).
 */
export default defineConfig(({ mode }) => {
  const preview = mode === "preview";
  // Versão de demonstração pública (npm run deploy:demo): dados legais de exemplo e lista de espera desligada.
  const demo = process.env.DIA_ZERO_DEMO === "1";
  return {
    plugins: [react(), tailwindcss(), brandHtml(preview, demo)],
    // Caminhos relativos: a prévia é servida de uma pasta qualquer, não da raiz de um domínio.
    base: preview ? "./" : "/",
    // Constante substituída no build: no site normal, os trechos "if (__PREVIEW__)" são removidos do pacote.
    define: { __PREVIEW__: JSON.stringify(preview), __DEMO__: JSON.stringify(demo) },
    server: {
      port: 5173,
      // Em desenvolvimento, as chamadas /api vão para o Worker local (npm run dev inicia os dois).
      proxy: { "/api": "http://localhost:8787" },
    },
    build: { outDir: preview ? "dist-preview" : "dist", sourcemap: false },
  };
});
