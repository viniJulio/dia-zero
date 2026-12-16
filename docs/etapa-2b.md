# Etapa 2b — Visual místico e novos capítulos

## Objetivo

Pedido do usuário depois de ver a demonstração: manter o design, mas **mais místico, com cores mais escuras, sem deixar de ser atraente**, e **mais informações do dia** — atores e artistas famosos, horóscopo e outras curiosidades.

## O que foi entregue

### Visual

- **Fundo contínuo** em todas as telas (sem faixas nem linhas separando as seções), a pedido do usuário.
- Tema **azul-noite com dourado e violeta**, campo de estrelas, roda do zodíaco na página inicial, lua dourada, ornamentos. Títulos em *Cormorant Garamond*, rótulos em *Cinzel*, texto em *Figtree* (todas **servidas pelo próprio site**, sem Google Fonts).
- Contraste conferido: todos os pares de cor passam do mínimo AA (4,5:1); o pior caso é 5,3:1. Os movimentos de fundo respeitam a opção "reduzir movimento" do sistema.
- **Cartão de compartilhar** redesenhado: moldura dourada, roda do zodíaco com a lua do dia e três fatos (Sol em signo, fase da lua, animal chinês). Continua **sem cidade e sem hora**.
- Imagem de compartilhamento (`og.png`), ícone do site e cor da barra do navegador no novo tema.

### Dados novos: famosos de 366 dias

O arquivo `packages/data/src/data/famosos.json` (1,4 MB) tem, para **cada dia do ano**, em média 39 pessoas do mundo e 12 brasileiras (mínimo 31 e 5), nascidas de 1700 a 2012, com as mais conhecidas de cada área (cinema e TV, música, esporte, política e história, letras e artes, ciência e ideias, outros). Fonte: Wikidata (CC0). Foi baixado em ~50 minutos, devagar, respeitando o limite do Wikidata. Depois do download, a **área de cada pessoa é ajustada pela descrição curta** ("ex-primeiro-ministro…", "cantora e atriz…"), que costuma dizer a ocupação principal e corrigiu ~1.600 casos em que contar ocupações errava. Os scripts são retomáveis e estão documentados em [fontes-de-dados.md](fontes-de-dados.md).

### Capítulos novos (gratuitos, todos calculados no servidor, sem rede e em menos de 1 ms)

| Capítulo | O que mostra | Calculado ou tradição? |
|---|---|---|
| **Seu signo e a sua Lua** | Signo do Sol (com grau), signo da Lua, elemento, modalidade, regente, dom e aprendizado. Se nasceu no dia da virada, diz **a que horas** o Sol mudou de signo e mostra os dois. Curiosidade: em que **constelação** o Sol estava de verdade (muda por causa da precessão dos equinócios). | Posições **calculadas** (astronomia); significado é **tradição e entretenimento**. |
| **Seu animal chinês** | Animal, elemento, polaridade, ano lunar e a data do Ano-Novo Chinês daquele ano (quem nasceu antes dele pertence ao animal do ano anterior). | Datas **calculadas**; significado é tradição. |
| **Seu número da vida** | Caminho de vida (1–9 e números mestres 11, 22 e 33), com a **conta passo a passo** para a pessoa conferir. | Aritmética; significado é tradição. |
| **Quem faz aniversário com você** | Até 5 pessoas conhecidas (cinema, música, esporte, um brasileiro, a mais famosa) e **quantas mais existem por área**, que ficam no capítulo completo. | Dados colaborativos do Wikidata. |
| **O Brasil no seu nascimento** | Presidente em exercício, geração (Boomer, X, Millennial, Z, Alpha) e quantas Copas do Mundo o Brasil já tinha ganhado, com a Copa mais próxima. | Dados colaborativos + faixas de geração do Pew Research Center. |

Os capítulos que já existiam (lua, vida em números, dólar, salário mínimo, clima) continuam. Os textos do site e a página inicial foram reescritos para o novo conteúdo.

### Capítulos pagos (continuam trancados, só mudou o que prometem)

- **Mapa astral completo**: ascendente e meio do céu (com hora e cidade), posição de todos os planetas, retrógrados, eclipse mais próximo, retorno de Saturno e próximo retorno de Júpiter.
- **Todos os famosos do seu dia**, por área; **nome na década**; **R$ 100 de hoje**; **o Brasil e o mundo naquele dia**; **certificado**.

## Sobre "horóscopo"

