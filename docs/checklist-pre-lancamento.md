# Checklist de pré-lançamento

Marque cada item antes de publicar. `npm run deploy` já **bloqueia** a publicação enquanto os 3 primeiros campos de `packages/shared/src/brand.ts` estiverem vazios.

## Demonstração publicada

Endereço: https://dia-zero.diazero.workers.dev (veja [deploy.md](deploy.md)). Para o lançamento de verdade, trocar para domínio próprio, preencher a marca e usar `npm run deploy`.

## Se já publicou a demonstração (`npm run deploy:demo`)

- [ ] Antes do lançamento de verdade: preencher a marca abaixo e rodar `npm run deploy` (sem `DEMO_MODE`). Isso religa a lista de espera e troca os dados de exemplo pelos reais.
- [ ] Não divulgar o endereço da demonstração em redes sociais nem em anúncios.

## Obrigatórios (o deploy exige)

- [ ] `contactEmail` — e-mail real para pedidos de exclusão de dados (LGPD).
- [ ] `controllerName` — nome da pessoa ou empresa responsável pelos dados.
- [ ] `siteUrl` — endereço final do site, sem barra final (liga as tags de compartilhamento).

## Marca e jurídico

- [ ] Buscar o nome no **INPI** e verificar disponibilidade de domínio; trocar `BRAND.name` se necessário.
- [ ] Revisão da **Política de Privacidade** por advogado (o texto atual é um ponto de partida em linguagem simples).
- [ ] Conversar com **contador** sobre CNPJ/MEI antes da primeira cobrança.

## Dados e licenças (Etapa 1)

- [ ] **Definir o contato do app para a Wikimedia** e configurar `WIKIMEDIA_UA` no Worker (`wrangler secret put WIKIMEDIA_UA` ou variável) e ao rodar `refresh:efemerides`. Ex.: `NomeDoApp/1.0 (https://seu-site ou contato@seu-dominio)`.
- [ ] **Famosos do dia:** revisar uma amostra de dias (`npm run refresh:famosos -w @diazero/data -- 03-15` mostra um dia sem gravar) e decidir se alguma pessoa ou descrição não deve aparecer. A lista é automática (Wikidata); a classificação por área é por regra e pode errar em casos de borda. Há link de correção? (Wikidata é editável por qualquer pessoa.)
- [ ] **Textos de astrologia/signo chinês/numerologia:** reler o tom (tradição, entretenimento, sem previsão) e, se possível, uma segunda pessoa revisar. Texto sobre saúde, dinheiro ou relacionamentos **não deve existir**.
- [ ] Concluir o snapshot de efemérides (`npm run refresh:efemerides`, retomável) e conferir `diasCobertos` = 366.
- [ ] **NASA POWER:** pedir confirmação de uso comercial a larc-power-project@mail.nasa.gov (guardar a resposta) e manter o crédito na tela.
- [ ] **Ipeadata (IPEA):** confirmar a licença (indício de CC BY 2.5 BR) e citar as fontes originais (Ministério da Economia, Banco Central, IBGE).
- [ ] **IBGE:** confirmar que mostrar posição/frequência de nome e guardar a tabela derivada é compatível com a licença (CC BY-ND 3.0 BR).
- [ ] **Banco Central (ODbL):** manter a atribuição; não publicar o extrato inteiro como base aberta.
- [x] Exibir, em todo capítulo, a **fonte e o rótulo de qualidade** que a API já devolve (`sources`, `quality`, `notes`) — feito na Etapa 2.
- [ ] **Revisão jurídica da Política de Privacidade** atualizada na Etapa 2 (agora o servidor recebe data, cidade e hora para montar o dia; a NASA recebe data e coordenadas do centro da cidade). O texto afirma que nada disso é gravado: confirmar que a hospedagem (logs da Cloudflare, `observability`) realmente não registra o corpo dos pedidos antes de publicar.
- [ ] Testar **leitor de tela** (VoiceOver/TalkBack) no formulário e na busca de cidade, e o contraste dos textos sobre o fundo escuro.
- [ ] Combinar a **rotina de atualização mensal** dos dados (`refresh:econ`) e quem faz.
- [ ] **CPU dos capítulos pagos:** o mapa astral completo (retornos de Saturno e Júpiter, eclipses) gasta ~14 ms em Node, acima do limite gratuito de 10 ms por requisição. Antes da Etapa 3, escolher: plano pago (US$ 5/mês), calcular no navegador ou usar passos maiores na busca. Os capítulos gratuitos novos gastam < 1 ms.
- [ ] Medir o **CPU real** no Cloudflare depois do primeiro deploy (painel do Worker): a 1ª requisição de uma instância nova ficou perto do limite gratuito de 10 ms na medição local. Se passar, as saídas são o plano pago (US$ 5/mês) ou calcular a lua no navegador.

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
