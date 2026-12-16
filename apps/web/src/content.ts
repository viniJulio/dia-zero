import type { PlanId } from "@diazero/shared";
import type { ChapterId } from "@diazero/data";
import type { IconName } from "./components/Icon";

/** Textos do site. Preços NÃO ficam aqui: vêm de @diazero/shared (fonte única). */

export interface Chapter {
  icon: IconName;
  title: string;
  text: string;
}

export const FREE_CHAPTERS: Chapter[] = [
  { icon: "sparkle", title: "Seu signo e a sua Lua", text: "O signo do Sol e o signo da Lua no seu nascimento, calculados com astronomia. O significado é tradição astrológica, para se divertir." },
  { icon: "yinyang", title: "Seu animal chinês", text: "O animal e o elemento do ano lunar em que você nasceu, com o dia exato do Ano-Novo Chinês." },
  { icon: "hash", title: "Seu número da vida", text: "O caminho de vida da numerologia, com a conta passo a passo para você conferir." },
  { icon: "users", title: "Quem faz aniversário com você", text: "Atores, músicos, esportistas e outras pessoas conhecidas que nasceram no mesmo dia e mês." },
  { icon: "flag", title: "O Brasil no seu nascimento", text: "O presidente do Brasil, a sua geração e quantas Copas do Mundo o Brasil já tinha ganhado." },
  { icon: "moon", title: "A lua do seu dia", text: "Fase e posição da Lua, calculadas com astronomia: exatas para qualquer data." },
  { icon: "dollar", title: "Dólar e salário mínimo", text: "Quanto valiam na sua época, com a fonte oficial ao lado. O dólar a partir de 1970 e o salário mínimo a partir de 1940." },
  { icon: "hourglass", title: "Sua vida em números", text: "Dias vividos, voltas da Terra ao redor do Sol e quanto falta para o próximo aniversário." },
  { icon: "cloud", title: "O clima, estimado", text: "Temperatura e chuva de onde você nasceu, para quem nasceu de 1981 em diante. É estimativa de satélite e modelo, e avisamos." },
];

export const FULL_CHAPTERS: Chapter[] = [
  { icon: "star", title: "O seu mapa astral", text: "Ascendente, Meio do Céu e os planetas nos signos; Mercúrio retrógrado?; o eclipse mais próximo; o seu Retorno de Saturno. Posições calculadas; a leitura é tradição." },
  { icon: "users", title: "Todos os famosos do seu dia", text: "A lista completa por área (cinema e TV, música, esporte, letras, ciência, política) e quem nasceu na sua data exata." },
  { icon: "letter", title: "Seu nome na sua década", text: "Quão comum era o seu nome entre quem nasceu na mesma década que você." },
  { icon: "trend", title: "Seus R$ 100 de hoje", text: "Quanto R$ 100 do mês em que você nasceu valem hoje, corrigidos pela inflação. Para quem nasceu a partir de julho de 1994, o Plano Real." },
  { icon: "globe", title: "O Brasil e o mundo naquele dia", text: "Os fatos que marcaram a sua data e o seu ano." },
  { icon: "file", title: "Certificado e sua história", text: "Um PDF bonito para imprimir e um texto contando o seu dia." },
];

export const STEPS = [
  { title: "Conte quando e onde", text: "Sua data e a cidade em que você nasceu. Se souber a hora, o mapa fica ainda mais preciso." },
  { title: "Veja o essencial, de graça", text: "O seu signo, a lua, o animal chinês, quem faz aniversário com você e os números do seu dia, na hora." },
  { title: "Abra tudo ou presenteie", text: "Desbloqueie o mapa astral e os capítulos completos, guarde o certificado ou envie para alguém que você ama." },
];

export const OCCASIONS = ["Aniversário", "Bebê que acabou de nascer", "Dia das Mães e dos Pais", "Casais", "Só porque sim"];

export interface PlanCopy {
  name: string;
  blurb: string;
  features: string[];
}

