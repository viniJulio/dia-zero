/** Recursos disponíveis ao Worker (configurados em wrangler.jsonc e nos segredos). */
export interface Env {
  DB: D1Database;
  /** Senha do painel /api/admin/*. Segredo. Se ausente, o painel fica desativado. */
  ADMIN_TOKEN?: string;
  /** Sal do hash de IP usado no limite de requisições. Segredo. */
  HASH_SALT?: string;
}
