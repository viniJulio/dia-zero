/**
 * Textos simbólicos (astrologia ocidental, zodíaco chinês e numerologia).
 *
 * IMPORTANTE para quem edita: isto é TRADIÇÃO e ENTRETENIMENTO, escrito por nós — não é ciência e não é previsão.
 * Mantemos a linguagem no condicional/associativo ("a tradição associa…") e sem afirmações sobre saúde, dinheiro,
 * relacionamentos ou o futuro de ninguém. O que é calculado (posição dos astros, datas) vem de astronomia.
 */

export type Elemento = "Fogo" | "Terra" | "Ar" | "Água";
export type Modalidade = "Cardeal" | "Fixo" | "Mutável";

export interface Signo {
  id: string;
  nome: string;
  /** Glifo astrológico (texto, não emoji). */
  simbolo: string;
  elemento: Elemento;
  modalidade: Modalidade;
  regente: string;
  /** "coragem, iniciativa e franqueza": entra em "isso ganha o tom de …". */
  palavras: string;
  perfil: string;
  dom: string;
  desafio: string;
  /** Estação do ano NO BRASIL em que o Sol passa por este signo (o zodíaco foi desenhado no hemisfério norte). */
  estacaoNoBrasil: "outono" | "inverno" | "primavera" | "verão";
  /** Dias aproximados, só para exibir ("por volta de"); o instante exato é calculado. */
  periodo: string;
}

/** Na ordem do zodíaco: o índice multiplicado por 30 é a longitude eclíptica em que o signo começa. */
export const SIGNOS: readonly Signo[] = [
  {
    id: "aries", nome: "Áries", simbolo: "♈︎", elemento: "Fogo", modalidade: "Cardeal", regente: "Marte",
    palavras: "coragem, iniciativa e franqueza", estacaoNoBrasil: "outono", periodo: "21/03 a 20/04",
    perfil: "A tradição associa Áries ao primeiro impulso: ir na frente, começar antes de a dúvida chegar e dizer o que pensa sem rodeio. É o signo de quem abre caminho.",
    dom: "Coragem para dar o primeiro passo.", desafio: "Aprender a esperar e a ouvir até o fim.",
  },
  {
    id: "touro", nome: "Touro", simbolo: "♉︎", elemento: "Terra", modalidade: "Fixo", regente: "Vênus",
    palavras: "constância, sensualidade e lealdade", estacaoNoBrasil: "outono", periodo: "21/04 a 20/05",
    perfil: "Touro simboliza a terra fértil e paciente: o gosto pelo concreto, pelo conforto e pelo que dura. Na tradição, constrói devagar e não larga o que ama.",
    dom: "Persistência e senso de valor.", desafio: "Flexibilizar quando a mudança é necessária.",
  },
  {
    id: "gemeos", nome: "Gêmeos", simbolo: "♊︎", elemento: "Ar", modalidade: "Mutável", regente: "Mercúrio",
    palavras: "curiosidade, conversa e versatilidade", estacaoNoBrasil: "outono", periodo: "21/05 a 20/06",
    perfil: "Signo da curiosidade e da conversa. A tradição o liga à mente ágil, que conecta assuntos, pessoas e ideias — e que se entedia com facilidade com a mesmice.",
    dom: "Adaptar-se e explicar o mundo de jeitos novos.", desafio: "Aprofundar em vez de só passar por tudo.",
  },
  {
    id: "cancer", nome: "Câncer", simbolo: "♋︎", elemento: "Água", modalidade: "Cardeal", regente: "Lua",
    palavras: "cuidado, memória e intuição", estacaoNoBrasil: "inverno", periodo: "21/06 a 21/07",
    perfil: "Regido pela Lua, Câncer é o signo do abrigo: família, casa, memória afetiva. A tradição o associa a quem sente primeiro e entende depois, e protege quem ama.",
    dom: "Empatia e senso de pertencimento.", desafio: "Não se esconder na casca quando se magoa.",
  },
  {
    id: "leao", nome: "Leão", simbolo: "♌︎", elemento: "Fogo", modalidade: "Fixo", regente: "Sol",
    palavras: "brilho, generosidade e criatividade", estacaoNoBrasil: "inverno", periodo: "22/07 a 22/08",
    perfil: "Leão é o signo do Sol, do palco e do coração aberto. Na tradição, fala de quem quer ser visto por inteiro — e costuma devolver com calor e generosidade.",
    dom: "Carisma e lealdade.", desafio: "Reconhecer o brilho dos outros também.",
  },
  {
    id: "virgem", nome: "Virgem", simbolo: "♍︎", elemento: "Terra", modalidade: "Mutável", regente: "Mercúrio",
    palavras: "cuidado, análise e serviço", estacaoNoBrasil: "inverno", periodo: "23/08 a 22/09",
    perfil: "O signo do detalhe e do cuidado prático. A tradição o associa à mente que organiza, melhora e quer ser útil, com um olhar crítico que começa por si mesmo.",
    dom: "Precisão e ajuda concreta.", desafio: "Aceitar o “bom o suficiente”.",
  },
  {
    id: "libra", nome: "Libra", simbolo: "♎︎", elemento: "Ar", modalidade: "Cardeal", regente: "Vênus",
    palavras: "equilíbrio, beleza e diplomacia", estacaoNoBrasil: "primavera", periodo: "23/09 a 22/10",
    perfil: "O símbolo é a balança: busca de equilíbrio, de parceria e de beleza. Na tradição, é quem pesa os dois lados antes de decidir e valoriza a harmonia nas relações.",
    dom: "Diplomacia e senso estético.", desafio: "Decidir sem esperar a unanimidade.",
  },
  {
    id: "escorpiao", nome: "Escorpião", simbolo: "♏︎", elemento: "Água", modalidade: "Fixo", regente: "Plutão",
    palavras: "intensidade, profundidade e transformação", estacaoNoBrasil: "primavera", periodo: "23/10 a 21/11",
    perfil: "O signo dos mergulhos fundos: emoções intensas, lealdade e vontade de ir ao que está por baixo da superfície. A tradição o liga aos recomeços — morrer e renascer, de modo simbólico.",
    dom: "Foco e capacidade de se reinventar.", desafio: "Confiar sem testar o tempo todo.",
  },
  {
    id: "sagitario", nome: "Sagitário", simbolo: "♐︎", elemento: "Fogo", modalidade: "Mutável", regente: "Júpiter",
    palavras: "liberdade, otimismo e busca de sentido", estacaoNoBrasil: "primavera", periodo: "22/11 a 21/12",
    perfil: "O arqueiro que mira longe: viagens, filosofia, humor e fome de horizonte. A tradição o descreve como otimista e franco, com a mala quase sempre pronta.",
    dom: "Entusiasmo e visão ampla.", desafio: "Comprometer-se com o que está perto.",
  },
  {
    id: "capricornio", nome: "Capricórnio", simbolo: "♑︎", elemento: "Terra", modalidade: "Cardeal", regente: "Saturno",
    palavras: "disciplina, ambição e responsabilidade", estacaoNoBrasil: "verão", periodo: "22/12 a 19/01",
    perfil: "A montanha de quem sobe um degrau de cada vez. Na tradição, é o signo da responsabilidade, da paciência com metas longas e do humor seco que esconde ternura.",
    dom: "Constância e visão de longo prazo.", desafio: "Descansar e deixar o afeto aparecer.",
  },
  {
    id: "aquario", nome: "Aquário", simbolo: "♒︎", elemento: "Ar", modalidade: "Fixo", regente: "Urano",
    palavras: "originalidade, coletivo e independência", estacaoNoBrasil: "verão", periodo: "20/01 a 18/02",
    perfil: "Signo de quem enxerga o futuro e o coletivo. A tradição o associa a ideias fora da curva, à independência e ao desejo de mudar o que está parado.",
    dom: "Originalidade e senso de comunidade.", desafio: "Deixar alguém chegar perto também no particular.",
  },
  {
    id: "peixes", nome: "Peixes", simbolo: "♓︎", elemento: "Água", modalidade: "Mutável", regente: "Netuno",
    palavras: "intuição, empatia e imaginação", estacaoNoBrasil: "verão", periodo: "19/02 a 20/03",
    perfil: "O último signo: um oceano de sensibilidade e imaginação. A tradição o descreve como quem sente o clima do ambiente, ama a arte e mistura realidade e sonho.",
    dom: "Compaixão e criatividade.", desafio: "Pôr limites sem sentir culpa.",
  },
];

