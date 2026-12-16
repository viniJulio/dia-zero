import * as Astronomy from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { ascendenteEMeioDoCeu, ceu, eclipseMaisProximo } from "./astro";
import { parseISODate, type YMD } from "./dates";
import { anoNovoChines, PRIMEIRO_ANO } from "./chinese-new-year";
import { epoca, geracaoDoAno, presidenteNaData } from "./epoca";
import { escolherDestaques, famosos, famososDoDia, type FamososSnapshot } from "./famosos";
import { chines, longitudeDe, longitudeDoSol, numero, signo, signoDaLongitude, _internal } from "./signo";
import { SIGNOS } from "./simbolos";

const D = (s: string): YMD => {
  const p = parseISODate(s);
  if (!p) throw new Error(s);
  return p;
};
const SP = "America/Sao_Paulo";
const HOJE = D("2026-12-16");

describe("signo solar (zodíaco tropical)", () => {
  it("datas conhecidas", () => {
    const sol = (iso: string, hora?: { hour: number; minute: number }) => signo({ date: D(iso), time: hora, tz: SP }).data.solar.signo.nome;
    expect(sol("1990-03-15")).toBe("Peixes");
    expect(sol("2000-01-01")).toBe("Capricórnio");
    expect(sol("1985-08-10")).toBe("Leão");
    expect(sol("1975-11-29")).toBe("Sagitário");
    expect(sol("2001-07-04")).toBe("Câncer");
  });

  it("no dia da virada, o horário decide (equinócio de março de 2023: 21:24 UTC = 18:24 em Brasília)", () => {
    const antes = signo({ date: D("2023-03-20"), time: { hour: 17, minute: 0 }, tz: SP }).data;
    const depois = signo({ date: D("2023-03-20"), time: { hour: 19, minute: 0 }, tz: SP }).data;
    expect(antes.solar.signo.nome).toBe("Peixes");
    expect(depois.solar.signo.nome).toBe("Áries");
    expect(antes.solar.mudancaNoDia?.horaLocal).toBe("18:24");
    expect(antes.solar.incerto).toBe(false); // com hora informada não é "incerto"
  });

  it("sem hora, num dia de virada, avisa que é incerto e mostra de qual signo para qual", () => {
    const r = signo({ date: D("2023-03-20"), tz: SP }).data;
    expect(r.solar.incerto).toBe(true);
    expect(r.solar.mudancaNoDia).toMatchObject({ horaLocal: "18:24" });
    expect(r.solar.mudancaNoDia?.de.nome).toBe("Peixes");
    expect(r.solar.mudancaNoDia?.para.nome).toBe("Áries");
  });

  it("fora de dias de virada não há dúvida", () => {
    expect(signo({ date: D("1990-03-15"), tz: SP }).data.solar.incerto).toBe(false);
  });

  it("a longitude do Sol bate com o equinócio e o solstício", () => {
    const eq = Astronomy.SearchSunLongitude(0, Astronomy.MakeTime(new Date("2023-03-01T00:00:00Z")), 40)!;
    expect(Math.abs(((longitudeDoSol(eq) + 180) % 360) - 180)).toBeLessThan(0.01); // 0° (ou 359,99…)
    expect(signoDaLongitude(359.99).signo.nome).toBe("Peixes");
    expect(signoDaLongitude(0).signo.nome).toBe("Áries");
    expect(signoDaLongitude(300.5).signo.nome).toBe("Aquário");
  });

  it("o zodíaco tem 12 signos em ordem e glifos em modo texto", () => {
    expect(SIGNOS).toHaveLength(12);
    expect(SIGNOS.map((s) => s.nome)[0]).toBe("Áries");
    for (const s of SIGNOS) expect(s.simbolo.endsWith("\uFE0E")).toBe(true);
  });

  it("a Lua em signo é coerente com a fase (longitude da Lua − longitude do Sol = ângulo de fase)", () => {
    for (const iso of ["1990-03-15", "2001-09-11", "1975-06-02", "2018-12-25"]) {
      const t = Astronomy.MakeTime(new Date(`${iso}T15:00:00Z`));
      const diff = (longitudeDe(Astronomy.Body.Moon, t) - longitudeDoSol(t) + 360) % 360;
      const fase = Astronomy.MoonPhase(t);
      const d = Math.abs(((diff - fase + 540) % 360) - 180);
      expect(d).toBeLessThan(0.5);
    }
  });

  it("a Lua muda de signo a cada ~2,5 dias: algum dia de março de 1990 tem 'mudancaNoDia'", () => {
    let mudou = 0;
    for (let d = 1; d <= 31; d++) {
      const r = signo({ date: { y: 1990, m: 3, d }, tz: SP }).data;
      if (r.lua.mudancaNoDia) {
        mudou++;
        expect(r.lua.mudancaNoDia.horaLocal).toMatch(/^\d\d:\d\d$/);
        expect(r.lua.incerto).toBe(true);
      }
    }
    expect(mudou).toBeGreaterThanOrEqual(10);
    expect(mudou).toBeLessThanOrEqual(16);
  });

  it("a constelação real do Sol quase nunca é igual ao signo (precessão)", () => {
    const r = signo({ date: D("1990-03-15"), tz: SP }).data;
    expect(r.constelacaoDoSol).toBe("Peixes");
    const b = signo({ date: D("2000-08-01"), tz: SP }).data; // Leão pelo horóscopo; Sol em Câncer no céu
    expect(b.solar.signo.nome).toBe("Leão");
    expect(b.constelacaoDoSol).toBe("Câncer");
    expect(b.constelacaoDiferente).toBe(true);
  });
});

