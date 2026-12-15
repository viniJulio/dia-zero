# Fontes de dados — candidatas e situação de licença

**Status geral: NADA aqui foi integrado ainda.** A Etapa 1 valida, fonte por fonte: (a) acesso técnico, (b) licença para uso **comercial**, (c) cobertura por década, (d) como rotular na tela. Itens abaixo vêm de pesquisa; confirmar nos termos oficiais antes de usar.

| Dado | Fonte candidata | O que sabemos | Risco / pendência |
|---|---|---|---|
| Lua e céu | Cálculo local (biblioteca de astronomia) | Determinístico, sem API nem licença de dados. | Fuso horário histórico (horário de verão do Brasil) — usar banco de fusos. |
| Clima | Reanálise ERA5 / NASA POWER; Open-Meteo como plano B | O plano gratuito da Open-Meteo é [só não comercial](https://open-meteo.com/en/terms); dados históricos podem exigir plano superior. | **Licença comercial.** Clima antigo é estimativa de modelo: rotular. |
| Dólar, Selic, inflação | [API SGS do Banco Central](https://dadosabertos.bcb.gov.br/dataset/23023-sgs/resource/2c8c3791-74a8-441a-a933-fb09b82e66d6?inner_span=True) | Gratuita; licença ODbL (atribuição). Séries diárias limitadas a janelas de 10 anos por consulta. | Códigos das séries (ex.: IPCA) a confirmar no portal. |
| Salário mínimo | Série oficial (IPEA/IBGE/BCB) | A definir. | Escolher série contínua e citar. |
| Nome na década | [API de Nomes do IBGE](https://servicodados.ibge.gov.br/api/docs/nomes?versao=2) | Ranking e frequência por década; nomes raros ocultos por limite mínimo. | Versão da API (v2 × v3) e décadas disponíveis. |
| Eventos e famosos do dia | Wikidata (CC0) e Wikipedia (CC BY-SA) | Livres para uso comercial; Wikipedia exige atribuição. | Cobertura brasileira irregular antes de ~1980. |
| Música nº 1 | **Sem fonte gratuita confiável para o Brasil identificada** | Billboard Hot 100 (EUA) é obra com direitos autorais. | Plano B: listas da Wikipedia (CC BY-SA) com rótulo "EUA"; prévia por *embed*. **Ponto mais fraco.** |
| Notícias do dia | Wikipedia (portal de eventos) / links para arquivos | Texto de jornal tem direitos autorais. | Mostrar apenas fatos e **link**, nunca reproduzir manchetes de terceiros. |

## Regras do projeto para dados

1. Cada dado exibido mostra **fonte** e se é **medido** ou **estimado**.
2. Nunca inventar número para preencher lacuna: se não há dado, o capítulo diz que não há.
3. Registrar aqui a licença de cada fonte **antes** de integrá-la.
