import { SOURCES, ok, unavailable, type Chapter } from "./chapter";
import { toISODate, type YMD } from "./dates";
import { describeFailure, fetchJson, type NetDeps } from "./net";

/** NASA POWER (MERRA-2) começa em 01/01/1981; antes disso a API recusa a consulta. */
export const WEATHER_FIRST_DATE = "1981-01-01";
/** Os últimos dias ainda não foram processados pela fonte (valor de preenchimento -999). */
export const WEATHER_LAG_DAYS = 4;
const FILL = -999;

export interface ClimaData {
  /** Temperatura média, máxima e mínima do dia, em °C. */
  temperaturaMedia: number;
  temperaturaMaxima: number;
  temperaturaMinima: number;
  /** Chuva acumulada no dia, em mm. */
  chuvaMm: number;
  /** Texto curto para o cartão: "dia seco", "chuva fraca", "chuva forte"… */
  resumoDaChuva: string;
  local: { latitude: number; longitude: number };
}

export interface ClimaInput {
  date: YMD;
  latitude: number;
  longitude: number;
  /** Data de "hoje" (YYYY-MM-DD) — injetável para testes. */
  today: string;
}

interface PowerResponse {
  properties?: { parameter?: Record<string, Record<string, number> | undefined> };
}

export function resumoDaChuva(mm: number): string {
  if (mm < 0.2) return "dia seco";
  if (mm < 2.5) return "garoa ou chuva muito fraca";
  if (mm < 10) return "chuva fraca";
  if (mm < 25) return "chuva moderada";
  if (mm < 50) return "chuva forte";
  return "chuva muito forte";
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Subtrai dias de uma data ISO (UTC) — usado só para a defasagem da fonte. */
function minusDays(iso: string, days: number): string {
  const t = new Date(`${iso}T00:00:00Z`).getTime() - days * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

export async function clima(input: ClimaInput, deps: NetDeps = {}): Promise<Chapter<ClimaData>> {
  const fontes = [SOURCES.nasaPower];
  const iso = toISODate(input.date);

  if (iso < WEATHER_FIRST_DATE) {
    return unavailable(
      "clima",
      "O clima diário que usamos (satélite e modelo da NASA) só começa em 1981. Antes disso não há dado diário confiável para qualquer lugar do Brasil.",
      fontes,
    );
  }
  if (iso > minusDays(input.today, WEATHER_LAG_DAYS)) {
    return unavailable("clima", "O clima dos últimos dias ainda está sendo processado pela fonte.", fontes, true);
  }
  if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude) || Math.abs(input.latitude) > 90 || Math.abs(input.longitude) > 180) {
    return unavailable("clima", "Local inválido.", fontes);
  }

  // Arredonda a ~1 km: a grade da fonte tem ~50 km, então mais casas não mudam o resultado.
  const lat = Math.round(input.latitude * 100) / 100;
  const lon = Math.round(input.longitude * 100) / 100;
  const day = iso.replaceAll("-", "");
  const url =
    "https://power.larc.nasa.gov/api/temporal/daily/point" +
    `?parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR&community=RE&longitude=${lon}&latitude=${lat}&start=${day}&end=${day}&format=JSON`;

  let body: PowerResponse;
  try {
    body = await fetchJson<PowerResponse>(url, deps);
  } catch (e) {
    return unavailable("clima", describeFailure("A fonte de clima (NASA)", e), fontes, true);
  }

  const p = body.properties?.parameter;
  const pick = (name: string): number | null => {
    const v = p?.[name]?.[day];
    return typeof v === "number" && Number.isFinite(v) && v !== FILL ? v : null;
  };
  const tMed = pick("T2M");
  const tMax = pick("T2M_MAX");
  const tMin = pick("T2M_MIN");
  const chuva = pick("PRECTOTCORR");

  // Nunca preenchemos com chute: faltou qualquer medida => indisponível.
  if (tMed === null || tMax === null || tMin === null || chuva === null) {
    return unavailable("clima", "A fonte não tem dados para este dia e local.", fontes, false);
  }

  return ok(
    "clima",
    "estimated",
    {
      temperaturaMedia: r1(tMed),
      temperaturaMaxima: r1(tMax),
      temperaturaMinima: r1(tMin),
      chuvaMm: r1(Math.max(0, chuva)),
      resumoDaChuva: resumoDaChuva(chuva),
      local: { latitude: lat, longitude: lon },
    },
    fontes,
    [
      "Estimativa de um modelo de satélite e reanálise (NASA MERRA-2) para uma área de uns 50 km ao redor do município. Não é o registro de uma estação meteorológica, então pode diferir do que choveu na sua rua.",
      "O dia segue o horário solar local.",
    ],
  );
}