describe("zodíaco chinês", () => {
  it("anos conhecidos", () => {
    const c = (iso: string) => {
      const r = chines(D(iso));
      if (r.status !== "ok") throw new Error(iso);
      return `${r.data.animal.nome} de ${r.data.elemento.nome}`;
    };
    expect(c("1990-03-15")).toBe("Cavalo de Metal");
    expect(c("2024-02-10")).toBe("Dragão de Madeira"); // Ano-Novo Chinês de 2024
    expect(c("2024-02-09")).toBe("Coelho de Água"); // véspera: ainda é 2023
    expect(c("2000-02-05")).toBe("Dragão de Metal");
    expect(c("1984-02-02")).toBe("Rato de Madeira");
    expect(c("1900-01-15")).toBe("Porco de Terra"); // antes do Ano-Novo de 1900 (31/01)
    expect(c("1996-06-01")).toBe("Rato de Fogo");
  });

  it("avisa quando nasceu antes do Ano-Novo Chinês", () => {
    const r = chines(D("2024-02-09"));
    if (r.status !== "ok") throw new Error();
    expect(r.data.antesDoAnoNovo).toBe(true);
    expect(r.data.anoLunar).toBe(2023);
    expect(r.notes.join(" ")).toContain("anterior");
  });

  it("a tabela de Anos-Novos é a 2ª lua nova depois do mês do solstício de inverno (fuso da China)", () => {
    const desloc = (ano: number) => (ano < 1929 ? (7 * 3600 + 45 * 60 + 40) * 1000 : 8 * 3600 * 1000); // até 1928: hora de Pequim
    const diaChina = (d: Date, ano: number) => new Date(d.getTime() + desloc(ano)).toISOString().slice(0, 10);
    const divergentes: number[] = [];
    for (let ano = 1900; ano <= 2100; ano++) {
      const mmdd = anoNovoChines(ano)!;
      expect(mmdd >= "01-21" && mmdd <= "02-21", `${ano}`).toBe(true);
      const solsticio = Astronomy.SearchSunLongitude(270, Astronomy.MakeTime(new Date(Date.UTC(ano - 1, 11, 1))), 60)!.date;
      const diaSolsticio = diaChina(solsticio, ano - 1);
      let t0 = Astronomy.MakeTime(new Date(solsticio.getTime() - 40 * 86_400_000));
      const novas: string[] = [];
      for (let i = 0; i < 6; i++) {
        const n = Astronomy.SearchMoonPhase(0, t0, 40)!;
        novas.push(diaChina(n.date, ano));
        t0 = Astronomy.MakeTime(new Date(n.date.getTime() + 10 * 86_400_000));
      }
      let i0 = 0;
      novas.forEach((d, i) => {
        if (d <= diaSolsticio) i0 = i;
      });
      if (novas[i0 + 2]!.slice(5) !== mmdd) divergentes.push(ano);
    }
    // 2034 tem mês 11 bissexto (o calendário "pula" uma lua): a regra simples não vale, e 19/02 é o dia certo.
    expect(divergentes).toEqual([2034]);
    expect(anoNovoChines(2034)).toBe("02-19");
    // Conferências com a data publicada.
    expect(anoNovoChines(1954)).toBe("02-03");
    expect(anoNovoChines(2027)).toBe("02-06");
    expect(anoNovoChines(2030)).toBe("02-03");
  });
});

