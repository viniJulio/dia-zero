# Fontes de dados (Etapa 1)

Validado em **15/12/2026** chamando cada fonte de verdade. **Verificado** = testei a chamada e conferi o conteúdo. **Pendente** = licença ainda sem confirmação oficial (não use comercialmente sem resolver).

## Resumo das decisões

Cada capítulo tem uma regra de cobertura. Quando a data de nascimento está fora dela, o capítulo diz que não há dado (não inventa).

| Capítulo | Fonte escolhida | Cobertura verificada | Licença |
|---|---|---|---|
| Lua, dia da semana, mapa do céu | Cálculo local (`astronomy-engine`) | Qualquer data | Sem dados de terceiros (biblioteca MIT) |
| Vida em números | Cálculo local | Qualquer data | — |
| **Signo (Sol e Lua), ascendente e meio do céu** | Cálculo local (`astronomy-engine`) + textos próprios | Qualquer data (ascendente só com hora e cidade) | Cálculo: biblioteca MIT · textos: autoria própria (tradição, sem comprovação científica) |
| **Signo chinês** | Datas do Ano-Novo Chinês calculadas das luas novas (tabela 1899–2101) + textos próprios | Qualquer data de 1900 em diante | Autoria própria |
| **Número da vida (numerologia)** | Redução de dígitos (aritmética) + textos próprios | Qualquer data | Autoria própria |
| **Quem faz aniversário com você** | Wikidata (**snapshot** de 366 dias, por área) | Qualquer dia e mês (pessoas nascidas de 1700 a 2012) | CC0 |
| **Época: presidente, geração, Copas do Mundo** | Wikidata (**snapshot**: presidentes e Copas) + faixas de geração do Pew Research Center | Presidentes de 1889 em diante; Copas de 1930 em diante; gerações por ano | CC0 (Wikidata) · faixas de geração: fato publicado, citado |
| Dólar | BCB SGS série 1 (diário, **snapshot**) + média mensal do Ipeadata (`BM12_ERV12`) antes de 1984 | Diário: **28/11/1984** em diante. Média do mês: **mai/1970** a nov/1984 | ODbL (BCB) · Ipeadata **pendente** |
| Salário mínimo (nominal e **real**) | IPEA `MTE12_SALMIN12` e `GAC12_SALMINRE12` (**snapshot**) | **jul/1940** em diante (mensal); na moeda da época a partir de mai/1970 | **Pendente** (indício de CC BY 2.5 BR) |
| Poder de compra (R$ de hoje) | IPEA `PRECOS12_IPCA12` (IPCA, **snapshot**) | **jul/1994** em diante (Plano Real) | **Pendente** (IPCA é do IBGE) |
| Nome na década | IBGE Nomes v3 (Censo 2022), top 1.000 por década (**snapshot**) | Nascidos de **1930** em diante | **Pendente** (portal em CC BY-ND 3.0 BR) |
| Clima | NASA POWER (reanálise MERRA-2), **ao vivo** | **01/01/1981** em diante, até ~4 dias atrás | **Pendente** (sem declaração explícita de uso comercial) |
| Nascidos no mesmo dia (pago) | Wikidata, data exata, **ao vivo** (CC0). Plano B: o snapshot de famosos (mesmo dia e mês, outros anos) | Datas completas; plano B para qualquer dia/mês | CC0 |
| Evento marcante do dia (pago) | Wikidata, data exata (P585/P580), **ao vivo**. Plano B: efemérides da Wikipédia (**snapshot**, ainda incompleto: 4 de 366 dias) | Datas com evento notável; plano B para qualquer dia/mês | CC0 · CC BY-SA |
| Município → coordenadas | **Sede** do município (Wikidata, ligada ao código IBGE); se faltar, centroide da malha do IBGE (**snapshot**) | 5.570 municípios (1 de 5.571 do IBGE fica de fora: ainda não está na malha do Censo 2022) | CC0 (Wikidata) · IBGE **pendente** |

