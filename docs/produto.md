# Produto — diagnóstico, conceito e plano

Legenda: **[Confirmado]** = visto no site original em 15/12/2026 · **[Hipótese]** = a validar · **[Decisão]** = escolha nossa.

## 1. A ideia original (BornHere)

**[Confirmado]** Uma "máquina do tempo" do dia do nascimento. A pessoa informa nome, data e cidade (hora opcional) e recebe um "Certificado de Chegada" com lua e céu, clima, a música nº 1, o preço de coisas do dia a dia e "sua vida em números". Há modo "presente para alguém".

**[Confirmado]** Escada de preços (em dólar): grátis → US$ 2,99 (capítulos extras) → US$ 6,99 (certificado + história escrita) → US$ 6,99 presente (envio agendado por e-mail; filme opcional +US$ 7) → US$ 19,99 (filme + livreto) → quadro com mapa estelar a partir de US$ 119. Sem conta nem assinatura (acesso por link no e-mail), reembolso de 14 dias, pagamentos via Stripe e Paddle, 15 idiomas, página "Comparar dois aniversários".

**[Confirmado]** Os Termos dizem que usam clima histórico, tabela Billboard, arquivos de notícias e astronomia calculada, e que rotulam o que é estimativa.

**[Hipótese]** Dados centrados nos EUA (a página de presente cita "US #1 song"); preço em dólar sem Pix evidente; compra única com pouca recorrência.

**Não verificado:** o conteúdo real do resultado gratuito (exige completar o questionário), a qualidade dos dados e o desempenho.

## 2. Nosso produto

**[Decisão]** Mercado inicial: **Brasil** — português, reais, Pix. Nome provisório "Dia Zero" (checar INPI e domínio antes de lançar).

**Proposta de valor:** o dossiê do dia em que alguém nasceu, com dados brasileiros, fonte à vista e opção de presentear pelo WhatsApp.

**Público:** adultos curiosos que compartilham em redes; quem compra presente (pais e avós de recém-nascidos, casais, filhos que presenteiam pais).

**Diferenciais:** (1) Brasil de verdade — salário mínimo e dólar do dia, inflação, nome na década, fatos brasileiros; (2) presente pensado para WhatsApp; (3) Pacote Família; (4) transparência — cada dado mostra fonte e se é medido ou estimado.

**Grátis (atrai e viraliza):** lua e dia da semana, clima estimado, dólar e salário mínimo do dia, vida em números, cartão de compartilhamento.
**Pago ("capítulos selados"):** nome na década, R$ 100 corrigidos pela inflação, Brasil e mundo no dia, famosos do mesmo dia, mapa do céu (astronomia, sem horóscopo), certificado em PDF e história escrita.

## 3. Preços — hipóteses em teste (Etapa 0)

| Plano | Variante A | Variante B |
|---|---|---|
| Dia Completo | R$ 9,90 | R$ 14,90 |
| Lembrança | R$ 19,90 | R$ 24,90 |
| Presente | R$ 24,90 | R$ 29,90 |
| Família | R$ 39,90 | R$ 49,90 |

Pagamento único, sem assinatura (a compra é pontual; recorrência vem de datas sazonais e de presentes, não de mensalidade).

## 4. Funcionalidades por fase

| Fase | Itens |
|---|---|
| **MVP** | Questionário · resultado gratuito · cartão de compartilhamento · capítulos pagos · checkout Pix e cartão · acesso por link no e-mail · certificado PDF · presente via link · painel admin · páginas legais · analytics sem cookies |
| **Fase 2** | Presente agendado por e-mail · comparar dois dias · Pacote Família · texto narrativo com IA (só no pago) · páginas de SEO por data · inglês e espanhol |
| **Fase 3** | Pôster impresso sob demanda · parcerias (fotógrafos, maternidades) · filme curto (só com demanda comprovada) |

## 5. Inteligência artificial — decisão

- **MVP sem IA:** textos por modelos fixos (auditável, custo zero).
- **Fase 2, só no plano pago:** texto narrativo "a história do seu dia", ancorado em dados verificados e com cache; custo estimado em centavos por dossiê (confirmar na tabela de preços vigente).
- **Descartado:** chatbot de suporte, vídeo gerado, curadoria por IA (resolve-se com regras).

## 6. Riscos principais

1. **Licença dos dados** (maior risco) — ver [fontes-de-dados.md](fontes-de-dados.md).
2. **Hospedagem** — Vercel Hobby é só uso não comercial.
3. **Precisão** — clima antigo é reanálise modelada: sempre rotular "estimado".
4. **Barreira baixa** — fácil de copiar; diferencial = localização, qualidade, marca, canal de presentes.
5. **Formalização** — cobrar de forma recorrente provavelmente exige CNPJ/MEI (confirmar com contador).
6. **LGPD** — data e cidade de nascimento de terceiros e de bebês.
7. **Compra pontual** — depende de tráfego contínuo e sazonalidade.

## 7. Custos

R$ 0 de custo fixo no início (planos gratuitos). Domínio é opcional para validar. Por venda: taxa do meio de pagamento (Pix ≈ 1%, cartão ≈ 3–4% + fixo; **confirmar nas páginas oficiais**). Formalização (CNPJ/MEI) **não** é custo zero.
