import epocaSnapshot from "./data/epoca.json";
import { SOURCES, ok, type Chapter } from "./chapter";
import { daysBetween, parseISODate, toISODate, type YMD } from "./dates";

/**
 * "O Brasil no seu dia": quem era o presidente, a geração e as Copas do Mundo. Tudo vem de um snapshot (sem rede em produção)
 * e de uma convenção de gerações (Pew Research Center).
 */

type Mandato = [nome: string, inicio: string, fim: string | null];
type Copa = [ano: number, final: string, campeao: string];
interface Snapshot {
  presidentes: Mandato[];
  copas: Copa[];
}
const SNAP = epocaSnapshot as unknown as Snapshot;

export interface Geracao {
  nome: string;
  faixa: string;
  texto: string;
}

/** Faixas de anos de nascimento (Pew Research Center). */
const GERACOES: { de: number; ate: number; g: Geracao }[] = [
  { de: 0, ate: 1927, g: { nome: "Geração Grandiosa", faixa: "até 1927", texto: "Gente que já era adulta ou quase na Segunda Guerra Mundial." } },
  { de: 1928, ate: 1945, g: { nome: "Geração Silenciosa", faixa: "1928–1945", texto: "Nasceu entre a crise de 1929 e o fim da Segunda Guerra Mundial." } },
  { de: 1946, ate: 1964, g: { nome: "Baby Boomers", faixa: "1946–1964", texto: "Nasceu nos anos de explosão de nascimentos do pós-guerra." } },
  { de: 1965, ate: 1980, g: { nome: "Geração X", faixa: "1965–1980", texto: "Cresceu antes de a internet se popularizar." } },
  { de: 1981, ate: 1996, g: { nome: "Millennials (Geração Y)", faixa: "1981–1996", texto: "Viu a internet chegar na infância ou na adolescência." } },
  { de: 1997, ate: 2012, g: { nome: "Geração Z", faixa: "1997–2012", texto: "Cresceu com internet e celular por perto." } },
  { de: 2013, ate: 9999, g: { nome: "Geração Alpha", faixa: "2013 em diante", texto: "Nasceu com smartphones e redes sociais já no mundo." } },
];

export function geracaoDoAno(ano: number): Geracao {
  return (GERACOES.find((x) => ano >= x.de && ano <= x.ate) ?? GERACOES[GERACOES.length - 1]!).g;
}

export interface EpocaData {
  presidente: { nome: string; inicio: string; fim: string | null } | null;
  geracao: Geracao;
  copas: {
    /** Quantas vezes o Brasil já tinha sido campeão mundial (finais até o dia do nascimento). */
    titulosDoBrasil: number;
    anosDosTitulos: number[];
    campeaoEmExercicio: { pais: string; ano: number } | null;
    /** A Copa mais próxima do nascimento, se a final foi a menos de 1 ano de distância. Dias < 0: nasceu antes da final. */
    copaMaisProxima: { ano: number; campeao: string; dias: number } | null;
    /** A primeira Copa depois do nascimento e quem ganhou (null se ainda não houve). */
    proxima: { ano: number; campeao: string } | null;
  };
}

/**
 * Quem exercia o cargo na data: o último mandato que já tinha começado. Na troca de governo vale quem assumiu naquele dia;
 * nas poucas datas "em branco" entre dois mandatos, vale quem ainda estava no cargo.
 */
export function presidenteNaData(iso: string): { nome: string; inicio: string; fim: string | null } | null {
  let achado: Mandato | null = null;
  for (const m of SNAP.presidentes) {
    if (m[1] <= iso) achado = m;
  }
  return achado ? { nome: achado[0], inicio: achado[1], fim: achado[2] } : null;
}

export function epoca(birth: YMD): Chapter<EpocaData> {
  const iso = toISODate(birth);
  const presidente = presidenteNaData(iso);

  const ate = SNAP.copas.filter((c) => c[1] <= iso);
  const titulos = ate.filter((c) => c[2] === "Brasil");
  const ultima = ate[ate.length - 1];
  const depois = SNAP.copas.find((c) => c[1] > iso);

  let maisProxima: EpocaData["copas"]["copaMaisProxima"] = null;
  for (const c of SNAP.copas) {
    const f = parseISODate(c[1]);
    if (!f) continue;
    const dias = daysBetween(birth, f);
    if (Math.abs(dias) <= 365 && (!maisProxima || Math.abs(dias) < Math.abs(maisProxima.dias))) maisProxima = { ano: c[0], campeao: c[2], dias };
  }

  return ok(
    "epoca",
    "crowdsourced",
    {
      presidente,
      geracao: geracaoDoAno(birth.y),
      copas: {
        titulosDoBrasil: titulos.length,
        anosDosTitulos: titulos.map((c) => c[0]),
        campeaoEmExercicio: ultima ? { pais: ultima[2], ano: ultima[0] } : null,
        copaMaisProxima: maisProxima,
        proxima: depois ? { ano: depois[0], campeao: depois[2] } : null,
      },
    },
    [SOURCES.wikidata, SOURCES.pew],
    [
      "Presidentes e Copas do Mundo: Wikidata (colaborativo). Em trocas de governo, vale quem assumiu naquele dia; mandatos curtos e interinos podem ter datas aproximadas.",
    ],
  );
}

