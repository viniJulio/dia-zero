import * as Astronomy from "astronomy-engine";
import { SOURCES, ok, unavailable, type Chapter, type ChapterOk } from "./chapter";
import { anoNovoChines } from "./chinese-new-year";
import { horaNoFuso, zonedToUtc, type YMD } from "./dates";
import { ANIMAIS, CAMINHOS, ELEMENTOS_CHINESES, leitura, SIGNOS, type Signo } from "./simbolos";

/* ---------- Longitudes (tropicais, "da data": o referencial do zodíaco) ---------- */

const norm360 = (x: number) => ((x % 360) + 360) % 360;

/** Longitude eclíptica aparente do Sol — a mesma que define o início de cada signo. */
export function longitudeDoSol(t: Astronomy.AstroTime): number {
  return norm360(Astronomy.SunPosition(t).elon);
}

export function longitudeDe(body: Astronomy.Body, t: Astronomy.AstroTime): number {
  if (body === Astronomy.Body.Sun) return longitudeDoSol(t);
  return norm360(Astronomy.Ecliptic(Astronomy.GeoVector(body, t, true)).elon);
}

export function signoDaLongitude(lon: number): { signo: Signo; grau: number } {
  const n = norm360(lon);
  const i = Math.min(11, Math.floor(n / 30));
  return { signo: SIGNOS[i]!, grau: Math.floor((n - i * 30) * 10) / 10 };
}

const indiceDoSigno = (lon: number) => Math.floor(norm360(lon) / 30) % 12;

/** Instante em que a longitude do corpo cruza `alvo` entre `ini` e `fim` (bisseção; o corpo anda para a frente). */
function cruzamento(f: (t: Astronomy.AstroTime) => number, alvo: number, ini: Astronomy.AstroTime, fim: Astronomy.AstroTime): Astronomy.AstroTime {
  let a = ini;
  let b = fim;
  for (let i = 0; i < 16; i++) {
    const m = Astronomy.MakeTime(new Date((a.date.getTime() + b.date.getTime()) / 2));
    // diferença assinada em [-180, 180): negativa = ainda não chegou ao alvo
    const diff = ((f(m) - alvo + 540) % 360) - 180;
    if (diff < 0) a = m;
    else b = m;
  }
  return b;
}

/* ---------- Capítulo "signo" (gratuito) ---------- */

/** Só o necessário para mostrar o signo numa linha (o texto completo vai apenas para o Sol). */
export type SignoResumo = Pick<Signo, "id" | "nome" | "simbolo" | "elemento">;
const resumo = (s: Signo): SignoResumo => ({ id: s.id, nome: s.nome, simbolo: s.simbolo, elemento: s.elemento });

export interface Mudanca {
  de: SignoResumo;
  para: SignoResumo;
  /** Hora local (HH:MM) em que o astro mudou de signo naquele dia. */
  horaLocal: string;
}

export interface SignoData {
  solar: {
    signo: Signo;
    /** Posição dentro do signo, de 0 a 30°. */
    grau: number;
    /** Se o Sol mudou de signo NO DIA do nascimento; permite dizer "antes/depois". */
    mudancaNoDia: Mudanca | null;
    /** Sem hora informada e com mudança no dia: não dá para saber o signo só pela data. */
    incerto: boolean;
    /** Quando `incerto`: o outro signo possível (o principal é o do meio-dia). */
    alternativa: Signo | null;
  };
  lua: {
    signo: SignoResumo;
    grau: number;
    mudancaNoDia: Mudanca | null;
    incerto: boolean;
    leitura: string;
  };
  /** Constelação em que o Sol estava de fato (por causa da precessão, quase sempre difere do signo). */
  constelacaoDoSol: string;
  constelacaoDiferente: boolean;
}

export interface SignoInput {
  date: YMD;
  time?: { hour: number; minute: number };
  tz: string;
}

