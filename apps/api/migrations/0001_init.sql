-- Etapa 0: teste de demanda (lista de espera + interesse em planos + eventos anônimos).
-- Datas em ISO-8601 UTC (texto). Preços em centavos (inteiro).

-- Pessoas que pediram para ser avisadas no lançamento.
CREATE TABLE waitlist (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,            -- sempre em minúsculas
  consent_text  TEXT    NOT NULL,                   -- texto exato aceito (prova de consentimento)
  consent_at    TEXT    NOT NULL,
  variant       TEXT    NOT NULL,                   -- variante de preço vista na primeira vez
  ref           TEXT,                               -- apenas o domínio de origem
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  created_at    TEXT    NOT NULL
);

-- Qual plano a pessoa escolheu e a que preço (resultado do teste de preço).
CREATE TABLE plan_interest (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL,
  plan          TEXT    NOT NULL,
  variant       TEXT    NOT NULL,
  price_cents   INTEGER NOT NULL,
  created_at    TEXT    NOT NULL,
  UNIQUE (email, plan)
);

-- Eventos anônimos: sem e-mail, sem IP, sem nome/data/cidade.
CREATE TABLE events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  plan          TEXT,
  variant       TEXT    NOT NULL,
  session       TEXT    NOT NULL,                   -- id aleatório, renovado a cada dia
  ref           TEXT,
  utm_source    TEXT,
  created_at    TEXT    NOT NULL
);
CREATE INDEX idx_events_name_variant ON events (name, variant);
CREATE INDEX idx_events_created_at   ON events (created_at);

-- Limite de requisições por chave (hash salgado de IP + rota; o IP em si nunca é gravado).
CREATE TABLE rate_limits (
  key           TEXT    PRIMARY KEY,
  window_start  INTEGER NOT NULL,                   -- índice da janela de tempo
  count         INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL                    -- epoch (s); linhas vencidas são apagadas
);
CREATE INDEX idx_rate_limits_expires ON rate_limits (expires_at);
