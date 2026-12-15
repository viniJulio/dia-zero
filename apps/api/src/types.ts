/** Recursos disponíveis ao Worker (configurados em wrangler.jsonc e nos segredos). */
export interface Env {
  DB: D1Database;
  /** Senha do painel /api/admin/*. Segredo. Se ausente, o painel fica desativado. */
  ADMIN_TOKEN?: string;
  /** Sal do hash de IP usado no limite de requisições. Segredo. */
  HASH_SALT?: string;
  /**
   * User-Agent enviado à Wikimedia (exigem um identificador com contato, ex.: "NomeDoApp/1.0 (contato@dominio.com)").
   * Defina antes do lançamento; sem ele, usamos um identificador genérico.
   */
  WIKIMEDIA_UA?: string;
  /**
   * "1" = versão de demonstração (`npm run deploy:demo`): o cadastro na lista de espera fica DESLIGADO, porque a
   * política de privacidade da demonstração não tem responsável real. Nunca defina isto no site de verdade.
   */
  DEMO_MODE?: string;
}
