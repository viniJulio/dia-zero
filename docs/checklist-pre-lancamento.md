# Checklist de pré-lançamento

Marque cada item antes de publicar. `npm run deploy` já **bloqueia** a publicação enquanto os 3 primeiros campos de `packages/shared/src/brand.ts` estiverem vazios.

## Obrigatórios (o deploy exige)

- [ ] `contactEmail` — e-mail real para pedidos de exclusão de dados (LGPD).
- [ ] `controllerName` — nome da pessoa ou empresa responsável pelos dados.
- [ ] `siteUrl` — endereço final do site, sem barra final (liga as tags de compartilhamento).

## Marca e jurídico

- [ ] Buscar o nome no **INPI** e verificar disponibilidade de domínio; trocar `BRAND.name` se necessário.
- [ ] Revisão da **Política de Privacidade** por advogado (o texto atual é um ponto de partida em linguagem simples).
- [ ] Conversar com **contador** sobre CNPJ/MEI antes da primeira cobrança.

## Infraestrutura

- [ ] Conta Cloudflare criada; `wrangler d1 create dia-zero` e `database_id` colado em `apps/api/wrangler.jsonc`.
- [ ] Migrações aplicadas em produção (`npm run db:migrate:remote`).
- [ ] Segredos **fortes e diferentes dos de teste**: `ADMIN_TOKEN` e `HASH_SALT` (`wrangler secret put`).
- [ ] Conferir os limites gratuitos vigentes (Workers: 100 mil requisições/dia; D1: limites diários de leitura/escrita) e criar o hábito de olhar o uso.

## Qualidade

- [ ] Abrir o site publicado no celular e no computador; testar o cadastro de ponta a ponta.
- [ ] Colar o link no WhatsApp/Instagram e conferir a imagem de compartilhamento.
- [ ] Conferir `/api/admin/stats` após o primeiro cadastro real.
- [ ] Reler os textos: nada promete o que ainda não existe.

## Para a Etapa 4 (e-mails aos inscritos)

- [ ] Escolher provedor de e-mail transacional (plano gratuito) e configurar o domínio (SPF/DKIM).
- [ ] Definir como cada pessoa cancela o recebimento.
