# Dia Zero *(nome provisório)*

> **O dia em que você nasceu, nas estrelas e nos números.**
> Informe data e cidade de nascimento e descubra o signo, a Lua, o animal chinês, os famosos que nasceram no seu dia, o dólar, o salário mínimo, o clima e os números do dia em que você nasceu — uma parte grátis, outra para guardar e presentear.

Produto inspirado em uma ideia existente, com implementação, conteúdo e identidade próprios e foco no mercado brasileiro (português, reais, Pix).

## Em que etapa estamos

| Etapa | Status |
|---|---|
| **0 — Validação** (site de lista de espera + teste de preço) | ✅ **Pronta** — veja [docs/etapa-0.md](docs/etapa-0.md) |
| **1 — Motor de dados** (lua, clima, economia, nomes, eventos) | ✅ **Pronta, com pendências de validação sua** — veja [docs/etapa-1.md](docs/etapa-1.md) |
| **2 — Experiência gratuita** (formulário, resultado, cartão para compartilhar) | ✅ **Pronta para você testar** — veja [docs/etapa-2.md](docs/etapa-2.md) |
| **2b — Visual místico + novos capítulos** (signo, animal chinês, número da vida, famosos do dia, época) | ✅ **Pronta para você testar** — veja [docs/etapa-2b.md](docs/etapa-2b.md) |
| 3 — Cobrança (Pix/cartão, desbloqueio, PDF) | ⏳ Próxima (depende de decisões suas) |
| 4 — Presente, painel admin, textos legais | — |
| 5 — Beta fechado e lançamento | — |

**O que existe hoje:** o site com a **parte gratuita funcionando** (a pessoa informa data, hora opcional e cidade e vê signo e Lua do nascimento, animal chinês, número da vida, famosos do mesmo dia, presidente e geração da época, lua, vida em números, dólar, salário mínimo e clima, cada um com fonte e rótulo de qualidade, mais um cartão para compartilhar), os capítulos pagos aparecendo **trancados**, e a lista de espera com teste de preço. **Ainda não existe** a cobrança (Etapa 3): o botão dos capítulos trancados leva à lista de espera, não a um pagamento.

**Demonstração pública:** https://dia-zero.diazero.workers.dev — dados legais de exemplo, cadastro de e-mail desligado e fora dos buscadores. Veja [docs/deploy.md](docs/deploy.md).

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
npm test              # testes unitários: validação, preços, CSV, hash e o motor de dados (~130 testes, sem internet)
npm run dev           # (em outro terminal, deixe rodando)
npm run smoke         # teste de fumaça da API: ~43 verificações de ponta a ponta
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

## Experimentando o motor de dados (Etapa 1)

Com `npm run dev` rodando, em outro terminal:

```bash
# 1) achar o código do município (busca sem acento)
curl "http://localhost:8787/api/municipios?q=campinas"

# 2) montar o dia (use o "id" do passo 1). É POST de propósito: dados pessoais não vão na URL.
curl -X POST http://localhost:8787/api/day -H "content-type: application/json" \
  -d '{"nome":"Maria","nascimento":"1990-01-15","hora":"08:30","municipioId":3509502}'
```

Sem credencial, os capítulos **selados** (nome, poder de compra, evento, mesmo dia, céu) voltam só como `"status": "locked"`: nem são calculados. Para conferir o conteúdo completo, envie `-H "authorization: Bearer SEU_ADMIN_TOKEN"` (o do `apps/api/.dev.vars`).

Ferramentas do pacote `packages/data`:

```bash
npm run live-check -w @diazero/data   # confere as fontes AO VIVO (clima NASA, Wikidata)
npm run coverage   -w @diazero/data   # relatório de cobertura por década -> docs/cobertura.md
npm run bench      -w @diazero/data   # custo aproximado de CPU (limite gratuito: 10 ms por requisição)
npm run refresh:econ -w @diazero/data # atualiza dólar, salário mínimo e IPCA (todo mês)
```

Atrás de proxy (ambientes em nuvem), prefixe com `NODE_USE_ENV_PROXY=1`. Mais comandos de atualização em [docs/fontes-de-dados.md](docs/fontes-de-dados.md#como-atualizar-os-snapshots).

## Estrutura

```
apps/
  web/        Site (React + Vite + Tailwind). Gera arquivos estáticos.
  api/        API (Hono em Cloudflare Workers) + banco D1 (SQLite) + migrations.
packages/
  shared/     Fonte única de: marca, planos/preços, validação de dados, nomes de eventos.
  data/       Motor de dados do "dia do nascimento": astronomia, economia, nomes, clima, pessoas e eventos.
              Funções puras e testáveis; dados que mudam pouco ficam em src/data/*.json (snapshots).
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
| Regras de cobertura e textos "indisponível" de cada capítulo | `packages/data/src/` (um arquivo por assunto) |
| Fontes, licenças e crédito exibidos | `SOURCES` em `packages/data/src/chapter.ts` |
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
- [docs/fontes-de-dados.md](docs/fontes-de-dados.md) — fontes escolhidas, armadilhas encontradas, licenças pendentes e como atualizar os dados.
- [docs/cobertura.md](docs/cobertura.md) — para quantas pessoas, em cada década, cada capítulo mostra algo (gerado por script).
- [docs/etapa-1.md](docs/etapa-1.md) — o que foi entregue no motor de dados, como validar, riscos e próximos passos.
- [docs/etapa-0.md](docs/etapa-0.md) — o que foi entregue, como validar, próximos passos.
- [docs/checklist-pre-lancamento.md](docs/checklist-pre-lancamento.md) — o que falta antes de publicar.
