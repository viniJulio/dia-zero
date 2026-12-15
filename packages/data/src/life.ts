import { SOURCES, ok, unavailable, type Chapter } from "./chapter";
import { addDays, daysBetween, isLeapYear, toISODate, weekdayPt, type YMD } from "./dates";

const DAYS_PER_YEAR = 365.2422; // ano tropical
const DAYS_PER_LUNATION = 29.530588853; // mês sinódico

export interface VidaData {
  diaDaSemana: string;
  diasVividos: number;
  semanasVividas: number;
  /** Aproximação (dias × 24): a hora exata de nascimento não é usada. */
  horasVividas: number;
  anosCompletos: number;
  voltasDaTerraAoSol: number;
  ciclosDaLua: number;
  proximoAniversario: {
    data: string;
    diasRestantes: number;
    diaDaSemana: string;
    idadeQueVaiCompletar: number;
  };
}

export function vidaEmNumeros(birth: YMD, today: YMD): Chapter<VidaData> {
  const days = daysBetween(birth, today);
  if (days < 0) {
    return unavailable("vida_em_numeros", "A data de nascimento está no futuro.");
  }

  let years = today.y - birth.y;
  if (today.m < birth.m || (today.m === birth.m && today.d < birth.d)) years -= 1;

  const notes: string[] = [];

  // Próximo aniversário (quem nasceu em 29/02 comemora em 28/02 nos anos não bissextos).
  const anniversaryIn = (year: number): YMD => {
    if (birth.m === 2 && birth.d === 29 && !isLeapYear(year)) return { y: year, m: 2, d: 28 };
    return { y: year, m: birth.m, d: birth.d };
  };
  let next = anniversaryIn(today.y);
  if (daysBetween(today, next) < 0) next = anniversaryIn(today.y + 1);
  if (birth.m === 2 && birth.d === 29 && !isLeapYear(next.y)) {
    notes.push("Quem nasce em 29 de fevereiro comemora em 28 de fevereiro nos anos não bissextos.");
  }

  return ok(
    "vida_em_numeros",
    "calculated",
    {
      diaDaSemana: weekdayPt(birth),
      diasVividos: days,
      semanasVividas: Math.floor(days / 7),
      horasVividas: days * 24,
      anosCompletos: years,
      voltasDaTerraAoSol: Math.round((days / DAYS_PER_YEAR) * 100) / 100,
      ciclosDaLua: Math.round((days / DAYS_PER_LUNATION) * 10) / 10,
      proximoAniversario: {
        data: toISODate(next),
        diasRestantes: daysBetween(today, next),
        diaDaSemana: weekdayPt(next),
        idadeQueVaiCompletar: next.y - birth.y,
      },
    },
    [SOURCES.astronomyEngine],
    notes,
  );
}

export { addDays };
