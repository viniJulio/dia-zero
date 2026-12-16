/**
 * Identidade do produto — ÚNICO lugar onde o nome é definido.
 *
 * "Dia Zero" é um nome PROVISÓRIO. Antes de lançar publicamente:
 *  1. conferir disponibilidade no INPI (busca de marcas) e de domínio;
 *  2. definir `contactEmail` (obrigatório pela LGPD para pedidos de exclusão;
 *     o build do site falha se estiver vazio — veja apps/web/scripts/check-config.mjs).
 */
export const BRAND = {
  name: "Dia Zero",
  /** Frase curta usada em título e compartilhamento. */
  tagline: "O dia em que você nasceu, nas estrelas e nos números.",
  /** Endereço público do site (sem barra final). Preencher quando houver domínio. */
  siteUrl: "",
  /** E-mail de contato / exclusão de dados (LGPD). OBRIGATÓRIO antes de publicar. */
  contactEmail: "",
  /** Quem responde pelos dados (nome da pessoa ou da empresa/CNPJ). OBRIGATÓRIO antes de publicar. */
  controllerName: "",
} as const;