/** O que cada astro (ou ponto do mapa) representa na leitura tradicional. */
export const DOMINIO: Record<string, string> = {
  Sol: "o centro da identidade: quem você é e onde quer brilhar",
  Lua: "o mundo das emoções, dos hábitos e do que te acalma",
  Mercúrio: "a mente: como você pensa, aprende e se comunica",
  Vênus: "o afeto: como você ama, o que te dá prazer e o que valoriza",
  Marte: "a ação: como você luta, deseja e vai atrás do que quer",
  Júpiter: "a expansão: onde aparecem fé, sorte e crescimento",
  Saturno: "a estrutura: disciplina, limites e lições de longo prazo",
  Ascendente: "a porta de entrada: a primeira impressão que você causa",
  "Meio do Céu": "o horizonte da vida: vocação e a imagem que o mundo vê",
};

/** Leitura de um astro num signo: "Vênus: o afeto… Em Peixes, isso ganha o tom de intuição, empatia e imaginação." */
export function leitura(astro: string, signo: Signo): string {
  return `${DOMINIO[astro] ? DOMINIO[astro]![0]!.toUpperCase() + DOMINIO[astro]!.slice(1) : astro}. Em ${signo.nome}, isso ganha o tom de ${signo.palavras}.`;
}

/* ---------- Zodíaco chinês ---------- */