describe("numerologia (caminho de vida)", () => {
  it("contas conhecidas", () => {
    const n = (iso: string) => numero(D(iso)).data.numero;
    expect(n("1990-03-15")).toBe(1); // 6 + 3 + 1 = 10 -> 1
    expect(n("1985-09-09")).toBe(5); // 9 + 9 + 5 = 23 -> 5
    expect(n("2000-02-02")).toBe(6); // 2 + 2 + 2
    expect(n("1991-03-07")).toBe(3); // 7 + 3 + 2 = 12 -> 3
  });

  it("mostra a conta passo a passo", () => {
    const r = numero(D("1990-03-15")).data;
    expect(r.conta[0]).toBe("Dia 15: 15 → 6");
    expect(r.conta[2]).toBe("Ano 1990: 1990 → 19 → 10 → 1");
    expect(r.conta[3]).toBe("Soma: 6 + 3 + 1 = 10 → 1");
  });

  it("o resultado é sempre 1–9, 11, 22 ou 33 e os números mestres aparecem", () => {
    const vistos = new Set<number>();
    for (let y = 1900; y <= 2026; y++) {
      for (let m = 1; m <= 12; m++) {
        for (const d of [1, 9, 11, 22, 29]) {
          const n = numero({ y, m, d }).data;
          vistos.add(n.numero);
          expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]).toContain(n.numero);
          expect(n.mestre).toBe([11, 22, 33].includes(n.numero));
          expect(n.texto.length).toBeGreaterThan(40);
        }
      }
    }
    expect(vistos.has(11)).toBe(true);
    expect(vistos.has(22)).toBe(true);
  });

  it("reduzir para nos números mestres", () => {
    expect(_internal.reduzir(29).valor).toBe(11);
    expect(_internal.reduzir(38).valor).toBe(11); // 3+8 = 11: para no número mestre
    expect(_internal.reduzir(39).valor).toBe(3); // 3+9 = 12 -> 3
  });
});

