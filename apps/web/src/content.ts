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
  { icon: "moon", title: "A lua do seu dia", text: "Fase e posição da Lua, calculadas com astronomia: exatas para qualquer data." },
  { icon: "cloud", title: "O clima, estimado", text: "Temperatura e chuva de onde você nasceu, para quem nasceu de 1981 em diante. É estimativa de satélite e modelo — e avisamos." },
  { icon: "dollar", title: "Dólar e salário mínimo", text: "Quanto valiam na sua época, com a fonte oficial ao lado. O dólar a partir de 1970 e o salário mínimo a partir de 1940." },
  { icon: "hourglass", title: "Sua vida em números", text: "Dias vividos, voltas da Terra ao redor do Sol e quanto falta para o próximo aniversário." },
];

export const FULL_CHAPTERS: Chapter[] = [
  { icon: "letter", title: "Seu nome na sua década", text: "Quão comum era o seu nome entre quem nasceu na mesma década que você." },
  { icon: "trend", title: "Seus R$ 100 de hoje", text: "Quanto R$ 100 do mês em que você nasceu valem hoje, corrigidos pela inflação. Para quem nasceu a partir de julho de 1994, o Plano Real." },
  { icon: "globe", title: "O Brasil e o mundo naquele dia", text: "Os fatos que marcaram a sua data e o seu ano." },
  { icon: "users", title: "Quem nasceu no mesmo dia", text: "Pessoas conhecidas que nasceram na mesma data que você. Se não houver, as que fazem aniversário no mesmo dia, em outros anos." },
  { icon: "star", title: "O mapa do céu", text: "Onde estavam a Lua e os planetas. Astronomia, não horóscopo." },
  { icon: "file", title: "Certificado e sua história", text: "Um PDF bonito para imprimir e um texto contando o seu dia." },
];

export const STEPS = [
  { title: "Conte quando e onde", text: "Sua data e a cidade em que você nasceu. Só isso." },
  { title: "Veja o essencial, de graça", text: "A lua, o clima, o dólar e o salário mínimo do seu dia, na hora." },
  { title: "Abra tudo ou presenteie", text: "Desbloqueie os capítulos completos, guarde o certificado ou envie para alguém que você ama." },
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
    features: ["Seu nome na sua década", "Seus R$ 100 corrigidos", "O Brasil e o mundo naquele dia", "Famosos do mesmo dia", "Mapa do céu"],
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
    a: "A lua, o dia da semana e a sua vida em números funcionam para qualquer data a partir de 1900. Os outros capítulos dependem de dados que só existem em certos períodos: salário mínimo desde 1940, nomes desde 1930, dólar desde 1970, clima desde 1981 e \"R$ 100 de hoje\" desde julho de 1994. Quando um capítulo não existe para a sua data, dizemos isso em vez de inventar.",
  },
  {
    q: "Os dados são exatos?",
    a: "Quando uma informação é medida e oficial, mostramos a fonte. Quando é estimativa — como o clima de décadas atrás —, dizemos que é estimativa. Não inventamos números.",
  },
  {
    q: "Isso é horóscopo?",
    a: "Não. O mapa do céu mostra posições astronômicas calculadas da Lua e dos planetas, sem previsões nem signos.",
  },
  {
    q: "O que vocês fazem com o meu e-mail?",
    a: "Usamos só para avisar sobre o lançamento e, se você escolher um plano, sobre ele. Não vendemos seus dados. Detalhes na Política de Privacidade.",
  },
];

/** Como cada capítulo aparece na tela de resultado (título e ícone). */
export const CHAPTER_UI: Record<ChapterId, { icon: IconName; title: string }> = {
  lua: { icon: "moon", title: "A lua do seu dia" },
  vida_em_numeros: { icon: "hourglass", title: "Sua vida em números" },
  dolar: { icon: "dollar", title: "O dólar no seu dia" },
  salario_minimo: { icon: "dollar", title: "O salário mínimo no seu dia" },
  clima: { icon: "cloud", title: "O clima, estimado" },
  nome: { icon: "letter", title: "Seu nome na sua década" },
  poder_de_compra: { icon: "trend", title: "Seus R$ 100 de hoje" },
  evento: { icon: "globe", title: "O Brasil e o mundo naquele dia" },
  mesmo_dia: { icon: "users", title: "Quem nasceu no mesmo dia" },
  ceu: { icon: "star", title: "O mapa do céu" },
};

/** Ordem dos capítulos gratuitos e dos selados na tela de resultado. */
export const FREE_ORDER: ChapterId[] = ["lua", "vida_em_numeros", "dolar", "salario_minimo", "clima"];
export const LOCKED_ORDER: ChapterId[] = ["nome", "poder_de_compra", "evento", "mesmo_dia", "ceu"];

/** O que cada capítulo selado promete (a mesma frase da página inicial). */
export const LOCKED_TEXT: Partial<Record<ChapterId, string>> = Object.fromEntries(
  FULL_CHAPTERS.flatMap((c) => {
    const id = (Object.keys(CHAPTER_UI) as ChapterId[]).find((k) => CHAPTER_UI[k].title === c.title);
    return id ? [[id, c.text] as const] : [];
  }),
);
