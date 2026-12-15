# Etapa 1 — Motor de dados

## Objetivo

Provar, com fontes reais, **que conseguimos montar o "dia do nascimento" de um brasileiro sem inventar nada**, e descobrir **para quantas pessoas cada capítulo funciona** antes de construir a tela (Etapa 2) e a cobrança (Etapa 3).

Regra que guiou tudo: *nada de número inventado, nada simulado*. Quando falta dado, o capítulo diz "indisponível" e explica por quê.

## O que foi entregue

**Pacote `packages/data` (`@diazero/data`)** — o motor. Cada capítulo devolve o mesmo formato: conteúdo, **fonte** (com licença e texto de crédito), **qualidade** (`official`, `calculated`, `estimated`, `crowdsourced`) e **observações** em português para o usuário.

| Capítulo | Faixa de cobertura | Como é obtido |
|---|---|---|
| Lua, dia da semana | qualquer data | cálculo astronômico (fase, % iluminada, idade da lua; usa o fuso e o horário de verão **da época**) |
| Vida em números | qualquer data | cálculo (dias, semanas, voltas ao Sol, próximo aniversário; 29/02 tratado) |
| Mapa do céu *(selado)* | qualquer data | cálculo (Sol, Lua e 5 planetas, com a constelação **real**) |
| Dólar | mai/1970 em diante | dia a dia desde 28/11/1984; **média do mês** antes disso; valor na **moeda da época** |
| Salário mínimo | jul/1940 em diante | valor na moeda da época (de mai/1970) e **poder de compra em R$ de hoje** |
| Poder de compra *(selado)* | jul/1994 em diante | IPCA; antes do Plano Real a inflação era alta demais para um cálculo mensal honesto |
| Nome na década *(selado)* | nascidos de 1930 em diante | IBGE (Censo 2022): posição, pessoas e evolução por década |
| Clima | 1981 em diante | NASA POWER (estimativa de modelo; rotulado como tal) |
| Nascidos no mesmo dia *(selado)* | datas com gente notável + plano B | Wikidata por data exata; senão, aniversariantes do mesmo dia e mês em outros anos |
| Evento do dia *(selado)* | datas com evento notável + plano B | Wikidata por data exata; senão, efemérides do mesmo dia e mês |

**API** (`apps/api`):
- `GET /api/municipios?q=…` — busca de município sem acento (5.570 municípios).
- `POST /api/day` — monta o dia. **POST de propósito**: nome e data de nascimento não vão na URL. Nada é gravado, e o nome digitado não é devolvido. Os capítulos *selados* só são calculados com credencial (por ora, o `ADMIN_TOKEN`; a compra entra na Etapa 3). Sem credencial voltam só `{"status":"locked"}`.
- Limite de requisições por IP (hash salgado, o IP nunca é gravado).

