import { buildDay, buscarMunicipios } from "@diazero/data";
import type { DiaResultado, MunicipioOpcao, PedidoDoDia } from "./api";

/**
 * SÓ NA PRÉVIA (VITE_PREVIEW=1): o mesmo motor do servidor rodando no navegador, sem rede.
 * Em produção este arquivo nem entra no pacote do site (veja o import dinâmico em api.ts).
 */
export function buscarMunicipiosLocal(q: string): MunicipioOpcao[] {
  if (q.trim().length < 2) return [];
  return buscarMunicipios(q, 8).map(({ id, nome, uf }) => ({ id, nome, uf }));
}

export async function montarDiaLocal(p: PedidoDoDia): Promise<DiaResultado> {
  const dia = await buildDay({ nascimento: p.nascimento, hora: p.hora, municipioId: p.municipioId, incluirCompletos: false, semFontesAoVivo: true });
  if ("erro" in dia) return { ok: false, motivo: "dados_invalidos", erro: dia.erro };
  return { ok: true, dia };
}
