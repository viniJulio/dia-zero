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

## Segurança (resumo do que já existe)

- Cabeçalhos de segurança na API (`secureHeaders`) e nos estáticos (`_headers`), incluindo CSP restritiva (apenas a própria origem).
- Limite de requisições por IP (hash) e rota; corpo de requisição limitado (4 KB).
- Painel `/api/admin/*` protegido por token com comparação em tempo constante; **desativado** se o token não estiver configurado.
- Honeypot contra robôs; resposta idêntica para e-mail novo ou repetido (não revela quem já está na lista).
- CSV exportado neutraliza injeção de fórmulas em planilhas.
- Consentimento explícito (nunca pré-marcado) gravado com o texto exato e a data.