export const PLAN_COPY: Record<PlanId, PlanCopy> = {
  dia_completo: {
    name: "Dia Completo",
    blurb: "Todos os capítulos do seu dia, abertos.",
    features: ["O seu mapa astral", "Todos os famosos do seu dia", "Seu nome na sua década", "Seus R$ 100 corrigidos", "O Brasil e o mundo naquele dia"],
  },
  lembranca: {
    name: "Lembrança",
    blurb: "O Dia Completo, mais algo para guardar.",
    features: ["Tudo do Dia Completo", "Certificado em PDF para imprimir", "Sua história em texto corrido"],
  },
  presente: {
    name: "Presente",
    blurb: "Para quem você ama, com um recado seu.",
    features: ["Lembrança no nome da pessoa", "Recado pessoal", "Link pronto para enviar no WhatsApp"],
  },
  familia: {
    name: "Família",
    blurb: "Até 5 pessoas, lado a lado.",
    features: ["5 dias completos", "Linha do tempo entre gerações", "Certificado de cada pessoa"],
  },
};

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Já posso comprar?",
    a: "Ainda não. Estamos construindo e testando o produto. Quem entra na lista é avisado primeiro, quando abrir.",
  },
  {
    q: "Quanto vai custar?",
    a: "Uma parte será grátis. Os valores acima são de teste: queremos saber o que faz sentido para você antes de abrir. Podem mudar até o lançamento.",
  },
  {
    q: "Funciona para qualquer lugar do mundo?",
    a: "Vamos começar pelo Brasil, com dados brasileiros. Outros países podem vir depois.",
  },
  {
    q: "Funciona para qualquer data de nascimento?",
    a: "A lua, o signo, o animal chinês, o número da vida, a sua geração e a sua vida em números funcionam para qualquer data a partir de 1900. Os outros capítulos dependem de dados que só existem em certos períodos: salário mínimo desde 1940, nomes desde 1930, dólar desde 1970, clima desde 1981 e \"R$ 100 de hoje\" desde julho de 1994. Quando um capítulo não existe para a sua data, dizemos isso em vez de inventar.",
  },
  {
    q: "Os dados são exatos?",
    a: "Quando uma informação é medida e oficial, mostramos a fonte. Quando é estimativa — como o clima de décadas atrás —, dizemos que é estimativa. Não inventamos números.",
  },
  {
    q: "Isso é horóscopo? É de verdade?",
    a: "Tem as duas coisas, e a gente separa. As posições do Sol, da Lua e dos planetas são astronomia calculada, e isso é exato. O que cada signo, animal chinês ou número \"significa\" é tradição e entretenimento: não tem comprovação científica e não é previsão do seu futuro. Cada capítulo avisa qual é qual.",
  },
  {
    q: "O que vocês fazem com o meu e-mail?",
    a: "Usamos só para avisar sobre o lançamento e, se você escolher um plano, sobre ele. Não vendemos seus dados. Detalhes na Política de Privacidade.",
  },
];

/** Como cada capítulo aparece na tela de resultado (título e ícone). */
export const CHAPTER_UI: Record<ChapterId, { icon: IconName; title: string }> = {
  lua: { icon: "moon", title: "A lua do seu dia" },
  signo: { icon: "sparkle", title: "Seu signo e a sua Lua" },
  chines: { icon: "yinyang", title: "Seu animal chinês" },
  numero: { icon: "hash", title: "Seu número da vida" },
  famosos: { icon: "users", title: "Quem faz aniversário com você" },
  epoca: { icon: "flag", title: "O Brasil no seu nascimento" },
  vida_em_numeros: { icon: "hourglass", title: "Sua vida em números" },
  dolar: { icon: "dollar", title: "O dólar no seu dia" },
  salario_minimo: { icon: "dollar", title: "O salário mínimo no seu dia" },
  clima: { icon: "cloud", title: "O clima, estimado" },
  nome: { icon: "letter", title: "Seu nome na sua década" },
  poder_de_compra: { icon: "trend", title: "Seus R$ 100 de hoje" },
  evento: { icon: "globe", title: "O Brasil e o mundo naquele dia" },
  mesmo_dia: { icon: "users", title: "Todos os famosos do seu dia" },
  ceu: { icon: "star", title: "O seu mapa astral" },
};

/** Os capítulos gratuitos, em três blocos na tela de resultado. `largo`: ocupa as duas colunas. */
export const GRUPOS: { rotulo: string; titulo: string; capitulos: { id: ChapterId; largo?: boolean }[] }[] = [
  {
    rotulo: "O céu e os símbolos",
    titulo: "O que os astros e a tradição dizem",
    capitulos: [{ id: "signo", largo: true }, { id: "lua" }, { id: "chines" }, { id: "numero", largo: true }],
  },
  {
    rotulo: "Quem estava por aí",
    titulo: "As pessoas e o Brasil do seu dia",
    capitulos: [{ id: "famosos", largo: true }, { id: "epoca", largo: true }],
  },
  {
    rotulo: "O mundo em números",
    titulo: "Dinheiro, tempo e clima",
    capitulos: [{ id: "vida_em_numeros" }, { id: "dolar" }, { id: "salario_minimo" }, { id: "clima" }],
  },
];

/** Ordem dos capítulos selados na tela de resultado. */
export const LOCKED_ORDER: ChapterId[] = ["ceu", "mesmo_dia", "nome", "poder_de_compra", "evento"];

/** O que cada capítulo selado promete (a mesma frase da página inicial). */
export const LOCKED_TEXT: Partial<Record<ChapterId, string>> = Object.fromEntries(
  FULL_CHAPTERS.flatMap((c) => {
    const id = (Object.keys(CHAPTER_UI) as ChapterId[]).find((k) => CHAPTER_UI[k].title === c.title);
    return id ? [[id, c.text] as const] : [];
  }),
);