const CONSTELACOES: Record<string, string> = {
  Ari: "Áries", Tau: "Touro", Gem: "Gêmeos", Cnc: "Câncer", Leo: "Leão", Vir: "Virgem", Lib: "Libra",
  Sco: "Escorpião", Oph: "Serpentário (Ofiúco)", Sgr: "Sagitário", Cap: "Capricórnio", Aqr: "Aquário", Psc: "Peixes",
};

/** Mudança de signo (Sol ou Lua) dentro do dia local, se houver. */
function mudancaNoDia(
  f: (t: Astronomy.AstroTime) => number,
  date: YMD,
  tz: string,
): { mudanca: Mudanca | null; antes: number; depois: number } {
  const ini = Astronomy.MakeTime(zonedToUtc(date, 0, 0, tz));
  const fim = Astronomy.MakeTime(zonedToUtc(date, 23, 59, tz));
  const a = indiceDoSigno(f(ini));
  const b = indiceDoSigno(f(fim));
  if (a === b) return { mudanca: null, antes: a, depois: b };
  const alvo = b * 30;
  const t = cruzamento(f, alvo, ini, fim);
  return { mudanca: { de: resumo(SIGNOS[a]!), para: resumo(SIGNOS[b]!), horaLocal: horaNoFuso(t.date, tz) }, antes: a, depois: b };
}

export function signo({ date, time, tz }: SignoInput): ChapterOk<SignoData> {
  const instante = zonedToUtc(date, time?.hour ?? 12, time?.minute ?? 0, tz);
  const t = Astronomy.MakeTime(instante);

  const sol = longitudeDoSol(t);
  const luaLon = longitudeDe(Astronomy.Body.Moon, t);
  const dSol = mudancaNoDia(longitudeDoSol, date, tz);
  const dLua = mudancaNoDia((x) => longitudeDe(Astronomy.Body.Moon, x), date, tz);

  const s = signoDaLongitude(sol);
  const l = signoDaLongitude(luaLon);

  const veq = Astronomy.EquatorFromVector(Astronomy.GeoVector(Astronomy.Body.Sun, t, true));
  const constelacao = Astronomy.Constellation(veq.ra, veq.dec);
  const nomeConstelacao = CONSTELACOES[constelacao.symbol] ?? constelacao.name;

  const notes: string[] = [
    "Os astros são calculados com astronomia; o significado de cada signo vem da tradição astrológica. É entretenimento, sem comprovação científica.",
  ];
  if (!time && (dSol.mudanca || dLua.mudanca)) notes.push("A hora do nascimento não foi informada; nos dias em que o astro muda de signo, ela faz diferença.");

  return ok(
    "signo",
    "symbolic",
    {
      solar: {
        signo: s.signo,
        grau: s.grau,
        mudancaNoDia: dSol.mudanca,
        incerto: !time && dSol.mudanca !== null,
        // o signo do outro lado da virada (o do meio-dia é o principal)
        alternativa: !time && dSol.mudanca ? (SIGNOS.find((x) => x.id === (dSol.mudanca!.de.id === s.signo.id ? dSol.mudanca!.para.id : dSol.mudanca!.de.id)) ?? null) : null,
      },
      lua: {
        signo: resumo(l.signo),
        grau: l.grau,
        mudancaNoDia: dLua.mudanca,
        incerto: !time && dLua.mudanca !== null,
        leitura: leitura("Lua", l.signo),
      },
      constelacaoDoSol: nomeConstelacao,
      constelacaoDiferente: nomeConstelacao !== s.signo.nome,
    },
    [SOURCES.tradicao],
    notes,
  );
}

/* ---------- Zodíaco chinês (gratuito) ---------- */

