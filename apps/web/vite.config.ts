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
function brandHtml(): Plugin {
  return {
    name: "brand-html",
    transformIndexHtml(html) {
      const withoutSiteUrl = BRAND.siteUrl
        ? html
        : html
            .split("\n")
            .filter((line) => !line.includes("__SITE_URL__"))
            .join("\n");
      return withoutSiteUrl
        .replaceAll("__BRAND_NAME__", BRAND.name)
        .replaceAll("__TAGLINE__", BRAND.tagline)
        .replaceAll("__SITE_URL__", BRAND.siteUrl);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), brandHtml()],
  server: {
    port: 5173,
    // Em desenvolvimento, as chamadas /api vão para o Worker local (npm run dev inicia os dois).
    proxy: { "/api": "http://localhost:8787" },
  },
  build: { outDir: "dist", sourcemap: false },
});
