/**
 * Atualiza os snapshots econômicos:
 *   src/data/dolar.json    — BCB SGS série 1 (dólar venda, diário, desde 28/11/1984; moeda DA ÉPOCA, sem converter)
 *   src/data/salario.json  — Ipeadata: salário mínimo nominal (R$ convertidos) e real (R$ do último mês), mensal desde 1940-07
 *   src/data/ipca.json     — Ipeadata: IPCA (índice, dez/1993 = 100), mensal desde 1979-12
 *
 * Uso: npm run refresh:econ -w @diazero/data
 */
import { getJson, pool, writeSnapshot } from "./http";

interface BcbRow {
  data: string; // dd/MM/yyyy
  valor: string;
}
interface IpeaRow {
  VALDATA: string; // 2026-11-01T00:00:00-03:00
  VALVALOR: number | null;
}

const GENERATED = new Date().toISOString().slice(0, 10);

const ddmmyyyyToIso = (s: string) => `${s.slice(6, 10)}-${s.slice(3, 5)}-${s.slice(0, 2)}`;

/** Meses em que a moeda mudou no meio do mês: a média diária do BCB mistura duas moedas, então não serve para comparar. */
const MESES_DE_TROCA = new Set(["1986-02", "1989-01", "1990-03"]);
const ERA_POR_MES = (ym: string) => (ym < "1986-03" ? 2.75e12 : ym < "1989-02" ? 2.75e9 : ym < "1993-08" ? 2.75e6 : ym < "1994-07" ? 2750 : 1);

async function dolar() {
  // A API do BCB limita consultas diárias a janelas de 10 anos.
  const startYear = 1984;
  const endYear = new Date().getUTCFullYear();
  const windows: [string, string][] = [];
  for (let y = startYear; y <= endYear; y += 9) {
    const from = y === startYear ? "28/11/1984" : `01/01/${y}`;
    const to = `31/12/${Math.min(y + 8, endYear)}`;
    windows.push([from, to]);
  }
  const parts = await pool(windows, 2, ([from, to]) =>
    getJson<BcbRow[]>(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados?formato=json&dataInicial=${from}&dataFinal=${to}`),
  );
  const valores: Record<string, number> = {};
  for (const rows of parts) {
    for (const r of rows) {
      const v = Number(r.valor);
      if (!Number.isFinite(v) || v <= 0) throw new Error(`valor inválido no BCB: ${JSON.stringify(r)}`);
      valores[ddmmyyyyToIso(r.data)] = v;
    }
  }
  const dates = Object.keys(valores).sort();
  const sorted = Object.fromEntries(dates.map((d) => [d, valores[d]]));
  if (dates[0] !== "1984-11-28") throw new Error(`primeira data inesperada: ${dates[0]}`);
  if (dates.length < 9000) throw new Error(`poucos pontos do dólar: ${dates.length}`);
  // Média mensal do Ipeadata (Bacen/Boletim): preenche 05/1970–11/1984, antes da série diária do BCB.
  const ipeaMensal = await ipea("BM12_ERV12");
  // Validação: onde as duas fontes se sobrepõem (1985 em diante), a média mensal tem de bater com a média diária do BCB.
  const porMes: Record<string, number[]> = {};
  for (const d of dates) (porMes[d.slice(0, 7)] ??= []).push(valores[d] as number);
  const diffs: number[] = [];
  for (const [ym, vs] of Object.entries(porMes)) {
    const ref = ipeaMensal[ym];
    if (ref === undefined || MESES_DE_TROCA.has(ym) || ym < "1985-01") continue;
    const bcb = vs.reduce((a, b) => a + b, 0) / vs.length / ERA_POR_MES(ym);
    diffs.push(Math.abs(ref - bcb) / bcb);
  }
  const maiorDiferenca = Math.max(...diffs);
  if (diffs.length < 400 || maiorDiferenca > 0.02) {
    throw new Error(`Ipeadata mensal não bate com o BCB: ${diffs.length} meses, maior diferença ${(maiorDiferenca * 100).toFixed(2)}%`);
  }
  console.log(`validação Ipeadata × BCB: ${diffs.length} meses, maior diferença ${(maiorDiferenca * 100).toFixed(2)}%`);
  const mediaMensal = Object.fromEntries(Object.entries(ipeaMensal).filter(([ym]) => ym >= "1970-05" && ym <= "1984-11"));

  writeSnapshot("dolar.json", {
    fonte: "bcbDolar",
    serie: "SGS 1 — Taxa de câmbio livre, dólar americano (venda), diário",
    geradoEm: GENERATED,
    primeiraData: dates[0],
    ultimaData: dates[dates.length - 1],
    observacao: "Valores na MOEDA DA ÉPOCA (não convertidos). Use currency.ts para converter.",
    mediaMensalFonte: "ipeaCambio",
    mediaMensalSerie: "BM12_ERV12 (R$/US$ comercial, venda, média; Bacen/Boletim). Valores já convertidos para R$ (divida pela tabela de moedas).",
    mediaMensalValidacao: { mesesComparados: diffs.length, maiorDiferencaRelativa: Math.round(maiorDiferenca * 10000) / 10000 },
    mediaMensal,
    valores: sorted,
  });
  console.log(`dólar: ${dates.length} pontos, ${dates[0]} → ${dates[dates.length - 1]}`);
}

async function ipea(code: string): Promise<Record<string, number>> {
  const body = await getJson<{ value: IpeaRow[] }>(`https://www.ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='${code}')`);
  const out: Record<string, number> = {};
  for (const r of body.value) {
    if (r.VALVALOR == null) continue;
    out[r.VALDATA.slice(0, 7)] = r.VALVALOR;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

async function salario() {
  const [nominal, real] = await Promise.all([ipea("MTE12_SALMIN12"), ipea("GAC12_SALMINRE12")]);
  const months = Object.keys(nominal);
  const realMonths = Object.keys(real);
  if (months[0] !== "1940-07") throw new Error(`primeiro mês inesperado: ${months[0]}`);
  if (months.length < 1000) throw new Error(`poucos meses de salário mínimo: ${months.length}`);
  writeSnapshot("salario.json", {
    fonte: "ipeaSalario",
    series: { nominal: "MTE12_SALMIN12", real: "GAC12_SALMINRE12" },
    geradoEm: GENERATED,
    primeiroMes: months[0],
    ultimoMesNominal: months[months.length - 1],
    ultimoMesReal: realMonths[realMonths.length - 1],
    observacao:
      "nominal: salário mínimo vigente já convertido para R$ (divida pela tabela de moedas para obter o valor da época); real: em R$ do último mês da série.",
    nominal,
    real,
  });
  console.log(`salário: ${months.length} meses nominais, ${realMonths.length} reais`);
}

async function ipca() {
  const indice = await ipea("PRECOS12_IPCA12");
  const months = Object.keys(indice);
  if (months[0] !== "1979-12") throw new Error(`primeiro mês do IPCA inesperado: ${months[0]}`);
  writeSnapshot("ipca.json", {
    fonte: "ipeaIpca",
    serie: "PRECOS12_IPCA12",
    geradoEm: GENERATED,
    primeiroMes: months[0],
    ultimoMes: months[months.length - 1],
    observacao: "Índice IPCA (dez/1993 = 100). Só razões entre meses fazem sentido.",
    indice,
  });
  console.log(`IPCA: ${months.length} meses, ${months[0]} → ${months[months.length - 1]}`);
}

await dolar();
await salario();
await ipca();