export interface ChinesData {
  animal: { nome: string; texto: string };
  elemento: { nome: string; texto: string };
  polaridade: "Yang" | "Yin";
  /** Ano do calendário chinês em que a pessoa nasceu (pode ser o anterior ao ano gregoriano). */
  anoLunar: number;
  /** Data (YYYY-MM-DD) em que esse ano lunar começou. */
  anoNovo: string;
  /** Nasceu nas semanas antes do Ano-Novo Chinês: vale o animal do ano anterior. */
  antesDoAnoNovo: boolean;
}

export function chines(date: YMD): Chapter<ChinesData> {
  const dm = `${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
  const cny = anoNovoChines(date.y);
  if (!cny) return unavailable("chines", "O zodíaco chinês está disponível para nascidos entre 1900 e 2100.", [SOURCES.zodiacoChines]);
  const antes = dm < cny;
  const anoLunar = antes ? date.y - 1 : date.y;
  const cnyDoAno = anoNovoChines(anoLunar);
  if (!cnyDoAno) return unavailable("chines", "O zodíaco chinês está disponível para nascidos a partir de 1900.", [SOURCES.zodiacoChines]);

  const animal = ANIMAIS[(((anoLunar - 4) % 12) + 12) % 12]!;
  const elemento = ELEMENTOS_CHINESES[Math.floor((((anoLunar % 10) + 10) % 10) / 2)]!;
  const notes = ["As datas do Ano-Novo Chinês são calculadas; o significado de cada animal é tradição e entretenimento."];
  if (antes) notes.unshift(`Você nasceu antes do Ano-Novo Chinês de ${date.y} (${cny.slice(3)}/${cny.slice(0, 2)}), por isso vale o animal do ano lunar anterior.`);

  return ok(
    "chines",
    "symbolic",
    {
      animal,
      elemento,
      polaridade: anoLunar % 2 === 0 ? "Yang" : "Yin",
      anoLunar,
      anoNovo: `${anoLunar}-${cnyDoAno}`,
      antesDoAnoNovo: antes,
    },
    [SOURCES.zodiacoChines],
    notes,
  );
}

/* ---------- Numerologia: caminho de vida (gratuito) ---------- */

export interface NumeroData {
  numero: number;
  titulo: string;
  texto: string;
  mestre: boolean;
  /** A conta, passo a passo, para o usuário conferir. */
  conta: string[];
}

const MESTRES = new Set([11, 22, 33]);

function somaDigitos(n: number): number {
  return String(n).split("").reduce((a, c) => a + Number(c), 0);
}

/** Reduz a um dígito, parando nos números mestres (11, 22, 33). Devolve cada passo. */
function reduzir(n: number): { valor: number; passos: number[] } {
  const passos = [n];
  let v = n;
  while (v > 9 && !MESTRES.has(v)) {
    v = somaDigitos(v);
    passos.push(v);
  }
  return { valor: v, passos };
}

const passoTexto = (passos: number[]) => passos.join(" → ");

export function numero(date: YMD): ChapterOk<NumeroData> {
  const dia = reduzir(date.d);
  const mes = reduzir(date.m);
  const ano = reduzir(date.y);
  const soma = dia.valor + mes.valor + ano.valor;
  const final = reduzir(soma);
  const info = CAMINHOS[final.valor]!;

  const conta = [
    `Dia ${date.d}: ${passoTexto(dia.passos)}`,
    `Mês ${date.m}: ${passoTexto(mes.passos)}`,
    `Ano ${date.y}: ${passoTexto(ano.passos)}`,
    `Soma: ${dia.valor} + ${mes.valor} + ${ano.valor} = ${soma}${final.passos.length > 1 ? ` → ${final.passos.slice(1).join(" → ")}` : ""}`,
  ];

  return ok(
    "numero",
    "symbolic",
    { numero: final.valor, titulo: info.titulo, texto: info.texto, mestre: MESTRES.has(final.valor), conta },
    [SOURCES.numerologia],
    ["A conta é aritmética; o significado de cada número é tradição e entretenimento, sem comprovação científica."],
  );
}

/** Para a conferência em testes. */
export const _internal = { reduzir, cruzamento };

