/**
 * Limite de requisições por chave, guardado no D1.
 * A chave é um hash salgado de (IP + rota): o IP em si nunca é gravado.
 */
export interface RateResult {
  allowed: boolean;
  count: number;
}

export async function rateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSec: number,
  nowMs: number = Date.now(),
): Promise<RateResult> {
  const nowSec = Math.floor(nowMs / 1000);
  const window = Math.floor(nowSec / windowSec);
  const expiresAt = (window + 1) * windowSec;

  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, count, expires_at)
       VALUES (?1, ?2, 1, ?3)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start = excluded.window_start
                      THEN rate_limits.count + 1 ELSE 1 END,
         window_start = excluded.window_start,
         expires_at = excluded.expires_at
       RETURNING count`,
    )
    .bind(key, window, expiresAt)
    .first<{ count: number }>();

  const count = row?.count ?? 1;
  return { allowed: count <= limit, count };
}

/** Apaga linhas vencidas. Chamado de vez em quando, para a tabela não crescer sem fim. */
export async function purgeExpired(db: D1Database, nowMs: number = Date.now()): Promise<void> {
  await db
    .prepare("DELETE FROM rate_limits WHERE expires_at < ?1")
    .bind(Math.floor(nowMs / 1000))
    .run();
}
