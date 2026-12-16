/** Utilidades de data sem dependências. Datas "de calendário" são sempre strings YYYY-MM-DD. */

export interface YMD {
  y: number;
  m: number;
  d: number;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Converte "YYYY-MM-DD" em partes; devolve null se não for uma data real do calendário. */
export function parseISODate(s: string): YMD | null {
  const match = ISO_DATE.exec(s);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return { y, m, d };
}

export function toISODate({ y, m, d }: YMD): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Dias inteiros entre duas datas de calendário (b - a). Sem fuso: usa meia-noite UTC. */
export function daysBetween(a: YMD, b: YMD): number {
  const MS = 86_400_000;
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / MS);
}

export function addDays(date: YMD, days: number): YMD {
  const t = new Date(Date.UTC(date.y, date.m - 1, date.d) + days * 86_400_000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

// Criado uma vez, na carga do módulo: carregar os dados de idioma do ICU custa ~10 ms.
const DIA_DA_SEMANA = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" });

/** Nome do dia da semana em português, para uma data de calendário. */
export function weekdayPt(date: YMD): string {
  return DIA_DA_SEMANA.format(new Date(Date.UTC(date.y, date.m - 1, date.d, 12)));
}

/* ---------- Fusos horários ---------- */

// Criar um Intl.DateTimeFormat é caro (milissegundos); reaproveitamos um por fuso.
const FORMATADORES = new Map<string, Intl.DateTimeFormat>();

function formatadorDoFuso(tz: string): Intl.DateTimeFormat {
  let f = FORMATADORES.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    FORMATADORES.set(tz, f);
  }
  return f;
}

/** Cria o formatador do fuso antecipadamente (chame na carga do módulo para tirar esse custo das requisições). */
export function prepararFuso(tz: string): void {
  formatadorDoFuso(tz);
}

/** Diferença (em minutos) entre o horário local em `tz` e UTC, no instante `utcMs`. */
function tzOffsetMinutes(utcMs: number, tz: string): number {
  const parts = formatadorDoFuso(tz).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUTC - Math.floor(utcMs / 1000) * 1000) / 60_000);
}

/**
 * Converte uma data/hora local ("parede") num fuso IANA para o instante UTC correspondente.
 * Usa o banco de fusos do runtime (inclui horário de verão histórico do Brasil).
 */
export function zonedToUtc(date: YMD, hour: number, minute: number, tz: string): Date {
  const guess = Date.UTC(date.y, date.m - 1, date.d, hour, minute);
  const first = guess - tzOffsetMinutes(guess, tz) * 60_000;
  // Reavalia o offset no instante encontrado (cobre dias de troca de horário de verão).
  const second = guess - tzOffsetMinutes(first, tz) * 60_000;
  return new Date(second);
}

/** "HH:MM" do instante no fuso `tz` (usa o banco de fusos do runtime). */
export function horaNoFuso(instante: Date, tz: string): string {
  const parts = formatadorDoFuso(tz).formatToParts(instante);
  const get = (type: string) => String(parts.find((p) => p.type === type)?.value ?? "0").padStart(2, "0");
  return `${get("hour")}:${get("minute")}`;
}

/** Dia, mês e ano do instante no fuso `tz` (a data que a pessoa veria no relógio e no calendário de lá). */
export function dataNoFuso(instante: Date, tz: string): YMD {
  const parts = formatadorDoFuso(tz).formatToParts(instante);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}
