# Fontes de dados — validação (Etapa 1)

Validado em **15/12/2026** chamando cada fonte de verdade. **Verificado** = testei a chamada e conferi o conteúdo. **Pendente** = licença ainda sem confirmação oficial (não use comercialmente sem resolver).

## Resumo das decisões

| Capítulo | Fonte escolhida | Cobertura verificada | Licença |
|---|---|---|---|
| Lua, dia da semana, planetas | Cálculo local (`astronomy-engine`) | Qualquer data | Sem dados de terceiros (biblioteca MIT) |
| Vida em números | Cálculo local | Qualquer data | — |
| Dólar | BCB SGS série 1 (diário) | **28/11/1984** em diante | ODbL (atribuição) |
| Salário mínimo (nominal e **real**) | IPEA `MTE12_SALMIN12` e `GAC12_SALMINRE12` | **jul/1940** em diante (mensal) | **Pendente** (indício de CC BY 2.5 BR) |
| Poder de compra (R$ de hoje) | IPEA `PRECOS12_IPCA12` (IPCA) | dez/1979 em diante | **Pendente** (IPCA é do IBGE) |
| Nome na década | IBGE Nomes v3 (Censo 2022), tabela pré-baixada | Décadas **1930–2020** | **Pendente** (portal em CC BY-ND 3.0 BR) |
| Clima | NASA POWER (reanálise MERRA-2) | **01/01/1981** em diante | **Pendente** (sem declaração explícita de uso comercial) |
| Nascidos no mesmo dia | Wikipedia (lista do dia) + Wikidata (popularidade) | Qualquer dia/mês | CC BY-SA (Wikipedia) e CC0 (Wikidata) |
| Evento marcante do dia | Wikidata (P585, data exata) | Só datas com evento notável | CC0 |
| Município → coordenadas | Malhas do IBGE (centro calculado por nós) | 5.570 municípios | **Pendente** (mesma do IBGE) |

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

## Pendências de licença (resolver antes de cobrar)

- **NASA POWER:** registro na AWS lista CC BY 4.0 / sem restrições, mas o catálogo do governo não traz licença e **não há frase sobre uso comercial**. Pedir confirmação a larc-power-project@mail.nasa.gov e **citar a fonte**.
- **IPEA (Ipeadata):** o portal indica CC BY 2.5 BR, mas não confirmei que cubra o Ipeadata, e várias séries vêm de terceiros (salário mínimo: Ministério da Economia; IGP-DI: FGV; IPCA: IBGE). Confirmar com o IPEA e citar as fontes originais.
- **IBGE:** o portal indica CC BY-ND 3.0 BR ("sem derivações"). Mostrar fatos (frequência e posição de um nome) com atribuição parece compatível, mas guardar tabela própria derivada merece confirmação com o IBGE.
- **BCB:** ODbL exige atribuição; "share-alike" atinge *bases derivadas* publicadas, não os certificados. Não publicar o extrato inteiro como base aberta.
- **Wikipedia:** atribuição (CC BY-SA) e **User-Agent identificável com contato** nas chamadas (política da Wikimedia). Definir o contato real antes de publicar.

## Regras do projeto para dados

1. Cada dado exibido mostra **fonte** e se é **medido**, **calculado** ou **estimado**.
2. Nunca inventar número para preencher lacuna: sem dado, o capítulo diz que não há.
3. Registrar aqui a licença de cada fonte **antes** de integrá-la.