**Descartado:** Open-Meteo — o plano gratuito é [só não comercial](https://open-meteo.com/en/terms), recusou nossa chamada com *429 (limite diário)*, e o histórico exige plano pago (a partir de ~US$ 29–99/mês, a confirmar).

## Armadilhas encontradas (e como tratamos)

1. **O dólar do BCB vem na moeda da época, sem conversão.** Em 1994 vai de 331,22 a 0,846 no mesmo ano. Mostrar cru seria erro grave.
   Verificado com dados reais — trocas de moeda e fator para reais de hoje:

   | A partir de | Moeda | Dividir por | Evidência |
   |---|---|---|---|
   | 1994-07-01 | Real (R$) | 1 | dólar 2.750,00 → 1,00 |
   | 1993-08-01 | Cruzeiro real (CR$) | 2.750 | 71.153 → 72,07 (÷1000) |
   | 1990-03-16 | Cruzeiro (Cr$) | 2.750.000 | 1:1 com o cruzado novo |
   | 1989-01-16 | Cruzado novo (NCz$) | 2.750.000 | 859,25 → 1,00 (÷1000) |
   | 1986-02-28 | Cruzado (Cz$) | 2.750.000.000 | 13.750 → 13,84 (÷1000) |
   | 1970-05-15 | Cruzeiro (Cr$) | 2.750.000.000.000 | ver validação abaixo |

   **Validação da tabela contra valores oficiais do salário mínimo** (IPEA × fator = valor da época): mai/1980 → Cr$ 4.149,60 ✓ · jan/1985 → Cr$ 166.560,00 ✓ · mar/1986 → Cz$ 804,00 ✓ · mar/1990 → Cr$ 3.674,06 ✓ (igual ao BCB) · jun/1994 → CR$ 147.627,08 ✓ (igual ao BCB) · jul/1994 → R$ 64,79 ✓.
   Antes de 1970-05-15 **não exibimos** o valor na moeda da época (só o valor real), pois não validamos essa faixa.

2. **O salário mínimo do BCB (SGS 1619) só começa em fev/1990.** O IPEA cobre desde jul/1940 e já traz a série **real** (a preços do último mês), que é exatamente o número que o produto quer mostrar.
3. **NASA POWER devolve `-999` para "sem dado"** (os 2 dias mais recentes sempre). Nunca pode chegar à tela; tratamos como ausente.
4. **Não existe dado de clima confiável antes de 1981 nas fontes gratuitas.** Para quem nasceu antes, o capítulo diz que não há dado — não inventamos.
5. **Dólar em fim de semana/feriado:** usamos o último dia útil anterior e **rotulamos** ("cotação de DD/MM").
6. **IBGE v3 só pagina de 30 em 30 e não busca por nome.** Solução: baixamos uma vez o ranking das 1.000 primeiras posições de cada década e guardamos no repositório (com script de atualização). Nome fora do top 1.000 → "nome raro na sua década", sem inventar posição.
7. **Wikipedia lista os nascidos em ordem cronológica, não de relevância** (jogadores adolescentes vêm antes de quem é mundialmente conhecido). Ordenamos pelo número de idiomas da Wikipédia (*sitelinks*, via Wikidata).
8. **Wikidata:** uma consulta "varrendo" todas as datas estoura os 60 s do serviço. Consultas por data exata são rápidas (~1 s). Para datas comuns, os resultados têm ruído (partidas esportivas com 0–1 *sitelinks*): só mostramos evento se tiver relevância mínima; senão dizemos que não achamos evento marcante.
9. **Fonte "estimada" ≠ "medida":** clima é reanálise (modelo, ~50 km) → sempre "estimativa".
10. **Dólar antes de nov/1984:** o BCB não tem série diária. A **média mensal** do Ipeadata (`BM12_ERV12`, de mai/1970) foi **validada** contra a média das cotações diárias do BCB em 500 meses de 1985 em diante: diferença mediana 0,00% e máxima 0,84% (a validação roda a cada atualização do snapshot e o script **recusa gravar** se passar de 2%). Mostramos como "média do mês", nunca como cotação do dia.
11. **Wikidata guarda "só o ano" ou "só o mês" como dia 1.** Uma consulta pela data exata de 01/01 traria todo mundo cuja data só se sabe o ano (e "Segundo milênio", "Jogos Olímpicos de 2000"…). No dia 1 de cada mês exigimos precisão de dia (mais lento, ~3 s); nos demais dias a consulta simples já é exata (<1 s). Também exigimos "ser humano" (P31 = Q5) para não trazer personagens fictícios.
12. **Eventos do Wikidata têm ruído:** décadas, anos, páginas de data ("20 de maio de 2012"), listas, categorias, estreias de séries/filmes/álbuns/jogos. Excluímos por classe (na consulta) e por padrão de nome (no código). Moedas só contam na lista do Brasil (o Real é um acontecimento para quem nasceu em 01/07/1994; "som usbeque" não é).
13. **A Wikipédia limita pedidos anônimos** (HTTP 429 com `retry-after`, de 2 a 47 s neste ambiente). Por isso o plano B (efemérides) é um **snapshot** gerado por script retomável, e não uma chamada por usuário. Quem roda o script deve **identificar o app e dar um contato** no User-Agent (`WIKIMEDIA_UA`): é a regra da Wikimedia e melhora o limite.
14. **No feed "Neste dia", a página linkada nem sempre é o assunto** ("Croácia" para "Croácia adota o euro"). Em eventos mostramos a **frase** do feed; a página só serve de link e de medida de alcance. Para separar "Brasil" de "mundo" olhamos o país (P17) e a cidadania (P27) da página e se a frase menciona o Brasil.
15. **Centro do município ≠ cidade.** O centroide da área de Manaus fica a ~55 km da cidade (outra célula do modelo de clima). Usamos a **sede** (coordenada do Wikidata); o centroide só entra como reserva (1 caso em 5.570).
16. **Município novo sem contorno:** Boa Esperança do Norte (MT) já está na lista de nomes do IBGE mas não na malha do Censo 2022. Fica de fora da busca (não inventamos coordenada); quem nasceu lá pode escolher o município de origem (Sorriso).
17. **`percent` da API de nomes do IBGE é a parcela da população TOTAL do Censo, não da década.** Não guardamos para ninguém usar errado ("1 em cada N"). A frequência é de **pessoas vivas em 2022** nascidas na década: quem morreu não entra.

## Pendências de licença (resolver antes de cobrar)

- **NASA POWER:** registro na AWS lista CC BY 4.0 / sem restrições, mas o catálogo do governo não traz licença e **não há frase sobre uso comercial**. Pedir confirmação a larc-power-project@mail.nasa.gov e **citar a fonte**.
- **IPEA (Ipeadata):** o portal indica CC BY 2.5 BR, mas não confirmei que cubra o Ipeadata, e várias séries vêm de terceiros (salário mínimo: Ministério da Economia; IGP-DI: FGV; IPCA: IBGE). Confirmar com o IPEA e citar as fontes originais.
- **IBGE:** o portal indica CC BY-ND 3.0 BR ("sem derivações"). Mostrar fatos (frequência e posição de um nome) com atribuição parece compatível, mas guardar tabela própria derivada merece confirmação com o IBGE.
- **BCB:** ODbL exige atribuição; "share-alike" atinge *bases derivadas* publicadas, não os certificados. Não publicar o extrato inteiro como base aberta.
- **Wikipédia/Wikidata:** atribuição (CC BY-SA para o texto da Wikipédia; CC0 para o Wikidata) e **User-Agent identificável com contato** (política da Wikimedia). **Você precisa definir o contato real** (variável `WIKIMEDIA_UA` no Worker e ao rodar `refresh:efemerides`). Enquanto isso usamos um identificador genérico, sem dado pessoal.

## Como atualizar os snapshots

Os dados que mudam devagar ficam **dentro do repositório** (`packages/data/src/data/*.json`) e são atualizados por scripts. Em produção não há chamada a essas fontes: o site fica rápido, não depende de terceiros e não esbarra em limites de uso.

| Dado | Comando (na raiz) | Quando | Duração |
|---|---|---|---|
| Dólar (BCB + Ipeadata mensal), salário mínimo, IPCA | `NODE_USE_ENV_PROXY=1 npm run refresh:econ -w @diazero/data` | todo mês (as séries são mensais) | ~20 s |
| Nomes (IBGE, top 1.000 por década) | `npm run refresh:nomes -w @diazero/data` | quando o IBGE publicar novo censo | ~3 min |
| Municípios (IBGE + Wikidata) | `npm run refresh:municipios -w @diazero/data` | raramente (criação de municípios) | ~2 min |
| Famosos do dia (Wikidata; por dia: top do mundo + top do Brasil, com área) | `NODE_USE_ENV_PROXY=1 npm run refresh:famosos -w @diazero/data` (opções: `FAMOSOS_DE`, `FAMOSOS_ATE`, `FAMOSOS_ARQUIVO` para dividir o trabalho; `-- 03-15` mostra um dia sem gravar) | quase nunca (as biografias mudam pouco) | ~1 min por dia (366 dias); **retomável**; respeita o limite do Wikidata (espera e tenta de novo em 429) |
| Presidentes e Copas do Mundo (Wikidata) | `NODE_USE_ENV_PROXY=1 npm run refresh:epoca -w @diazero/data` | a cada eleição / Copa | ~10 s |
| Efemérides (Wikipédia + Wikidata) | `WIKIMEDIA_UA="App/1.0 (contato)" npm run refresh:efemerides -w @diazero/data` | quase nunca (o conteúdo muda pouco) | depende do limite da Wikimedia; **retomável** |

`NODE_USE_ENV_PROXY=1` só é necessário atrás de proxy (como no ambiente em nuvem). Depois de atualizar, rode `npm test`: os testes de integridade recusam arquivo vazio, quebrado ou fora de ordem.

Verificação ao vivo das fontes que **não** são snapshot (clima e Wikidata): `npm run live-check -w @diazero/data`.
Cobertura por década: `npm run coverage -w @diazero/data` (gera [cobertura.md](cobertura.md)).

## Astrologia, signo chinês e numerologia: como tratamos

São **tradição e entretenimento**, sem comprovação científica, e o site diz isso em cada cartão (selo "Cálculo + tradição" e nota de rodapé). Separamos sempre duas coisas:

- **O que é calculado** (verificável): a posição do Sol e da Lua na eclíptica, o signo que ela determina (inclusive o horário da troca de signo nos dias de virada), o ascendente e o meio do céu, retrogradações, eclipses, retornos de Saturno e Júpiter, as datas do Ano-Novo Chinês e a redução numerológica.
- **O que é texto** (editorial próprio): o significado de cada signo, animal, elemento e número. Escrito por nós, em linguagem de tradição ("a tradição descreve…"), **sem previsões, sem promessas e sem aconselhamento** (saúde, dinheiro, relacionamento).
- Curiosidade verificável: o Sol de quem nasceu em certa data pode estar **numa constelação diferente do signo** (precessão dos equinócios). Mostramos isso como fato astronômico.

## Regras do projeto para dados

1. Cada dado exibido mostra **fonte** e se é **medido**, **calculado** ou **estimado**.
2. Nunca inventar número para preencher lacuna: sem dado, o capítulo diz que não há.
3. Registrar aqui a licença de cada fonte **antes** de integrá-la.