**Ferramentas:** scripts de atualização dos dados, verificação ao vivo das fontes, relatório de cobertura e medidor de CPU (veja o [README](../README.md#experimentando-o-motor-de-dados-etapa-1)).

## Como validar (checklist para você)

1. `npm run typecheck && npm test` — tudo deve passar (o motor tem ~130 testes que **não usam internet**).
2. `npm run dev` e, em outro terminal, `npm run smoke` — cerca de 40 verificações da API de ponta a ponta.
3. Experimente com datas que você conhece (receita no README). Confira **de cabeça**: a lua do seu aniversário, o dia da semana, o salário mínimo da sua época.
4. Abra [cobertura.md](cobertura.md) e responda: **os buracos são aceitáveis para o seu público?** (veja "Riscos" abaixo.)
5. Leia os textos de "indisponível" que a API devolve (`reason`) com olhos de usuário: soam bem?
6. Resolva as **pendências de licença** da [checklist de pré-lançamento](checklist-pre-lancamento.md#dados-e-licenças-etapa-1) — principalmente o contato para a Wikimedia, que **só você pode definir**.

## Resultados da verificação

- Fontes testadas ao vivo (BCB, Ipeadata, IBGE, NASA POWER, Wikidata, Wikipédia) e **conferidas contra valores oficiais conhecidos** (ex.: salário mínimo de mai/1980 = Cr$ 4.149,60; jul/1994 = R$ 64,79; eclipses de 2017 e 2022 batem com a lua nova/cheia).
- A **tabela de moedas** (cruzeiro → cruzado → cruzado novo → cruzeiro → cruzeiro real → real) foi validada contra seis valores oficiais.
- **Dólar mensal × diário:** 500 meses comparados, diferença máxima de 0,84% (o script recusa gravar se passar de 2%).
- Cobertura medida por década em [cobertura.md](cobertura.md).

## Riscos e limitações (honestos)

1. **Quem nasceu antes de 1984 não tem a cotação *do dia* do dólar** (tem a média do mês, de 1970 em diante). Quem nasceu antes de 1970, não tem dólar. O salário mínimo cobre quem nasceu desde 1940.
2. **"Seus R$ 100 de hoje" só existe para nascidos a partir de jul/1994** (quem tem até ~32 anos). Para os mais velhos o capítulo pago fica indisponível e **aponta para o poder de compra do salário mínimo** (gratuito). Isso afeta a promessa do plano: vale decidir se esse capítulo deve ser vendido só como "para quem nasceu depois do Real" ou ganhar uma versão para a era da inflação alta.
3. **Clima só de 1981 em diante** (e é estimativa). Quem nasceu antes vê o aviso.
4. **"Nascidos no mesmo dia" e "evento" dependem de a Wikipédia/Wikidata ter conteúdo.** Para quem nasceu depois de ~2005 quase nunca há alguém famoso *na data exata*: por isso existe o plano B (mesmo dia e mês, em outros anos), rotulado como tal. **O snapshot do plano B ainda está incompleto** (veja "Pendências") e, sem ele, esses dois capítulos ficam indisponíveis nos dias que faltam.
5. **CPU no plano gratuito do Cloudflare (10 ms por requisição):** medi ~0,5 ms por requisição já aquecida e ~12 ms na **primeira** de uma instância nova (em Node, não no Cloudflare). Pode ficar no limite; precisa ser medido depois do primeiro deploy (checklist). Saídas: plano pago (US$ 5/mês) ou calcular a lua no navegador.
6. **O Wikidata ao vivo varia de 0,3 s a vários segundos** e pode falhar; isso nunca derruba a página (o capítulo vira "indisponível, tente de novo"), mas deve ser cacheado por data na Etapa 3, porque o conteúdo é o mesmo para todo mundo. **Na última amostra ao vivo (78 datas), 15 consultas falharam por demora/limite da fonte** (todas as décadas, mais nos anos 1980 e 1950) e o dia completo levou mediana de 2,6 s e 90% abaixo de 12 s. Ou seja: hoje, sem cache e sem o snapshot completo, "mesmo dia" e "evento" não são confiáveis o bastante para vender. Os números "79% / 36%" de [cobertura.md](cobertura.md) são esse retrato, não o resultado final esperado.
7. **Fusos:** poucos municípios do oeste do Amazonas usam o horário do Acre; tratamos todo o estado como Manaus. Só afeta quem informar a hora do nascimento perto da virada do dia.
8. **Um município (Boa Esperança do Norte, MT) fica fora da busca** porque o IBGE ainda não o incluiu na malha de contornos.
9. **Licenças pendentes** (NASA, Ipeadata, IBGE): lista completa em [fontes-de-dados.md](fontes-de-dados.md#pendências-de-licença-resolver-antes-de-cobrar). **Não cobre nada antes de resolvê-las.**

## Pendências desta etapa

- **Concluir o snapshot de efemérides** (plano B). O limite de pedidos da Wikimedia para clientes anônimos deixou o download em ~1 dia a cada 2 minutos neste ambiente, então não completei os 366 dias aqui. O script é **retomável** e guarda o que já foi baixado: rode na sua máquina, com o contato definido, e deve levar poucos minutos:
  ```bash
  WIKIMEDIA_UA="NomeDoApp/1.0 (seu-email-ou-site)" npm run refresh:efemerides -w @diazero/data
  ```
  Depois confira `diasCobertos: 366` em `packages/data/src/data/efemerides.json` e rode `npm test` e `npm run coverage -w @diazero/data`.
- Mostrar fonte, qualidade e observações na tela (Etapa 2).
- Cache por data das consultas ao Wikidata (Etapa 3).

## Decisões desta etapa

Registradas em [decisoes-tecnicas.md](decisoes-tecnicas.md) (itens 15 a 23). Em resumo: motor em pacote próprio e testável sem internet; dados que mudam pouco viram *snapshot* versionado; só clima e Wikidata ao vivo; Open-Meteo descartado; `POST` para dados pessoais; capítulos selados nem são calculados sem credencial; "indisponível com motivo" no lugar de número inventado.

## Próxima etapa

**Etapa 2 — Experiência gratuita:** formulário (nome, data, hora opcional, cidade com busca), tela de resultado com os capítulos gratuitos e os selados "trancados", fonte e rótulo de qualidade em cada dado, cartão para compartilhar gerado no navegador.
Antes de começar, preciso das suas respostas às decisões abertas (nome definitivo, tratamento do capítulo "R$ 100" para quem nasceu antes de 1994, e o contato da Wikimedia).
