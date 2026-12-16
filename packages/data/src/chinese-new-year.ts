/**
 * Data do Ano-Novo Chinês (1º dia do 1º mês do calendário lunissolar chinês) de 1899 a 2101, no calendário gregoriano.
 * Gerada uma vez a partir do banco de dados de calendários do ICU (calendário "chinese", fuso da China) e CONFERIDA em
 * teste contra o cálculo astronômico (2ª lua nova depois do mês do solstício de inverno, no fuso UTC+8; até 1928, hora de
 * Pequim). Três anos foram corrigidos à mão (1954, 2027 e 2030), em que a lua nova cai a minutos da meia-noite e o ICU
 * erra um dia; 2034 (mês 11 bissexto) é a única exceção à regra simples e a tabela já está certa (19/02).
 * Formato: "MM-DD" por ano, começando em 1899, separados por espaço.
 */
export const PRIMEIRO_ANO = 1899;
const TABELA = "02-10 01-31 02-19 02-08 01-29 02-16 02-04 01-25 02-13 02-02 01-22 02-10 01-30 02-18 02-06 01-26 02-14 02-03 01-23 02-11 02-01 02-20 02-08 01-28 02-16 02-05 01-24 02-13 02-02 01-23 02-10 01-30 02-17 02-06 01-26 02-14 02-04 01-24 02-11 01-31 02-19 02-08 01-27 02-15 02-05 01-25 02-13 02-02 01-22 02-10 01-29 02-17 02-06 01-27 02-14 02-03 01-24 02-12 01-31 02-18 02-08 01-28 02-15 02-05 01-25 02-13 02-02 01-21 02-09 01-30 02-17 02-06 01-27 02-15 02-03 01-23 02-11 01-31 02-18 02-07 01-28 02-16 02-05 01-25 02-13 02-02 02-20 02-09 01-29 02-17 02-06 01-27 02-15 02-04 01-23 02-10 01-31 02-19 02-07 01-28 02-16 02-05 01-24 02-12 02-01 01-22 02-09 01-29 02-18 02-07 01-26 02-14 02-03 01-23 02-10 01-31 02-19 02-08 01-28 02-16 02-05 01-25 02-12 02-01 01-22 02-10 01-29 02-17 02-06 01-26 02-13 02-03 01-23 02-11 01-31 02-19 02-08 01-28 02-15 02-04 01-24 02-12 02-01 01-22 02-10 01-30 02-17 02-06 01-26 02-14 02-02 01-23 02-11 02-01 02-19 02-08 01-28 02-15 02-04 01-24 02-12 02-02 01-21 02-09 01-29 02-17 02-05 01-26 02-14 02-03 01-23 02-11 01-31 02-19 02-07 01-27 02-15 02-05 01-24 02-12 02-02 01-22 02-09 01-29 02-17 02-06 01-26 02-14 02-03 01-24 02-10 01-30 02-18 02-07 01-27 02-15 02-05 01-25 02-12 02-01 01-21 02-09 01-29".split(" ");

/** Ano-Novo Chinês de um ano gregoriano (1899–2101), como "MM-DD". */
export function anoNovoChines(ano: number): string | undefined {
  return TABELA[ano - PRIMEIRO_ANO];
}
