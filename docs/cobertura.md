# Cobertura dos dados por década

> Gerado automaticamente por `npm run coverage -w @diazero/data` em **2026-12-15**. Não edite à mão: rode de novo.

Pergunta que este relatório responde: **de cada 100 pessoas nascidas em cada década, para quantas o capítulo mostra algo de verdade** (e não "indisponível")?

## 1. Capítulos calculados com dados locais (todas as datas de 1900 até hoje, uma a cada 7 dias)

| Década | lua | dolar | salario_minimo | poder_de_compra | nome |
|---|---|---|---|---|---|
| 1900s | 100% | 0% | 0% | 0% | 0% |
| 1910s | 100% | 0% | 0% | 0% | 0% |
| 1920s | 100% | 0% | 0% | 0% | 0% |
| 1930s | 100% | 0% | 0% | 0% | 100% |
| 1940s | 100% | 0% | 95% | 0% | 100% |
| 1950s | 100% | 0% | 100% | 0% | 100% |
| 1960s | 100% | 0% | 100% | 0% | 100% |
| 1970s | 100% | 96% | 100% | 0% | 100% |
| 1980s | 100% | 100% | 100% | 0% | 100% |
| 1990s | 100% | 100% | 100% | 55% | 100% |
| 2000s | 100% | 100% | 100% | 100% | 100% |
| 2010s | 100% | 100% | 100% | 100% | 100% |
| 2020s | 100% | 100% | 100% | 99% | 100% |

Leitura: `lua` e `vida_em_numeros` e `ceu` são cálculo astronômico (cobertura 100% em qualquer data). `nome` usa o nome "Maria" só para medir a cobertura de datas (o IBGE só tem nascidos a partir de 1930); a chance de o nome *estar no top 1.000* depende do nome.

## 2. Capítulos que dependem de fontes ao vivo (amostra sorteada: 6 datas por década, 78 no total)

Datas e cidades sorteadas com semente fixa (repetível). `ok` = mostrou conteúdo. Indisponível por falha temporária da fonte é contado à parte.

| Década | amostra | clima | mesmo_dia | evento | falhas temporárias |
|---|---|---|---|---|---|
| 1900s | 6 | 0% | 100% | 17% | 0 |
| 1910s | 6 | 0% | 100% | 17% | 0 |
| 1920s | 6 | 0% | 100% | 0% | 1 |
| 1930s | 6 | 0% | 100% | 50% | 1 |
| 1940s | 6 | 0% | 100% | 50% | 1 |
| 1950s | 6 | 0% | 67% | 33% | 4 |
| 1960s | 6 | 0% | 100% | 17% | 0 |
| 1970s | 6 | 0% | 100% | 50% | 0 |
| 1980s | 6 | 83% | 83% | 0% | 6 |
| 1990s | 6 | 100% | 100% | 67% | 0 |
| 2000s | 6 | 100% | 83% | 17% | 1 |
| 2010s | 6 | 100% | 0% | 83% | 0 |
| 2020s | 6 | 100% | 0% | 67% | 1 |
| **todas** | 78 | 37% | 79% | 36% | 15 |

Tempo para montar o dia completo (todas as fontes, em paralelo): mediana 2636 ms, 90% abaixo de 12252 ms, máximo 12257 ms.

## 3. Plano B de "mesmo dia" e "evento" (efemérides: mesmo dia e mês, em outros anos)

O snapshot de efemérides cobre **4 de 366 dias do ano**. Para quem nasceu num dia que ainda não está no snapshot, e não tem ninguém/nada com a data completa, o capítulo diz que não há. Os números da seção 2 já incluem esse plano B: com o snapshot completo, "mesmo_dia" e "evento" sobem para perto de 100% nas décadas recentes (comando para completar em docs/fontes-de-dados.md).

## Regras que explicam os buracos

- **dolar**: cotação diária desde 28/11/1984; de mai/1970 a nov/1984, média do mês (Ipeadata); antes de 15/05/1970 não mostramos.
- **salario_minimo**: série começa em jul/1940; antes de maio/1970 só mostramos o poder de compra.
- **poder_de_compra**: só a partir de jul/1994 (Plano Real). Antes, a inflação mensal passava de 20% e um cálculo por mês seria impreciso.
- **nome**: IBGE só cobre nascidos a partir de 1930; fora do top 1.000 da década mostramos "nome raro".
- **clima**: NASA POWER só tem dados diários a partir de 01/01/1981 e atrasa alguns dias.
- **mesmo_dia / evento**: dependem de o Wikidata ter pessoas/eventos com data exata e verbete em vários idiomas; quando não há, dizemos que não há.

