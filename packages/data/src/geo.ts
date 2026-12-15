import municipiosSnapshot from "./data/municipios.json";
import { prepararFuso } from "./dates";

export interface Municipio {
  id: number; // código IBGE de 7 dígitos
  nome: string;
  uf: string;
  latitude: number;
  longitude: number;
}

interface MunicipiosSnapshot {
  municipios: [number, string, string, number, number][];
}

const ROWS = (municipiosSnapshot as unknown as MunicipiosSnapshot).municipios;

export const UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR",
  "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
] as const;
export type UF = (typeof UFS)[number];
const UF_SET: ReadonlySet<string> = new Set(UFS);

/** Minúsculo, sem acento, só letras/dígitos/espaço: é como comparamos nomes de cidades. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

interface Indexado extends Municipio {
  chave: string; // nome normalizado
}

/**
 * Índice montado UMA vez, quando o módulo é carregado (no Worker: ao iniciar o isolate, fora do orçamento de CPU
 * de qualquer requisição). Fazer isso sob demanda custava ~10 ms na primeira busca de cada isolate.
 */
const INDICE: Indexado[] = ROWS.map(([id, nome, uf, latitude, longitude]) => ({ id, nome, uf, latitude, longitude, chave: normalizar(nome) }));
const POR_ID = new Map<number, Indexado>(INDICE.map((m) => [m.id, m]));

function garantirIndice(): Indexado[] {
  return INDICE;
}

export function municipioPorId(id: number): Municipio | undefined {
  const m = POR_ID.get(id);
  return m ? { id: m.id, nome: m.nome, uf: m.uf, latitude: m.latitude, longitude: m.longitude } : undefined;
}

/**
 * Separa um sufixo de UF da consulta: "campinas sp", "campinas/sp", "Campinas - SP".
 * Só aceita se sobrar pelo menos 2 letras de nome (evita "sp" sozinho virar "tudo de SP").
 */
function separarUF(consulta: string): { nome: string; uf: string | null } {
  const partes = normalizar(consulta).split(" ");
  const ultimo = partes[partes.length - 1]?.toUpperCase();
  if (partes.length >= 2 && ultimo && UF_SET.has(ultimo)) {
    const nome = partes.slice(0, -1).join(" ");
    if (nome.length >= 2) return { nome, uf: ultimo };
  }
  return { nome: partes.join(" "), uf: null };
}

/**
 * Busca de município para o campo "onde você nasceu". Ignora acento e maiúsculas.
 * Ordem: nome exato, começa com, palavra que começa com, contém. Dentro de cada grupo, ordem alfabética.
 */
export function buscarMunicipios(consulta: string, limite = 8): Municipio[] {
  const { nome, uf } = separarUF(consulta);
  if (nome.length < 2) return [];
  const todos = garantirIndice();

  const grupos: Indexado[][] = [[], [], [], []];
  for (const m of todos) {
    if (uf && m.uf !== uf) continue;
    let g: number;
    if (m.chave === nome) g = 0;
    else if (m.chave.startsWith(nome)) g = 1;
    else if (m.chave.includes(` ${nome}`)) g = 2;
    else if (m.chave.includes(nome)) g = 3;
    else continue;
    grupos[g]?.push(m);
  }
  const ordenados = grupos.flatMap((g) => g.sort((a, b) => a.chave.localeCompare(b.chave) || a.uf.localeCompare(b.uf)));
  return ordenados.slice(0, limite).map(({ id, nome: n, uf: u, latitude, longitude }) => ({ id, nome: n, uf: u, latitude, longitude }));
}

/* ---------- Fuso horário ---------- */

/**
 * Fuso IANA por UF. O banco de fusos do sistema guarda o horário de verão histórico de cada região,
 * então a hora do nascimento (ex.: 1990, horário de verão em SP) é convertida corretamente.
 * Limitação conhecida: poucos municípios do oeste do Amazonas usam o horário do Acre; não tratamos.
 */
const FUSO_POR_UF: Record<UF, string> = {
  AC: "America/Rio_Branco",
  AL: "America/Maceio",
  AM: "America/Manaus",
  AP: "America/Belem",
  BA: "America/Bahia",
  CE: "America/Fortaleza",
  DF: "America/Sao_Paulo",
  ES: "America/Sao_Paulo",
  GO: "America/Sao_Paulo",
  MA: "America/Fortaleza",
  MG: "America/Sao_Paulo",
  MS: "America/Campo_Grande",
  MT: "America/Cuiaba",
  PA: "America/Belem",
  PB: "America/Fortaleza",
  PE: "America/Recife",
  PI: "America/Fortaleza",
  PR: "America/Sao_Paulo",
  RJ: "America/Sao_Paulo",
  RN: "America/Fortaleza",
  RO: "America/Porto_Velho",
  RR: "America/Boa_Vista",
  RS: "America/Sao_Paulo",
  SC: "America/Sao_Paulo",
  SE: "America/Maceio",
  SP: "America/Sao_Paulo",
  TO: "America/Araguaina",
};

/** Fernando de Noronha tem fuso próprio (UTC-2). */
const NORONHA_ID = 2605459;

// Pré-aquece os formatadores de fuso na carga do módulo (custo de ~1 ms cada, fora do orçamento das requisições).
for (const tz of new Set([...Object.values(FUSO_POR_UF), "America/Noronha"])) prepararFuso(tz);

export function fusoDoMunicipio(m: Pick<Municipio, "id" | "uf">): string {
  if (m.id === NORONHA_ID) return "America/Noronha";
  return FUSO_POR_UF[m.uf as UF] ?? "America/Sao_Paulo";
}
