// O Wrangler exige que a pasta de arquivos estáticos exista, mesmo em desenvolvimento
// (onde o site roda pelo servidor do Vite). Criamos uma pasta vazia se for preciso.
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
mkdirSync(resolve(here, "../../web/dist"), { recursive: true });