describe("ascendente e meio do céu (conferência independente)", () => {
  const casos = [
    { nome: "São Paulo", lat: -23.55, lon: -46.63, iso: "1990-03-15T17:30:00Z" },
    { nome: "Manaus", lat: -3.12, lon: -60.02, iso: "1975-08-02T09:10:00Z" },
    { nome: "Porto Alegre", lat: -30.03, lon: -51.22, iso: "2001-12-21T22:45:00Z" },
    { nome: "Fortaleza", lat: -3.73, lon: -38.52, iso: "1964-06-30T04:20:00Z" },
  ];

  it("o ponto do ascendente está no horizonte leste (altitude ~0, nascendo) e o MC no meridiano", () => {
    for (const c of casos) {
      const t = Astronomy.MakeTime(new Date(c.iso));
      const { asc, mc } = ascendenteEMeioDoCeu(t, c.lat, c.lon);
      const eps = (Astronomy.e_tilt(t).tobl * Math.PI) / 180;
      const lstRad = (((Astronomy.SiderealTime(t) * 15 + c.lon) % 360) * Math.PI) / 180;
      const phi = (c.lat * Math.PI) / 180;
      const ponto = (lonEclDeg: number) => {
        const l = (lonEclDeg * Math.PI) / 180;
        const ra = Math.atan2(Math.sin(l) * Math.cos(eps), Math.cos(l));
        const dec = Math.asin(Math.sin(eps) * Math.sin(l));
        const H = lstRad - ra; // ângulo horário
        const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
        return { altGraus: (alt * 180) / Math.PI, senH: Math.sin(H), cosH: Math.cos(H) };
      };
      const a = ponto(asc);
      expect(Math.abs(a.altGraus), c.nome).toBeLessThan(0.05);
      expect(a.senH, `${c.nome}: tem que estar nascendo (leste)`).toBeLessThan(0);
      const m = ponto(mc);
      expect(Math.abs(Math.sin(Math.atan2(m.senH, m.cosH))), c.nome).toBeLessThan(0.001);
      expect(m.cosH, `${c.nome}: culminação superior`).toBeGreaterThan(0);
    }
  });

  it("ao nascer do Sol o ascendente é o próprio signo do Sol (±1,5°); ao meio-dia solar o MC também", () => {
    const obs = new Astronomy.Observer(-23.55, -46.63, 760);
    const ini = Astronomy.MakeTime(new Date("2024-05-10T06:00:00Z"));
    const nasce = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, ini, 1)!;
    const { asc } = ascendenteEMeioDoCeu(nasce, -23.55, -46.63);
    const solLon = longitudeDoSol(nasce);
    expect(Math.abs(((asc - solLon + 540) % 360) - 180)).toBeLessThan(1.5);
    const culmina = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, ini, +1).time;
    const { mc } = ascendenteEMeioDoCeu(culmina, -23.55, -46.63);
    expect(Math.abs(((mc - longitudeDoSol(culmina) + 540) % 360) - 180)).toBeLessThan(0.1);
  });

  it("só calcula com hora e cidade; senão explica por quê", () => {
    const sem = ceu({ date: D("1990-03-15"), tz: SP, hoje: HOJE }).data;
    expect(sem.ascendente).toBeNull();
    expect(sem.ascendenteIndisponivel).toContain("hora");
    const semCidade = ceu({ date: D("1990-03-15"), time: { hour: 14, minute: 30 }, tz: SP, hoje: HOJE }).data;
    expect(semCidade.ascendente).toBeNull();
    const com = ceu({ date: D("1990-03-15"), time: { hour: 14, minute: 30 }, tz: SP, local: { latitude: -23.55, longitude: -46.63 }, hoje: HOJE }).data;
    expect(com.ascendente?.signo).toBeTruthy();
    expect(com.meioDoCeu?.signo).toBeTruthy();
    expect(com.ascendenteIndisponivel).toBeNull();
  });
});

