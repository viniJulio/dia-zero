import * as Astronomy from "astronomy-engine";
import { SOURCES, ok, type ChapterOk } from "./chapter";
import { toISODate, zonedToUtc, type YMD } from "./dates";

/* ---------- Lua ---------- */

const PHASES_PT = [
  "Lua nova",
  "Lua crescente",
  "Quarto crescente",
  "Crescente gibosa",
  "Lua cheia",
  "Minguante gibosa",
  "Quarto minguante",
  "Lua minguante",
] as const;

/** Nome da fase pelo ângulo Sol–Lua (0° = nova, 90° = quarto crescente, 180° = cheia, 270° = quarto minguante). */
export function moonPhaseName(angleDeg: number): string {
  const idx = Math.floor((((angleDeg % 360) + 360) % 360 + 22.5) / 45) % 8;
  return PHASES_PT[idx] ?? "Lua nova";
}

export interface LuaData {
  /** Instante considerado (UTC, ISO-8601). */
  instante: string;
  fusoHorario: string;
  /** "12:00" quando a hora não foi informada. */
  horaLocal: string;
  horaInformada: boolean;
  fase: string;
  anguloDeFase: number;
  iluminacaoPercentual: number;
  idadeDaLuaEmDias: number;
  /** Data (UTC) da lua nova anterior. */
  luaNovaAnterior: string;
}

export interface LuaInput {
  date: YMD;
  /** "HH:MM" local; se ausente, usa meio-dia. */
  time?: { hour: number; minute: number };
  tz: string;
}

export function lua({ date, time, tz }: LuaInput): ChapterOk<LuaData> {
  const hour = time?.hour ?? 12;
  const minute = time?.minute ?? 0;
  const instant = zonedToUtc(date, hour, minute, tz);
  const t = Astronomy.MakeTime(instant);

  const angle = Astronomy.MoonPhase(t);
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, t).phase_fraction;

  // Lua nova anterior: procura a partir de 31 dias antes (a lunação dura ~29,5 dias).
  const prevNew = Astronomy.SearchMoonPhase(0, t.AddDays(-31), 31);
  const prevNewDate = prevNew && prevNew.date.getTime() <= instant.getTime() ? prevNew.date : null;
  const ageDays = prevNewDate ? (instant.getTime() - prevNewDate.getTime()) / 86_400_000 : 0;

  const notes = ["Calculado com astronomia: exato para qualquer data."];
  if (!time) notes.push("Como a hora de nascimento não foi informada, usamos o meio-dia no horário local.");

  return ok(
    "lua",
    "calculated",
    {
      instante: instant.toISOString(),
      fusoHorario: tz,
      horaLocal: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      horaInformada: Boolean(time),
      fase: moonPhaseName(angle),
      anguloDeFase: round(angle, 1),
      iluminacaoPercentual: Math.round(illum * 100),
      idadeDaLuaEmDias: round(ageDays, 1),
      luaNovaAnterior: prevNewDate ? toISODate(utcYMD(prevNewDate)) : "",
    },
    [SOURCES.astronomyEngine],
    notes,
  );
}

/* ---------- Mapa do céu ---------- */

/** Constelações por onde Sol, Lua e planetas passam, em português. Fora desta lista usamos o nome latino. */
const CONSTELLATIONS_PT: Record<string, string> = {
  Ari: "Áries",
  Tau: "Touro",
  Gem: "Gêmeos",
  Cnc: "Câncer",
  Leo: "Leão",
  Vir: "Virgem",
  Lib: "Libra",
  Sco: "Escorpião",
  Oph: "Serpentário (Ofiúco)",
  Sgr: "Sagitário",
  Cap: "Capricórnio",
  Aqr: "Aquário",
  Psc: "Peixes",
  Cet: "Baleia",
  Ori: "Órion",
  Sex: "Sextante",
  Hya: "Hidra",
  Crv: "Corvo",
  CMi: "Cão Menor",
  Eri: "Erídano",
  Cru: "Cruzeiro do Sul",
  Aql: "Águia",
  Cae: "Cinzel",
};

const BODIES: { body: Astronomy.Body; nome: string }[] = [
  { body: Astronomy.Body.Sun, nome: "Sol" },
  { body: Astronomy.Body.Moon, nome: "Lua" },
  { body: Astronomy.Body.Mercury, nome: "Mercúrio" },
  { body: Astronomy.Body.Venus, nome: "Vênus" },
  { body: Astronomy.Body.Mars, nome: "Marte" },
  { body: Astronomy.Body.Jupiter, nome: "Júpiter" },
  { body: Astronomy.Body.Saturn, nome: "Saturno" },
];

export interface CorpoCeleste {
  nome: string;
  /** Longitude eclíptica geocêntrica, em graus (0–360). */
  longitudeEcliptica: number;
  constelacao: string;
}

export interface CeuData {
  instante: string;
  corpos: CorpoCeleste[];
}

export function ceu({ date, time, tz }: LuaInput): ChapterOk<CeuData> {
  const instant = zonedToUtc(date, time?.hour ?? 12, time?.minute ?? 0, tz);
  const t = Astronomy.MakeTime(instant);

  const corpos = BODIES.map(({ body, nome }) => {
    const vec = Astronomy.GeoVector(body, t, true);
    const ecl = Astronomy.Ecliptic(vec);
    const eq = Astronomy.EquatorFromVector(vec);
    const c = Astronomy.Constellation(eq.ra, eq.dec);
    return {
      nome,
      longitudeEcliptica: round(ecl.elon, 1),
      constelacao: CONSTELLATIONS_PT[c.symbol] ?? c.name,
    };
  });

  return ok("ceu", "calculated", { instante: instant.toISOString(), corpos }, [SOURCES.astronomyEngine], [
    "Posições astronômicas calculadas, vistas do centro da Terra. Isto não é horóscopo: as constelações são as reais do céu.",
  ]);
}

/* ---------- helpers ---------- */

function round(n: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function utcYMD(d: Date): YMD {
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}
