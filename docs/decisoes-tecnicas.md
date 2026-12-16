# Decisões técnicas

Registro das escolhas e do motivo. **Mudar uma destas decisões exige conversa** (regra do projeto: preservar o que foi estabelecido).

| # | Decisão | Motivo | Alternativa descartada |
|---|---|---|---|
| 1 | **Hospedar na Cloudflare** (Workers + D1) | Plano gratuito sem pausa por inatividade; estáticos ilimitados; serve site e API na mesma origem (sem CORS). | **Vercel Hobby**: [restrito a uso pessoal e não comercial](https://vercel.com/docs/limits/fair-use-guidelines). |
| 2 | **Site estático (Vite + React)**, sem renderização no servidor | O plano gratuito do Worker limita CPU a [10 ms por requisição](https://developers.cloudflare.com/workers/platform/limits); SSR pesado estoura. Arquivos estáticos não consomem esse limite. | Next.js com SSR no Worker. |
| 3 | **API mínima com Hono** | Leve, tipada, roda no Worker. | Express (não roda em Workers). |
| 4 | **D1 (SQLite)** | Relacional, gratuito, sem pausa; cabe o volume inicial (limites gratuitos do D1 existem: acompanhar). | Supabase (projeto gratuito pausa por inatividade). |
| 5 | **Pacote `shared`** com marca, preços e validação | Uma única fonte da verdade para site e API: o preço gravado no banco é calculado no servidor a partir do mesmo arquivo que o site exibe. | Duplicar constantes. |
| 6 | **Validação com Zod** nas duas pontas | Entrada nunca confiável; mesmo esquema no cliente e no servidor. | Validação manual. |
| 7 | **Sem contas e sem senha** | Menos atrito e menos dados pessoais. Acesso futuro por link mágico no e-mail. | Cadastro com senha. |
| 8 | **Analytics próprio, sem cookies e sem terceiros** | Privacidade (LGPD), sem banner de cookies. Respeita "Não rastrear"/GPC. | Google Analytics. |
| 9 | **IP nunca gravado**; só hash salgado para limitar abusos | Minimização de dados. | Guardar IP. |
| 10 | **Fontes servidas localmente** (`@fontsource`) | Sem requisição a terceiros (Google Fonts) = privacidade e velocidade. | Google Fonts. |
| 11 | **Certificado/cartão gerados no navegador** (Etapa 2+) | Custo zero de servidor; geração de imagem no servidor gratuito estoura CPU. | Renderização no servidor. |
| 12 | **Sem IA no MVP** | Custo, previsibilidade e risco de "alucinação". Entra só no pago (Fase 2), ancorada em dados. | IA em tudo. |
| 13 | **Preços guardados em centavos (inteiros)** | Evita erros de ponto flutuante. | `number` decimal. |
| 14 | **Marca ISOLADA em `brand.ts`** | Nome é provisório; trocar em um lugar só. O deploy recusa publicar sem contato/responsável/URL. | Nome espalhado pelo código. |
| 15 | **Motor de dados em pacote próprio (`@diazero/data`)**, funções puras com `fetch` injetável | Testável sem internet (respostas gravadas) e reaproveitável no navegador depois. | Lógica dentro das rotas da API. |
| 16 | **Dados que mudam pouco viram *snapshot* versionado** (dólar, salário, IPCA, nomes, municípios, efemérides) com script de atualização; só **clima** e **Wikidata por data exata** são consultados ao vivo | Site rápido, sem depender de terceiros nem de limites de uso, CPU mínima no Worker. | Chamar todas as fontes a cada visita. |
| 17 | **Open-Meteo descartado** | O plano gratuito é só não comercial e o histórico é pago. NASA POWER cobre 1981+ (licença a confirmar). | Open-Meteo. |
| 18 | **`POST /api/day`**, nunca `GET` | Nome e data de nascimento são dados pessoais: não podem ir para a URL (logs de acesso, histórico, cache). O nome digitado não é gravado nem devolvido. | `GET /api/day?nascimento=…`. |
| 19 | **Capítulo selado não é nem calculado sem credencial** (resposta traz só `{status: "locked"}`) | Não gasta fonte externa e não há o que vazar no navegador. Até a Etapa 3, só o `ADMIN_TOKEN` libera (conferência interna). | Calcular tudo e esconder na tela. |
| 20 | **"Indisponível com motivo" no lugar de número inventado**, e rótulo de qualidade em todo dado (oficial, calculado, estimado, colaborativo) | Regra do projeto: não simular. O usuário vê por que falta e de onde vem cada dado. | Preencher lacunas com aproximações silenciosas. |
| 21 | **Valores na moeda da época + tabela de conversão validada** | O BCB e o Ipeadata misturam moedas (Cr$, Cz$, NCz$, CR$, R$). A tabela foi conferida contra valores oficiais do salário mínimo. Antes de mai/1970 não mostramos valor na moeda da época. | Mostrar o número cru ou converter sem validar. |
| 22 | **Pessoas e eventos pelo Wikidata (CC0), por data exata**, com plano B de efemérides da Wikipédia rotulado como "outros anos" | Licença simples e consulta rápida. Sem plano B, quem nasceu depois de ~2005 ficaria sem o capítulo. | Só Wikipédia (CC BY-SA, lista cronológica). |
| 23 | **Índice de municípios e formatadores de fuso criados ao carregar o módulo** | Tira ~20 ms de CPU da primeira requisição de cada instância (limite gratuito: 10 ms). | Montar sob demanda. |
| 24 | **O nome digitado NÃO é enviado ao servidor** na experiência gratuita | O nome só serve para personalizar a tela e o cartão e para o capítulo pago "nome na década". Como o capítulo pago nem é calculado antes da compra, o servidor não precisa dele agora. Menos dado pessoal trafegando e menos texto a explicar na política de privacidade. | Enviar o nome e deixar o servidor ignorá-lo. |
| 25 | **Cartão para compartilhar desenhado no navegador (canvas)**; a cidade e a hora ficam fora dele | A imagem não passa por servidor (privacidade, custo zero). Cidade e hora identificam mais do que a data e o primeiro nome. | Gerar a imagem no servidor (custo de CPU e dado pessoal em trânsito). |
| 26 | **Capítulo trancado avisa quando não existe para a data** (`semDadosParaEstaData`) | Evita vender "R$ 100 de hoje" para quem nasceu antes de jul/1994 ou "nome na década" antes de 1930. A regra continua só no motor de dados (fonte única). | Repetir a regra no front-end; mostrar o capítulo como se existisse. |
| 27 | **Três eventos anônimos novos** (`day_generated`, `locked_click`, `card_shared`) | Medem o funil real (viu → descobriu o dia → tocou no trancado → compartilhou) para decidir o que cobrar, sem registrar data, cidade ou nome. Aparecem em `/api/admin/stats`. | Ferramenta de analytics de terceiros. |
| 28 | **Prévia navegável** (`npm run build:preview -w @diazero/web`): o mesmo front-end com o motor de dados rodando no navegador, sem servidor | Permite ver e testar a interface em qualquer lugar, sem instalar nada. É um build à parte e **nunca** o que vai para produção (o pacote do site normal não contém o motor local; conferido no build). Capítulos que dependem de internet aparecem "indisponíveis" com o motivo. | Capturas de tela estáticas; subir um servidor só para demonstração. |
| 29 | **Variante de deploy com os arquivos do site embutidos no Worker** (`wrangler.inline.jsonc`, `src/static.ts`), usada só para publicar a partir do ambiente em nuvem do Claude | O envio de arquivos estáticos da Cloudflare usa uma senha temporária que o proxy de credenciais do ambiente sobrescreve (erro 401). O resto (script, banco, segredos) funciona com o token de conta. Cada arquivo servido assim conta como uma requisição ao Worker (limite gratuito: 100 mil por dia); o deploy normal não tem esse custo. | Pedir ao usuário para publicar na máquina dele; guardar o token em variável de ambiente (menos seguro). |

## Segurança (resumo do que já existe)

- Cabeçalhos de segurança na API (`secureHeaders`) e nos estáticos (`_headers`), incluindo CSP restritiva (apenas a própria origem).
- Limite de requisições por IP (hash) e rota; corpo de requisição limitado (4 KB).
- Painel `/api/admin/*` protegido por token com comparação em tempo constante; **desativado** se o token não estiver configurado.
- Honeypot contra robôs; resposta idêntica para e-mail novo ou repetido (não revela quem já está na lista).
- CSV exportado neutraliza injeção de fórmulas em planilhas.
- Consentimento explícito (nunca pré-marcado) gravado com o texto exato e a data.