describe("mapa astral: retrógrados, eclipses e retornos", () => {
  const mapa = (iso: string) => ceu({ date: D(iso), time: { hour: 12, minute: 0 }, tz: SP, hoje: HOJE }).data;

  it("Mercúrio retrógrado em dez/2023–jan/2024, e não em fevereiro", () => {
    expect(mapa("2023-12-25").retrogrados).toContain("Mercúrio");
    expect(mapa("2024-02-10").retrogrados).not.toContain("Mercúrio");
  });

  it("Marte retrógrado de 30/10/2022 a 12/01/2023", () => {
    expect(mapa("2022-12-01").retrogrados).toContain("Marte");
    expect(mapa("2023-03-01").retrogrados).not.toContain("Marte");
  });

  it("Sol e Lua nunca são retrógrados", () => {
    for (const iso of ["1990-03-15", "2001-09-11", "2023-12-25"]) {
      const r = mapa(iso).retrogrados;
      expect(r).not.toContain("Sol");
      expect(r).not.toContain("Lua");
    }
  });

  it("eclipses conhecidos: solar total de 21/08/2017 e lunar total de 08/11/2022", () => {
    const e1 = eclipseMaisProximo(Astronomy.MakeTime(new Date("2017-08-21T18:00:00Z")))!;
    expect(e1).toMatchObject({ tipo: "solar", detalhe: "total", data: "2017-08-21", dias: 0 });
    const e2 = eclipseMaisProximo(Astronomy.MakeTime(new Date("2022-11-08T12:00:00Z")))!;
    expect(e2).toMatchObject({ tipo: "lunar", detalhe: "total", data: "2022-11-08" });
    const antes = eclipseMaisProximo(Astronomy.MakeTime(new Date("2017-08-18T12:00:00Z")))!;
    expect(antes.dias).toBeGreaterThan(0); // o eclipse ainda vai acontecer
  });

  it("retorno de Saturno: ~29,5 anos depois, de volta à longitude do nascimento", () => {
    const m = mapa("1990-03-15");
    expect(m.retornos.saturno.length).toBeGreaterThanOrEqual(1);
    expect(m.retornos.saturno.length).toBeLessThanOrEqual(3);
    const natal = longitudeDe(Astronomy.Body.Saturn, Astronomy.MakeTime(new Date("1990-03-15T15:00:00Z")));
    for (const d of m.retornos.saturno) {
      const ano = Number(d.slice(0, 4));
      expect(ano).toBeGreaterThanOrEqual(2018);
      expect(ano).toBeLessThanOrEqual(2021);
      const lon = longitudeDe(Astronomy.Body.Saturn, Astronomy.MakeTime(new Date(`${d}T12:00:00Z`)));
      expect(Math.abs(((lon - natal + 540) % 360) - 180)).toBeLessThan(0.1);
    }
  });

  it("próximo retorno de Júpiter: depois de hoje e na mesma longitude", () => {
    const m = mapa("1990-03-15");
    expect(m.retornos.proximoJupiter).not.toBeNull();
    expect(m.retornos.proximoJupiter! > "2026-12-16").toBe(true);
    const natal = longitudeDe(Astronomy.Body.Jupiter, Astronomy.MakeTime(new Date("1990-03-15T15:00:00Z")));
    const lon = longitudeDe(Astronomy.Body.Jupiter, Astronomy.MakeTime(new Date(`${m.retornos.proximoJupiter}T12:00:00Z`)));
    expect(Math.abs(((lon - natal + 540) % 360) - 180)).toBeLessThan(0.1);
  });

  it("cada astro tem signo, grau e uma leitura", () => {
    for (const c of mapa("1990-03-15").corpos) {
      expect(SIGNOS.map((s) => s.nome)).toContain(c.signo);
      expect(c.grau).toBeGreaterThanOrEqual(0);
      expect(c.grau).toBeLessThan(30);
      expect(c.leitura).toContain(`Em ${c.signo}`);
    }
  });
});

describe("o Brasil na época (presidentes, gerações, Copas)", () => {
  it("presidentes em datas conhecidas", () => {
    const p = (iso: string) => presidenteNaData(iso)?.nome;
    expect(p("1900-01-01")).toBe("Campos Sales");
    expect(p("1945-05-08")).toBe("Getúlio Vargas"); // fim da guerra na Europa
    expect(p("1960-04-21")).toBe("Juscelino Kubitschek"); // inauguração de Brasília
    expect(p("1964-04-01")).toBe("João Goulart"); // dia do golpe: ainda no cargo
    expect(p("1985-03-15")).toBe("José Sarney");
    expect(p("1990-03-15")).toBe("Fernando Collor"); // na troca vale quem assumiu naquele dia
    expect(p("1992-11-15")).toBe("Itamar Franco");
    expect(p("1994-07-17")).toBe("Itamar Franco");
    expect(p("1995-01-01")).toBe("Fernando Henrique Cardoso");
    expect(p("2002-12-31")).toBe("Fernando Henrique Cardoso");
    expect(p("2003-01-01")).toBe("Luiz Inácio Lula da Silva");
    expect(p("2016-09-01")).toBe("Michel Temer");
    expect(p("2020-03-11")).toBe("Jair Bolsonaro");
    expect(p("2024-06-01")).toBe("Luiz Inácio Lula da Silva");
  });

  it("gerações (convenção do Pew)", () => {
    expect(geracaoDoAno(1927).nome).toBe("Geração Grandiosa");
    expect(geracaoDoAno(1945).nome).toBe("Geração Silenciosa");
    expect(geracaoDoAno(1946).nome).toBe("Baby Boomers");
    expect(geracaoDoAno(1964).nome).toBe("Baby Boomers");
    expect(geracaoDoAno(1980).nome).toBe("Geração X");
    expect(geracaoDoAno(1981).nome).toBe("Millennials (Geração Y)");
    expect(geracaoDoAno(1996).nome).toBe("Millennials (Geração Y)");
    expect(geracaoDoAno(1997).nome).toBe("Geração Z");
    expect(geracaoDoAno(2012).nome).toBe("Geração Z");
    expect(geracaoDoAno(2013).nome).toBe("Geração Alpha");
  });

  it("Copas: quantos títulos o Brasil tinha quando a pessoa nasceu", () => {
    const t = (iso: string) => {
      const r = epoca(D(iso));
      if (r.status !== "ok") throw new Error();
      return r.data.copas;
    };
    expect(t("1957-01-01").titulosDoBrasil).toBe(0);
    expect(t("1958-06-29").titulosDoBrasil).toBe(1); // dia da final: já nasceu campeão
    expect(t("1958-06-28").titulosDoBrasil).toBe(0);
    expect(t("1970-06-21").titulosDoBrasil).toBe(3);
    expect(t("1990-03-15").titulosDoBrasil).toBe(3);
    expect(t("1994-07-17").titulosDoBrasil).toBe(4);
    expect(t("2002-06-29").titulosDoBrasil).toBe(4); // a final de 2002 foi em 30/06
    expect(t("2002-06-30").titulosDoBrasil).toBe(5);
    expect(t("2010-01-01").titulosDoBrasil).toBe(5);
    expect(t("1990-03-15").anosDosTitulos).toEqual([1958, 1962, 1970]);
    expect(t("1990-03-15").campeaoEmExercicio).toEqual({ pais: "Argentina", ano: 1986 });
    expect(t("1990-03-15").proxima).toEqual({ ano: 1990, campeao: "Alemanha" });
  });

  it("Copa mais próxima: só se a final foi a menos de um ano do nascimento", () => {
    const r = epoca(D("1994-07-10"));
    if (r.status !== "ok") throw new Error();
    expect(r.data.copas.copaMaisProxima).toMatchObject({ ano: 1994, campeao: "Brasil", dias: 7 });
    const r2 = epoca(D("1972-03-03"));
    if (r2.status !== "ok") throw new Error();
    expect(r2.data.copas.copaMaisProxima).toBeNull();
  });
});

