# Etapa 2 — Experiência gratuita

## Objetivo

Transformar o motor de dados (Etapa 1) em algo que uma pessoa usa: informar data, hora (opcional) e cidade, ver o resultado gratuito e entender o que há de pago, sem inventar nada.

## O que foi entregue

- **Página `/descobrir`** com o formulário: nome (opcional), data, hora (opcional) e cidade com **busca** (os 5.570 municípios; funciona com teclado; acentos não importam).
- **Resultado** com os capítulos gratuitos: lua (com desenho da fase vista do Brasil), vida em números, dólar, salário mínimo e clima. Cada cartão mostra a **fonte** (com link), o **rótulo de qualidade** (oficial, calculado, estimativa, colaborativo) e as observações. Se um dado não existe para a data, o cartão diz por quê, em vez de sumir.
- **"Tentar de novo"** nos capítulos que falharam por problema temporário da fonte.
- **Capítulos pagos trancados**: só aparece que existem e o que prometem. Quando a data de nascimento já exclui o capítulo ("R$ 100 de hoje" antes de jul/1994; "nome na década" antes de 1930), a tela diz que **não existe para aquela data** em vez de tentar vender.
- **Cartão para compartilhar** (imagem 1080×1350) desenhado no navegador, com botão de compartilhar (celular) e de baixar. Entram só: primeiro nome (se digitado), data, dia da semana, lua e até dois números. **Cidade e hora ficam de fora.**
- **Página inicial** atualizada: o botão principal agora é "Descubra o seu dia, de graça"; a lista de espera continua.
- **Política de Privacidade** atualizada com o que acontece quando alguém descobre o próprio dia.
- **Métricas anônimas novas** (`day_generated`, `locked_click`, `card_shared`) em `/api/admin/stats`.
- **Prévia navegável** do site inteiro numa página só (veja abaixo).

Telas em [docs/telas](telas): início, formulário, resultado de 1990 (desktop) e resultado de 1925 no celular (com capítulos que não existem para a data). As capturas foram atualizadas na [Etapa 2b](etapa-2b.md) (novo visual).

## Privacidade (o que mudou)

- O **nome não é enviado** ao servidor: só personaliza a tela e o cartão, no navegador.
- Data, cidade e hora vão no **corpo** de um `POST` (nunca na URL) e **não são gravadas**.
- O cartão é desenhado no navegador; a imagem não passa por servidor.
- Para o clima, o servidor consulta a NASA com data e coordenadas do **centro do município**.

## Como validar (checklist para você)

1. **Abra a prévia** (link na conversa). Teste a sua data de nascimento e a de pessoas de gerações diferentes (nascidos antes de 1970, nos anos 80, depois de 1994).
2. Confira de cabeça: dia da semana, fase da lua, salário mínimo da sua época.
3. No celular: o formulário é confortável? A busca de cidade aparece acima do teclado?
4. Leia os textos como um usuário: o que está claro? O que parece técnico demais? Os avisos de "indisponível" soam bem?
5. O capítulo trancado convence? O texto "A compra ainda não está aberta" frustra ou é honesto o bastante?
6. Rodando no seu computador (veja o README): `npm run dev` e abra `http://localhost:5173/descobrir`. Aí o **clima ao vivo** também funciona.

## Prévia: o que ela é e o que não é

`npm run build:preview -w @diazero/web` gera `apps/web/dist-preview/`, o mesmo front-end com o **motor de dados rodando no navegador**. Os cálculos (lua, dólar, salário, vida em números, municípios) são exatamente os do servidor. **Não funcionam na prévia**: clima e capítulos que consultam o Wikidata (aparecem "indisponíveis", com o motivo), cadastro na lista de espera (a prévia avisa e não envia nada), métricas e o botão de baixar imagem (o quadro da prévia bloqueia downloads).

## Verificação feita

- `npm run typecheck`: sem erros. `npm test`: 9 + 129 + 5 testes passando (novos: aviso de data nos capítulos trancados e modo sem fontes ao vivo).
- `npm run smoke` contra o Worker local: tudo certo.
- Teste de ponta a ponta no navegador (Playwright): validação do formulário, busca por teclado, que **o nome não vai no corpo do pedido**, que os dados pessoais não vão na URL, foco no título do resultado, botão "voltar" do navegador, rotas `/`, `/privacidade` e 404. Sem erros de console.
- A prévia foi aberta no visualizador real de páginas (com as mesmas restrições de segurança): sem erros.
- O pacote do site normal **não contém** o motor local da prévia (conferido no build).

## Limitações e riscos (honestos)

1. **O clima depende da NASA e pode demorar** até alguns segundos; o capítulo "Tentar de novo" cobre falhas, mas sem cache a experiência varia (cache por data fica para a Etapa 3).
2. **"Mesmo dia" e "evento" não aparecem no resultado gratuito** (são pagos); como o plano B de efemérides ainda está incompleto (Etapa 1), vender esses capítulos continua arriscado até completar o snapshot.
3. **A Lua é desenhada para o hemisfério sul.** Uma pequena parte do Norte do país (Roraima e partes de AM/AP) a vê espelhada.
4. **Acessibilidade foi pensada, não testada com leitor de tela** (rótulos, foco, combobox com ARIA, `aria-live`). Está na checklist.
5. **CPU do Cloudflare gratuito** ainda precisa ser medida no primeiro deploy (veja a Etapa 1).
6. **Os preços exibidos são de teste** e a compra não existe: o botão leva à lista de espera.

## Pendências desta etapa

- Nenhum item de código bloqueia a validação. Dependem de você: nome definitivo, o que fazer com "R$ 100" para quem nasceu antes de 1994, contato da Wikimedia e dados da marca (veja a checklist).

## Próxima etapa

**Etapa 3 — Cobrança:** pagamento por Pix (e cartão), liberar os capítulos pagos após a confirmação, PDF do certificado e cache por data das fontes ao vivo. **Antes**: preciso das suas decisões sobre CNPJ/MEI e provedor de pagamento (taxas e prazos), e do que vender primeiro.
