# Dia Zero *(nome provisório)*

> **O primeiro dia da sua história, em dados.**
> Informe data e cidade de nascimento e descubra a lua, o clima, o dólar, o salário mínimo e o Brasil do dia em que você nasceu — uma parte grátis, outra para guardar e presentear.

Produto inspirado em uma ideia existente, com implementação, conteúdo e identidade próprios e foco no mercado brasileiro (português, reais, Pix).

## Em que etapa estamos

| Etapa | Status |
|---|---|
| **0 — Validação** (site de lista de espera + teste de preço) | ✅ **Pronta** — veja [docs/etapa-0.md](docs/etapa-0.md) |
| 1 — Motor de dados (lua, clima, economia, nomes, eventos) | ⏳ Próxima |
| 2 — Experiência gratuita (questionário e resultado) | — |
| 3 — Cobrança (Pix/cartão, desbloqueio, PDF) | — |
| 4 — Presente, painel admin, textos legais | — |
| 5 — Beta fechado e lançamento | — |

**O que existe hoje:** um site de pré-lançamento (lista de espera + teste de preço com duas variantes, sem vender nada) e uma API mínima. **Ainda não existe** o cálculo do "dia do nascimento": isso é a Etapa 1.

## Como rodar no seu computador

Pré-requisito: [Node.js](https://nodejs.org) 20 ou superior (`node -v` para conferir).

```bash
npm install                                   # instala tudo (uma vez)
cp apps/api/.dev.vars.example apps/api/.dev.vars
#   abra apps/api/.dev.vars e troque os dois valores por textos longos e aleatórios
npm run db:migrate:local                      # cria o banco local (uma vez)
npm run dev                                   # sobe API (porta 8787) e site (porta 5173)
```

Abra **http://localhost:5173**. Dica: `?v=a` ou `?v=b` na URL força a variante de preço (ex.: `http://localhost:5173/?v=b`).

## Como testar

```bash
npm run typecheck     # confere os tipos (TypeScript) em todo o projeto
npm test              # testes unitários (validação, preços, CSV, hash)
npm run dev           # (em outro terminal, deixe rodando)
npm run smoke         # teste de fumaça da API: ~24 verificações de ponta a ponta
npm run build         # gera o site de produção em apps/web/dist
```

> O `smoke` termina provocando de propósito o bloqueio por excesso de requisições; se rodar duas vezes, espere ~1 minuto entre elas.

## Vendo os resultados do teste de demanda

Com a API rodando, use o `ADMIN_TOKEN` que você definiu em `apps/api/.dev.vars`:

```bash
# funil e interesse por plano/preço
curl -H "Authorization: Bearer SEU_TOKEN" http://localhost:8787/api/admin/stats

# lista de espera em CSV (abre no Excel/Sheets)
curl -H "Authorization: Bearer SEU_TOKEN" -o lista.csv http://localhost:8787/api/admin/waitlist.csv
```

## Estrutura

```
apps/
  web/        Site (React + Vite + Tailwind). Gera arquivos estáticos.
  api/        API (Hono em Cloudflare Workers) + banco D1 (SQLite) + migrations.
packages/
  shared/     Fonte única de: marca, planos/preços, validação de dados, nomes de eventos.
docs/         Produto, decisões técnicas, fontes de dados, checklists.
```

Onde mudar o quê:

| Quero mudar… | Arquivo |
|---|---|
| Nome do produto, e-mail de contato, endereço do site | `packages/shared/src/brand.ts` |
| Preços do teste (variantes a/b) | `packages/shared/src/plans.ts` |
| Textos do site (capítulos, planos, perguntas) | `apps/web/src/content.ts` |
| Página inicial / política de privacidade | `apps/web/src/pages/` |
| Rotas da API | `apps/api/src/index.ts` |
| Tabelas do banco | `apps/api/migrations/` (crie um arquivo novo; nunca edite um já aplicado) |

## Publicar (Cloudflare — plano gratuito)

> ⚠️ Não testado nesta fase: exige a sua conta Cloudflare. Antes, complete o [checklist de pré-lançamento](docs/checklist-pre-lancamento.md) — o comando de deploy **recusa** publicar sem e-mail de contato, responsável e endereço do site.

```bash
npx wrangler login
cd apps/api
npx wrangler d1 create dia-zero          # copie o database_id para apps/api/wrangler.jsonc
cd ../..
npm run db:migrate:remote
cd apps/api && npx wrangler secret put ADMIN_TOKEN && npx wrangler secret put HASH_SALT && cd ../..
npm run deploy
```

Por que Cloudflare e não Vercel: o plano gratuito da Vercel (Hobby) é restrito a uso não comercial. Veja [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md).

## Documentação

- [docs/produto.md](docs/produto.md) — diagnóstico da ideia original, conceito, funcionalidades, monetização.
- [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md) — por que cada tecnologia foi escolhida.
- [docs/fontes-de-dados.md](docs/fontes-de-dados.md) — fontes candidatas e situação de licença (a validar na Etapa 1).
- [docs/etapa-0.md](docs/etapa-0.md) — o que foi entregue, como validar, próximos passos.
- [docs/checklist-pre-lancamento.md](docs/checklist-pre-lancamento.md) — o que falta antes de publicar.