describe("famosos do dia (snapshot)", () => {
  const snap: FamososSnapshot = {
    dias: {
      "03-15": {
        mundo: [
          ["Q1", "Ator Um", "ator", 100, 1975, "cinema"],
          ["Q2", "Cantora Dois", null, 90, 1980, "musica"],
          ["Q3", "Atleta Três", "atleta", 80, 1990, "esporte"],
          ["Q4", "Político Quatro", "político", 120, 1800, "politica"],
          ["Q5", "Atriz Cinco", null, 70, 1960, "cinema"],
          ["Q6", "Escritor Seis", null, 60, 1900, "letras"],
        ],
        br: [["Q7", "Craque Brasileiro", "futebolista brasileiro", 40, 1971, "esporte"]],
      },
    },
  };

  it("lista tudo do dia e mês, do mais ao menos conhecido, marcando brasileiros", () => {
    const l = famososDoDia(D("1990-03-15"), snap);
    expect(l.map((f) => f.id)).toEqual(["Q4", "Q1", "Q2", "Q3", "Q5", "Q6", "Q7"]);
    expect(l.find((f) => f.id === "Q7")?.brasileiro).toBe(true);
    expect(l.find((f) => f.id === "Q1")?.areaTitulo).toBe("Cinema e TV");
  });

  it("a amostra gratuita é variada (cinema, música, brasileiro, esporte) e tem no máximo 5", () => {
    const d = famosos(D("2001-03-15"), snap);
    if (d.status !== "ok") throw new Error();
    expect(d.data.destaques).toHaveLength(5);
    const ids = d.data.destaques.map((f) => f.id);
    expect(ids).toContain("Q1");
    expect(ids).toContain("Q2");
    expect(ids).toContain("Q7");
    expect(ids).toContain("Q3");
    expect(d.data.restantes.total).toBe(2);
    expect(d.data.restantes.porArea.reduce((a, g) => a + g.quantidade, 0)).toBe(2);
  });

  it("dia sem dados: indisponível, sem inventar", () => {
    const d = famosos(D("2001-03-16"), snap);
    expect(d.status).toBe("unavailable");
  });

  it("escolherDestaques não repete ninguém", () => {
    const l = famososDoDia(D("1990-03-15"), snap);
    const ids = escolherDestaques(l).map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
