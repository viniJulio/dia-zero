# Publicar o site (Cloudflare, plano gratuito)

O site e a API rodam juntos num único Worker da Cloudflare, com o banco D1. Tudo cabe no plano gratuito: o pacote tem ~410 KiB compactado (limite: 3 MiB).

## Duas formas de publicar

- **Demonstração** (`npm run deploy:demo`): publica já, **sem** os dados legais reais. A página de privacidade mostra valores de **exemplo** (claramente marcados), o **cadastro de e-mail fica desligado** (no site e no servidor, `DEMO_MODE=1`), o site pede aos buscadores para **não indexar** e uma faixa no topo avisa que é demonstração. Serve para mostrar o produto a outras pessoas e validar. Não use para divulgar publicamente nem para coletar nada.
- **Lançamento** (`npm run deploy`): exige `contactEmail`, `controllerName` e `siteUrl` reais em `packages/shared/src/brand.ts` e liga a lista de espera. A trava continua valendo.

## O que é preciso (uma vez)

1. **Conta gratuita na Cloudflare** — https://dash.cloudflare.com/sign-up (não pede cartão).
2. **Token de API**: no painel, *Manage Account → Account API Tokens → Create Token*, modelo **"Edit Cloudflare Workers"**. Depois de escolher o modelo, **adicione a permissão** *Account → D1 → Edit*. Em *Account Resources*, escolha a sua conta. Copie o token (aparece uma vez só).
3. *(só para o lançamento)* **Dados legais da página de privacidade** em `packages/shared/src/brand.ts`: `controllerName` (quem responde pelos dados) e `contactEmail` (e-mail público para pedidos de exclusão, LGPD). O deploy **recusa** publicar sem eles. O `siteUrl` é o endereço do site; no primeiro deploy é o endereço `*.workers.dev` que a Cloudflare dá.

## Passo a passo (na sua máquina)

```bash
npm install
export CLOUDFLARE_API_TOKEN="seu-token"
npx wrangler d1 create dia-zero                 # copie o database_id para apps/api/wrangler.jsonc
npm run db:migrate:remote                       # cria as tabelas no banco de produção
printf '%s' "$(openssl rand -hex 32)" | npx wrangler secret put HASH_SALT   -c apps/api/wrangler.jsonc
printf '%s' "$(openssl rand -hex 32)" | npx wrangler secret put ADMIN_TOKEN -c apps/api/wrangler.jsonc   # guarde este valor: abre o painel /api/admin
npm run deploy:demo                             # demonstração (sem dados legais reais, sem coletar e-mail)
# ou, no lançamento, com a marca preenchida:
# npm run deploy                                # confere a marca, constrói e publica
```

## Depois de publicar (conferir)

- Abra o endereço, faça `/descobrir` com uma data qualquer e confira se o **clima** aparece.
- **Medir CPU**: no painel do Worker (*Observability*), veja se alguma requisição estourou os 10 ms do plano gratuito. A 1ª requisição de uma instância nova ficou perto do limite na medição local. Se estourar: plano pago (US$ 5/mês) ou calcular a lua no navegador.
- Confirmar que os registros da Cloudflare não guardam o corpo dos pedidos (a Política de Privacidade afirma que data, cidade e hora não são gravadas).
- Painel: `GET /api/admin/stats` com o cabeçalho `Authorization: Bearer <ADMIN_TOKEN>`.
