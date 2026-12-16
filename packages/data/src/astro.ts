import * as Astronomy from "astronomy-engine";
import { SOURCES, ok, type ChapterOk } from "./chapter";
import { leitura } from "./simbolos";
import { longitudeDe, signoDaLongitude } from "./signo";
import { dataNoFuso, toISODate, zonedToUtc, type YMD } from "./dates";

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

  // Lua nova anterior: a ÚLTIMA lua nova até o instante. A busca devolve a primeira depois da data inicial; como a lunação
  // dura ~29,5 dias e a janela é de 31, nascimentos até ~1,5 dia depois de uma lua nova enxergam duas: vale a mais recente.
  let prevNew = Astronomy.SearchMoonPhase(0, t.AddDays(-31), 31);
  for (let i = 0; prevNew && i < 2; i++) {
    const resto = (instant.getTime() - prevNew.date.getTime()) / 86_400_000;
    // janela: de 1 dia depois da lua nova achada até o instante (resto - 1 dia a partir dali)
    const seguinte = resto > 1 ? Astronomy.SearchMoonPhase(0, prevNew.AddDays(1), resto - 1) : null;
    if (!seguinte) break;
    prevNew = seguinte;
  }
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
      luaNovaAnterior: prevNewDate ? toISODate(dataNoFuso(prevNewDate, tz)) : "",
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
  /** Longitude eclíptica geocêntrica (zodíaco tropical, "da data"), em graus (0–360). */
  longitudeEcliptica: number;
  /** Constelação REAL do céu (diferente do signo astrológico). */
  constelacao: string;
  /** Signo astrológico (zodíaco tropical) e posição dentro dele. */
  signo: string;
  simbolo: string;
  grau: number;
  /** Aparentemente andando "para trás" no céu (visto da Terra) naquele dia. Sol e Lua nunca. */
  retrogrado: boolean;
  leitura: string;
}

export interface PontoDoMapa {
  signo: string;
  simbolo: string;
  grau: number;
  leitura: string;
}

export interface EclipseProximo {
  tipo: "solar" | "lunar";
  detalhe: string;
  /** Data do máximo do eclipse (UTC, YYYY-MM-DD). */
  data: string;
  /** Dias entre o eclipse e o nascimento: negativo = o eclipse veio antes. */
  dias: number;
}

export interface CeuData {
  instante: string;
  corpos: CorpoCeleste[];
  /** Só com hora de nascimento e cidade. Sem isso, o motivo. */
  ascendente: PontoDoMapa | null;
  meioDoCeu: PontoDoMapa | null;
  ascendenteIndisponivel: string | null;
  /** Mercúrio retrógrado no nascimento é a curiosidade favorita: lista de quem estava retrógrado. */
  retrogrados: string[];
  eclipseMaisProximo: EclipseProximo | null;
  retornos: {
    /** Datas (YYYY-MM-DD) em que Saturno volta à posição do nascimento (entre ~28 e ~30 anos; pode haver 1 a 3 passagens). */
    saturno: string[];
    /** Próximo retorno de Júpiter depois de hoje (a cada ~12 anos). */
    proximoJupiter: string | null;
  };
}

export interface CeuInput extends LuaInput {
  /** Cidade de nascimento (para o ascendente). */
  local?: { latitude: number; longitude: number };
  /** Hoje (YYYY-MM-DD): para o "próximo retorno de Júpiter". */
  hoje: YMD;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const norm360 = (x: number) => ((x % 360) + 360) % 360;

/** Ascendente e Meio do Céu (longitudes eclípticas), pelas fórmulas clássicas (Meeus, cap. 14). */
export function ascendenteEMeioDoCeu(t: Astronomy.AstroTime, latitude: number, longitudeLeste: number): { asc: number; mc: number } {
  const ramc = rad(norm360(Astronomy.SiderealTime(t) * 15 + longitudeLeste));
  const eps = rad(Astronomy.e_tilt(t).tobl);
  const lat = rad(latitude);
  const asc = norm360(deg(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps)))));
  const mc = norm360(deg(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps))));
  return { asc, mc };
}

function pontoDoMapa(nome: string, lon: number): PontoDoMapa {
  const { signo, grau } = signoDaLongitude(lon);
  return { signo: signo.nome, simbolo: signo.simbolo, grau, leitura: leitura(nome, signo) };
}

/** Eclipse (solar ou lunar) de máximo mais próximo do instante, até 45 dias de distância. */
export function eclipseMaisProximo(t: Astronomy.AstroTime): EclipseProximo | null {
  const achados: { tipo: "solar" | "lunar"; detalhe: string; peak: Date }[] = [];
  const ini = t.AddDays(-45);
  const limite = t.ut + 45;
  let l = Astronomy.SearchLunarEclipse(ini);
  for (let i = 0; i < 4 && l.peak.ut <= limite; i++) {
    const detalhe = l.kind === Astronomy.EclipseKind.Total ? "total" : l.kind === Astronomy.EclipseKind.Partial ? "parcial" : "penumbral";
    achados.push({ tipo: "lunar", detalhe, peak: l.peak.date });
    l = Astronomy.NextLunarEclipse(l.peak);
  }
  let s = Astronomy.SearchGlobalSolarEclipse(ini);
  for (let i = 0; i < 4 && s.peak.ut <= limite; i++) {
    const detalhe = s.kind === Astronomy.EclipseKind.Total ? "total" : s.kind === Astronomy.EclipseKind.Annular ? "anular" : "parcial";
    achados.push({ tipo: "solar", detalhe, peak: s.peak.date });
    s = Astronomy.NextGlobalSolarEclipse(s.peak);
  }
  let melhor: (typeof achados)[number] | null = null;
  for (const a of achados) {
    if (Math.abs(a.peak.getTime() - t.date.getTime()) <= 45 * 86_400_000 && (!melhor || Math.abs(a.peak.getTime() - t.date.getTime()) < Math.abs(melhor.peak.getTime() - t.date.getTime()))) melhor = a;
  }
  if (!melhor) return null;
  return {
    tipo: melhor.tipo,
    detalhe: melhor.detalhe,
    data: melhor.peak.toISOString().slice(0, 10),
    dias: Math.round((melhor.peak.getTime() - t.date.getTime()) / 86_400_000),
  };
}