export const ANIMAIS = [
  { nome: "Rato", texto: "Esperteza, charme e senso de oportunidade. A tradição o descreve como quem enxerga a brecha e sabe se virar em qualquer cenário." },
  { nome: "Boi", texto: "Paciência, trabalho firme e palavra dada. Na tradição, é o animal de quem avança sem pressa e sem desistir." },
  { nome: "Tigre", texto: "Coragem, magnetismo e vontade de liberdade. A tradição o associa a quem lidera pelo exemplo e não gosta de ser mandado." },
  { nome: "Coelho", texto: "Delicadeza, bom gosto e diplomacia. Na tradição, é o animal de quem evita o conflito e cria ambientes acolhedores." },
  { nome: "Dragão", texto: "Presença, ambição e imaginação grande. É o único animal mítico do zodíaco e, na tradição, simboliza sorte e vitalidade." },
  { nome: "Serpente", texto: "Sabedoria, intuição e reserva. A tradição o descreve como quem observa muito, fala pouco e escolhe bem o momento." },
  { nome: "Cavalo", texto: "Energia, independência e amor pelo movimento. Na tradição, é o animal de quem precisa de estrada e de companhia animada." },
  { nome: "Cabra", texto: "Sensibilidade, criatividade e gosto pela paz. A tradição o liga a quem cultiva a arte, a amizade e o aconchego." },
  { nome: "Macaco", texto: "Inteligência rápida, humor e inventividade. Na tradição, é o animal de quem resolve problemas pelo caminho inesperado." },
  { nome: "Galo", texto: "Organização, orgulho e franqueza. A tradição o associa a quem acorda cedo, cuida dos detalhes e não foge de se mostrar." },
  { nome: "Cão", texto: "Lealdade, senso de justiça e proteção. Na tradição, é o animal de quem defende os seus e não esquece quem esteve ao lado." },
  { nome: "Porco", texto: "Generosidade, apetite pela vida e boa-fé. A tradição o descreve como quem aproveita o prazer de estar junto e divide o que tem." },
] as const;

/** Elemento pelo último dígito do ano lunar: 0–1 Metal, 2–3 Água, 4–5 Madeira, 6–7 Fogo, 8–9 Terra. */
export const ELEMENTOS_CHINESES = [
  { nome: "Metal", texto: "Metal dá foco, firmeza e senso de justiça ao animal." },
  { nome: "Água", texto: "Água traz fluidez, intuição e capacidade de adaptação." },
  { nome: "Madeira", texto: "Madeira acrescenta crescimento, criatividade e generosidade." },
  { nome: "Fogo", texto: "Fogo aumenta o entusiasmo, a paixão e a vontade de ação." },
  { nome: "Terra", texto: "Terra dá estabilidade, praticidade e cuidado com o que é concreto." },
] as const;

/* ---------- Numerologia (caminho de vida) ---------- */

export const CAMINHOS: Record<number, { titulo: string; texto: string }> = {
  1: { titulo: "O pioneiro", texto: "Na numerologia, o 1 é o número do começo: independência, iniciativa e vontade de abrir o próprio caminho. O aprendizado é pedir ajuda sem perder a autonomia." },
  2: { titulo: "O parceiro", texto: "O 2 fala de cooperação, sensibilidade e diplomacia. A tradição o associa a quem faz a ponte entre as pessoas; o aprendizado é dar voz às próprias vontades." },
  3: { titulo: "O comunicador", texto: "O 3 é o número da expressão: palavra, humor, arte e alegria de se mostrar. O aprendizado é sustentar a criatividade até o fim, sem se dispersar." },
  4: { titulo: "O construtor", texto: "O 4 simboliza base, ordem e trabalho paciente. A tradição o liga a quem transforma ideia em coisa concreta; o aprendizado é abrir espaço para o improviso." },
  5: { titulo: "O explorador", texto: "O 5 é movimento: curiosidade, viagens, mudança e liberdade. O aprendizado é criar raízes sem sentir que está se prendendo." },
  6: { titulo: "O cuidador", texto: "O 6 fala de afeto, família, estética e responsabilidade com o outro. O aprendizado é cuidar de si com a mesma dedicação com que cuida dos outros." },
  7: { titulo: "O buscador", texto: "O 7 é o número da busca interior: estudo, silêncio, análise e espiritualidade. O aprendizado é confiar nas pessoas e dividir o que descobre." },
  8: { titulo: "O realizador", texto: "O 8 simboliza realização, poder pessoal e abundância. A tradição o associa à liderança prática; o aprendizado é lembrar que sucesso também é afeto." },
  9: { titulo: "O humanista", texto: "O 9 é o número da conclusão e da compaixão: olhar amplo, generosidade e ideais. O aprendizado é soltar o que já cumpriu o seu ciclo." },
  11: { titulo: "O iluminador (número mestre)", texto: "O 11 é um dos “números mestres” da numerologia: intuição aguçada, inspiração e sensibilidade intensa. A tradição diz que ele pede cuidado com a ansiedade; sua raiz é o 2." },
  22: { titulo: "O grande construtor (número mestre)", texto: "O 22 é considerado o número mestre dos grandes projetos: visão prática somada a ideais amplos. A tradição diz que pede disciplina para não se sobrecarregar; sua raiz é o 4." },
  33: { titulo: "O mestre do cuidado (número mestre)", texto: "O 33 é o mais raro dos números mestres e se associa a acolhimento e ensino por meio do exemplo. A tradição diz que ele pede limites saudáveis; sua raiz é o 6." },
};
