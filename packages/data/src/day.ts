import { ceu, lua } from "./astro";
import { CHAPTER_IDS, CHAPTER_TIER, unavailable, type Chapter, type ChapterId } from "./chapter";
import { parseISODate, type YMD } from "./dates";
import { dolar, poderDeCompra, salarioMinimo } from "./econ";
import { fusoDoMunicipio, municipioPorId, type Municipio } from "./geo";
import { vidaEmNumeros } from "./life";
import { nome as nomeCapitulo } from "./names";
import type { NetDeps } from "./net";
import { clima } from "./weather";
import { evento, mesmoDia } from "./wikidata";

export interface DayInput {
  /** Nome completo digitado (só usado no capítulo "nome"; opcional). */
  nome?: string;
  /** YYYY-MM-DD */
  nascimento: string;
  /** HH:MM, opcional. */
  hora?: string;
  /** Código IBGE do município de nascimento. */
  municipioId: number;
  /** Hoje (YYYY-MM-DD) — injetável para testes; padrão: data do servidor em UTC. */
  hoje?: string;
  /**
   * Se verdadeiro, calcula também os capítulos "selados". Só deve ser verdadeiro quando a compra foi verificada
   * (Etapa 3) ou para conferência interna. Se falso, eles NÃO são calculados (não gasta fonte nem vaza conteúdo).
   */
  incluirCompletos: boolean;
}

export interface Day {
  nascimento: string;
  hora: string | null;
  municipio: Pick<Municipio, "id" | "nome" | "uf">;
  fuso: string;
  capitulos: Record<ChapterId, Chapter>;
}

export type DayError = { erro: "data_invalida" | "data_no_futuro" | "hora_invalida" | "municipio_desconhecido" };

const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Mínimo aceito: o ano em que o calendário gregoriano já era usado no Brasil e as pessoas ainda vivas. */
export const NASCIMENTO_MINIMO = "1900-01-01";

/** Tempo máximo total esperando as fontes ao vivo. Passou disso, o capítulo vira "indisponível" (tentar de novo). */
const ORCAMENTO_MS = 15_000;

function comLimite<T>(id: ChapterId, trabalho: () => Promise<Chapter<T>> | Chapter<T>): Promise<Chapter> {
  const fallback = (motivo: string): Chapter =>
    unavailable(id, motivo, [], true);
  return new Promise<Chapter>((resolve) => {
    const timer = setTimeout(() => resolve(fallback("Demorou mais do que o esperado. Tente de novo em instantes.")), ORCAMENTO_MS);
    Promise.resolve()
      .then(trabalho)
      .then((c) => resolve(c))
      .catch((e) => {
        // Erro inesperado de um capítulo NUNCA derruba a página inteira.
        console.error(`Erro inesperado no capítulo ${id}:`, e);
        resolve(fallback("Não conseguimos montar este capítulo agora. Tente de novo em instantes."));
      })
      .finally(() => clearTimeout(timer));
  });
}

export async function buildDay(input: DayInput, deps: NetDeps = {}): Promise<Day | DayError> {
  const birth: YMD | null = parseISODate(input.nascimento);
  if (!birth || input.nascimento < NASCIMENTO_MINIMO) return { erro: "data_invalida" };

  const hoje = input.hoje ?? new Date().toISOString().slice(0, 10);
  const today = parseISODate(hoje);
  if (!today) return { erro: "data_invalida" };
  if (input.nascimento > hoje) return { erro: "data_no_futuro" };

  let time: { hour: number; minute: number } | undefined;
  if (input.hora !== undefined && input.hora !== "") {
    const m = HORA.exec(input.hora);
    if (!m) return { erro: "hora_invalida" };
    time = { hour: Number(m[1]), minute: Number(m[2]) };
  }

  const municipio = municipioPorId(input.municipioId);
  if (!municipio) return { erro: "municipio_desconhecido" };
  const tz = fusoDoMunicipio(municipio);
  const nome = input.nome ?? "";

  // Cada capítulo é calculado em paralelo e isolado dos demais.
  const tarefas: Record<ChapterId, () => Promise<Chapter> | Chapter> = {
    lua: () => lua({ date: birth, time, tz }),
    clima: () => clima({ date: birth, latitude: municipio.latitude, longitude: municipio.longitude, today: hoje }, deps),
    dolar: () => dolar(birth),
    salario_minimo: () => salarioMinimo(birth),
    vida_em_numeros: () => vidaEmNumeros(birth, today),
    nome: () => nomeCapitulo(nome, birth),
    poder_de_compra: () => poderDeCompra(birth),
    evento: () => evento(birth, deps),
    mesmo_dia: () => mesmoDia(birth, deps),
    ceu: () => ceu({ date: birth, time, tz }),
  };

  const entradas = await Promise.all(
    CHAPTER_IDS.map(async (id): Promise<[ChapterId, Chapter]> => {
      if (CHAPTER_TIER[id] === "full" && !input.incluirCompletos) {
        // Nada é calculado nem enviado: só o aviso de que o capítulo existe.
        return [id, { id, tier: "full", status: "locked" }];
      }
      return [id, await comLimite(id, tarefas[id])];
    }),
  );

  return {
    nascimento: input.nascimento,
    hora: time ? input.hora! : null,
    municipio: { id: municipio.id, nome: municipio.nome, uf: municipio.uf },
    fuso: tz,
    capitulos: Object.fromEntries(entradas) as Record<ChapterId, Chapter>,
  };
}