/** Datas (YYYY-MM-DD) em que a longitude do corpo passa por `alvo` entre `de` e `ate`, varrendo de `passoDias` em `passoDias`. */
export function passagensPelaLongitude(body: Astronomy.Body, alvo: number, de: Astronomy.AstroTime, ate: Astronomy.AstroTime, passoDias: number): Astronomy.AstroTime[] {
  const f = (x: Astronomy.AstroTime) => ((longitudeDe(body, x) - alvo + 540) % 360) - 180; // [-180, 180)
  const out: Astronomy.AstroTime[] = [];
  let a = de;
  let fa = f(a);
  while (a.ut < ate.ut) {
    const b = a.AddDays(passoDias);
    const fb = f(b);
    // Troca de sinal perto de zero (e não o salto de 180° para -180° do outro lado do céu).
    if (fa < 0 && fb >= 0 && fb - fa < 90) {
      let lo = a;
      let hi = b;
      for (let i = 0; i < 14; i++) {
        const m = Astronomy.MakeTime(new Date((lo.date.getTime() + hi.date.getTime()) / 2));
        if (f(m) < 0) lo = m;
        else hi = m;
      }
      out.push(hi);
    }
    a = b;
    fa = fb;
  }
  return out;
}

const dataISO = (t: Astronomy.AstroTime) => t.date.toISOString().slice(0, 10);

export function ceu({ date, time, tz, local, hoje }: CeuInput): ChapterOk<CeuData> {
  const instant = zonedToUtc(date, time?.hour ?? 12, time?.minute ?? 0, tz);
  const t = Astronomy.MakeTime(instant);

  const corpos: CorpoCeleste[] = BODIES.map(({ body, nome }) => {
    const lon = longitudeDe(body, t);
    const vec = Astronomy.GeoVector(body, t, true);
    const eq = Astronomy.EquatorFromVector(vec);
    const c = Astronomy.Constellation(eq.ra, eq.dec);
    const { signo, grau } = signoDaLongitude(lon);
    const retro = body === Astronomy.Body.Sun || body === Astronomy.Body.Moon ? false : (((longitudeDe(body, t.AddDays(0.5)) - longitudeDe(body, t.AddDays(-0.5)) + 540) % 360) - 180) < 0;
    return {
      nome,
      longitudeEcliptica: round(lon, 1),
      constelacao: CONSTELLATIONS_PT[c.symbol] ?? c.name,
      signo: signo.nome,
      simbolo: signo.simbolo,
      grau,
      retrogrado: retro,
      leitura: leitura(nome, signo),
    };
  });

  let ascendente: PontoDoMapa | null = null;
  let meioDoCeu: PontoDoMapa | null = null;
  let ascendenteIndisponivel: string | null = null;
  if (!time) ascendenteIndisponivel = "O ascendente depende da hora exata do nascimento. Informe a hora para calculá-lo.";
  else if (!local) ascendenteIndisponivel = "O ascendente depende do local de nascimento.";
  else {
    const { asc, mc } = ascendenteEMeioDoCeu(t, local.latitude, local.longitude);
    ascendente = pontoDoMapa("Ascendente", asc);
    meioDoCeu = pontoDoMapa("Meio do Céu", mc);
  }

  const natalSaturno = longitudeDe(Astronomy.Body.Saturn, t);
  const saturno = passagensPelaLongitude(Astronomy.Body.Saturn, natalSaturno, t.AddDays(365.25 * 27.5), t.AddDays(365.25 * 31), 7).map(dataISO);
  const hojeT = Astronomy.MakeTime(new Date(Date.UTC(hoje.y, hoje.m - 1, hoje.d)));
  const natalJupiter = longitudeDe(Astronomy.Body.Jupiter, t);
  const proxJ = passagensPelaLongitude(Astronomy.Body.Jupiter, natalJupiter, hojeT, hojeT.AddDays(365.25 * 12.5), 10)[0];

  return ok(
    "ceu",
    "symbolic",
    {
      instante: instant.toISOString(),
      corpos,
      ascendente,
      meioDoCeu,
      ascendenteIndisponivel,
      retrogrados: corpos.filter((c) => c.retrogrado).map((c) => c.nome),
      eclipseMaisProximo: eclipseMaisProximo(t),
      retornos: { saturno, proximoJupiter: proxJ ? dataISO(proxJ) : null },
    },
    [SOURCES.astronomyEngine, SOURCES.tradicao],
    [
      "Posições astronômicas calculadas, vistas do centro da Terra. Os signos usam o zodíaco tropical (o dos horóscopos); as constelações são as do céu de verdade, e por isso diferem.",
      "As interpretações são tradição astrológica e entretenimento, sem comprovação científica.",
    ],
  );
}

/* ---------- helpers ---------- */

function round(n: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function utcYMD(d: Date): YMD {
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}