O site mostra o **perfil do signo do dia em que a pessoa nasceu**, não previsão do dia ("hoje vai ser…"). Escolha deliberada:

1. O produto é sobre a data de nascimento; previsão diária exigiria que a pessoa voltasse todo dia e virasse outro produto.
2. Previsão afirma algo sobre o futuro das pessoas sem base verificável. Os textos usam sempre "a tradição descreve…", sem previsão e sem conselho sobre saúde, dinheiro ou relacionamentos.

Se quiser um capítulo de previsão (por exemplo "o seu ano"), é uma decisão de produto a tomar.

## Como validar (checklist para você)

1. Abra a demonstração e teste **a sua data** e a de pessoas próximas: o **signo do Sol**, o **animal chinês** e o **número da vida** conferem com o que você já conhecia? E o **signo da Lua** (compare com um app astrológico de confiança)?
2. Teste um **dia de virada de signo** (ex.: 20/03 ou 22/12): o texto explica bem a dúvida?
3. Leia os textos dos signos: o tom é místico sem prometer nada? Algo soa sério demais, infantil, ou parece previsão?
4. Os **famosos** do seu dia são interessantes? Alguém que não deveria aparecer? (A lista é automática: veja "Limitações".)
5. O visual está **místico sem perder a legibilidade** no celular? A parte escura cansa a leitura?
6. O cartão de compartilhar é bonito o bastante para você postar?

## Verificação feita

- `npm run typecheck` e `npm test`: sem erros (shared 9, data 174 e api 13 testes). Novos testes: signo do Sol e da Lua (inclusive virada de signo e equinócio), constelação, signo chinês e a tabela do Ano-Novo Chinês conferida contra a regra astronômica (1899–2101), numerologia (números mestres), ascendente e meio do céu com conferência geométrica independente, retrógrados, eclipses, retorno de Saturno, presidentes, gerações, Copas e integridade do arquivo de famosos.
- Teste de ponta a ponta no navegador (Playwright), desktop e celular: formulário, resultado, cartão, lista de espera; sem erros de console.
- Worker local: o caminho real da API devolve os capítulos novos (resposta de ~9 KB; ~14,8 KB com os pagos; ~0,5 s incluindo o clima ao vivo da NASA). Pacote do Worker: ~0,9 MiB compactado (limite gratuito: 3 MiB).
- Conferência de contraste das cores do tema.

## Limitações e riscos (honestos)

1. **Texto de astrologia, signo chinês e numerologia é editorial, escrito por nós**. Não há comprovação científica e o site diz isso em cada cartão. Vale uma segunda pessoa revisar o tom antes de lançar.
2. **Famosos do dia são automáticos** (Wikidata): a área de cada pessoa é decidida por regra (a profissão mais frequente) e **pode errar nos casos de borda**; a ordem é pelo número de edições da Wikipédia (alcance, não mérito) e o site avisa. Pode haver omissões e alguém pode aparecer em área pouco óbvia.
3. **Datas e cargos do Wikidata** (presidentes interinos, mandatos curtos) podem ser aproximados. A final da Copa de 2002 foi corrigida para 30/06 (o Wikidata diz 29/06).
4. O **ano lunar chinês** usa uma tabela 1899–2101; três datas foram corrigidas à mão (1954, 2027, 2030) porque a lua nova cai a minutos da meia-noite. Para esses três anos, quem nasceu **no próprio dia** do Ano-Novo Chinês depende do fuso e da hora.
5. O **mapa astral (pago)** gasta ~14 ms de CPU por cálculo, acima do limite de 10 ms do plano gratuito do Cloudflare; os capítulos gratuitos gastam menos de 1 ms. Decidir antes da Etapa 3 (plano pago de US$ 5/mês, cálculo no navegador, ou passos de busca maiores).
6. "Idiomas" do Wikidata são **edições da Wikipédia (alcance)** e não mérito; o texto do site já diz "edições".
7. O capítulo pago "evento" ainda usa um arquivo de efemérides com **4 de 366 dias**: continua arriscado vender enquanto não for completado.

## Pendências desta etapa (dependem de você)

- Aprovar (ou pedir mudança em) os textos dos signos, do animal chinês e dos números.
- Decidir se haverá algum capítulo de **previsão** (hoje: não).
- As decisões da Etapa 3 continuam em aberto: CNPJ/MEI, provedor de pagamento, nome definitivo do produto.
