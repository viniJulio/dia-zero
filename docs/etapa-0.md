# Etapa 0 — Validação

## Objetivo

Descobrir, **antes de construir o motor de dados e a cobrança**, se há interesse real e qual faixa de preço faz sentido. Não vendemos nada e não simulamos funcionalidade: o site diz com todas as letras que está "em construção" e que os valores são "de teste".

## O que foi entregue

- **Site de pré-lançamento** (`apps/web`): página inicial (o que você vai descobrir, como vai funcionar, preços de teste, compromissos, perguntas frequentes), política de privacidade, página 404, responsivo (testado em 1280 px e 390 px).
- **Teste de preço A/B**: cada visitante recebe aleatoriamente a variante `a` ou `b` (preços em [produto.md](produto.md)) e vê sempre a mesma.
- **Lista de espera** com consentimento explícito (texto e data gravados), proteção contra robôs e limite de requisições.
- **Funil anônimo**: `view` → `plan_click` → `waitlist_open` → `waitlist_submit`, sem cookies e sem dados pessoais; respeita "Não rastrear".
- **Painel mínimo** (`/api/admin/stats` e `/api/admin/waitlist.csv`) protegido por token.
- **Prévia ilustrativa** do certificado: usa barras no lugar de números **de propósito**, para não exibir dados que ainda não existem.

## Como validar (checklist para você)

1. Rode o projeto conforme o [README](../README.md) e abra `http://localhost:5173/?v=a` e `?v=b`: os preços devem mudar.
2. Clique em "Tenho interesse" em um plano, cadastre um e-mail seu e confirme a mensagem de sucesso.
3. Rode `npm run smoke` e `npm test`: tudo deve passar.
4. Consulte `/api/admin/stats` e baixe o CSV: seu e-mail e o plano devem aparecer.
5. Leia os textos do site com olhos de visitante: **algo promete mais do que vamos entregar?** (ex.: algum capítulo cuja fonte talvez não validemos na Etapa 1). Se sim, ajuste em `apps/web/src/content.ts`.
6. Decida: o **nome** provisório "Dia Zero" serve ou quer outro?

## Como ler os números

- `byVariant.*.clickRate`: fração das sessões que clicaram em algum plano.
- `byVariant.*.submitRate`: fração das sessões que entraram na lista.
- `planInterest`: quantos e-mails por plano **e por preço**.
- ⚠️ **Amostras pequenas enganam.** Com poucas dezenas de visitas por variante, diferenças entre A e B são ruído. Só compare preços com volume razoável (algumas centenas de sessões por variante) e olhe a *tendência*, não um número isolado. A mesma pessoa pode contar em dias diferentes (a sessão renova diariamente).
- Interesse declarado **não é** venda: quem clica em "Tenho interesse" sem pagar tende a superestimar a demanda. Use como filtro, não como previsão de receita.

## O que NÃO foi feito (e por quê)

- **Deploy**: exige sua conta Cloudflare e o preenchimento de dados legais (ver [checklist](checklist-pre-lancamento.md)).
- **Envio de e-mail** aos inscritos: fica para a Etapa 4 (precisa de provedor e domínio).
- **Teste do fluxo gratuito do original** com dados fictícios: aguardando sua autorização.
- **Qualquer cálculo do "dia do nascimento"**: é a Etapa 1.

## Próxima etapa — 1. Motor de dados

Validar fonte por fonte (acesso, licença comercial, cobertura por década) e entregar uma API que, dada data + cidade, devolve os capítulos do dia com fonte e rótulo "medido/estimado". Começamos pelo que não depende de terceiros (lua e céu) e pelas fontes brasileiras abertas (Banco Central, IBGE). **Será necessário liberar hosts de rede na sessão** para testar as APIs.
