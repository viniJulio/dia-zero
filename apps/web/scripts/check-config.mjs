// Trava de lançamento: impede publicar o site sem os dados legais obrigatórios (LGPD).
// Roda automaticamente em `npm run deploy` (na raiz). Para checar manualmente:
//   npm run check:launch -w @diazero/web
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const brand = readFileSync(resolve(here, "../../../packages/shared/src/brand.ts"), "utf8");

const read = (field) => brand.match(new RegExp(`${field}:\\s*"([^"]*)"`))?.[1]?.trim() ?? "";

const required = {
  contactEmail: "e-mail de contato para pedidos de exclusão de dados (LGPD)",
  controllerName: "nome do responsável pelo tratamento de dados (pessoa ou empresa)",
  siteUrl: "endereço público do site, sem barra final (ex.: https://meudominio.com.br)",
};

const missing = Object.entries(required).filter(([field]) => !read(field));

if (missing.length > 0) {
  console.error("\n✘ Não é possível publicar ainda. Preencha em packages/shared/src/brand.ts:\n");
  for (const [field, desc] of missing) console.error(`   • ${field} — ${desc}`);
  console.error("\nVeja docs/checklist-pre-lancamento.md\n");
  process.exit(1);
}
console.log("✔ Configuração de lançamento completa.");
