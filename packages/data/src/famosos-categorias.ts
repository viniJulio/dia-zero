/**
 * Áreas de atuação usadas no capítulo "Quem faz aniversário no seu dia".
 * A área de cada pessoa é a que tem MAIS ocupações dela; no empate vale a ordem desta lista.
 * As raízes são classes de ocupação do Wikidata (QIDs conferidos); vale também para as subclasses
 * (ex.: "ator de cinema" é um tipo de "ator").
 */
export type Categoria = "cinema" | "musica" | "esporte" | "letras" | "ciencia" | "politica" | "outros";

export const CATEGORIAS: readonly { id: Categoria; titulo: string }[] = [
  { id: "cinema", titulo: "Cinema e TV" },
  { id: "musica", titulo: "Música" },
  { id: "esporte", titulo: "Esporte" },
  { id: "politica", titulo: "Política e história" },
  { id: "letras", titulo: "Letras e artes" },
  { id: "ciencia", titulo: "Ciência e ideias" },
  { id: "outros", titulo: "Outros" },
];

export const RAIZES_POR_CATEGORIA: Record<Exclude<Categoria, "outros">, readonly string[]> = {
  cinema: [
    "Q33999", // ator
    "Q2526255", // diretor de cinema
    "Q3282637", // produtor de cinema
    "Q947873", // apresentador de televisão
    "Q245068", // humorista
    "Q28389", // roteirista
    "Q4610556", // modelo
  ],
  musica: [
    "Q639669", // músico
    "Q177220", // cantor
    "Q36834", // compositor
    "Q158852", // maestro
  ],
  esporte: [
    "Q2066131", // atleta
    "Q378622", // piloto de corrida
    "Q10873124", // enxadrista
  ],
  letras: [
    "Q36180", // escritor
    "Q49757", // poeta
    "Q1028181", // pintor
    "Q1281618", // escultor
    "Q33231", // fotógrafo
    "Q42973", // arquiteto
    "Q3391743", // artista visual
  ],
  ciencia: [
    "Q901", // cientista
    "Q4964182", // filósofo
    "Q205375", // inventor
    "Q170790", // matemático
    "Q81096", // engenheiro
    "Q11900058", // explorador
  ],
  politica: [
    "Q82955", // político
    "Q116", // monarca
    "Q47064", // militar
    "Q372436", // estadista
    "Q3242115", // revolucionário
  ],
};

/**
 * Ajuste pela descrição curta (em português) do Wikidata, que costuma dizer a ocupação PRINCIPAL: "ex-primeiro-ministro dos
 * Países Baixos", "empresário e filantropo". Contar ocupações sozinho erra casos como esses (um político que também é
 * historiador viraria "ciência"). Vale a palavra que aparece PRIMEIRO na descrição; sem nenhuma palavra reconhecida,
 * mantém a área calculada pelas ocupações.
 */
const PALAVRAS_POR_AREA: Record<Categoria, string> = {
  cinema: "ator|atriz|cineasta|roteirista|comediante|humorista|dublador|dubladora|diretor de cinema|diretora de cinema|apresentador|apresentadora",
  musica:
    "cantor|cantora|músico|música|musicista|compositor|compositora|rapper|pianista|violinista|violonista|guitarrista|baixista|baterista|maestro|maestrina|trompetista|saxofonista|sambista|dj",
  esporte:
    "futebolista|ex-futebolista|jogador|jogadora|tenista|atleta|piloto|nadador|nadadora|treinador|treinadora|voleibolista|basquetebolista|judoca|boxeador|lutador|ciclista|golfista|velocista|ginasta|esportista|enxadrista|surfista|skatista",
  politica:
    "político|política|primeiro-ministro|ex-primeiro-ministro|presidente da república|ex-presidente|chanceler|senador|senadora|deputado|deputada|governador|governadora|prefeito|prefeita|estadista|imperador|imperatriz|monarca|diplomata|rei d[aeo]s?|rainha d[aeo]s?|príncipe d[aeo]s?|princesa d[aeo]s?|presidente|líder|papa|general|marechal|almirante|militar|xá|sultão|califa|primeira-dama|chefe de estado|premiê|juiz|juíza|jurista|advogado|advogada|revolucionário|revolucionária|guerrilheiro|guerrilheira",
  letras: "escritor|escritora|poeta|poetisa|romancista|jornalista|dramaturgo|dramaturga|historiador|historiadora|ensaísta|cronista|pintor|pintora|escultor|escultora|fotógrafo|fotógrafa|ativista",
  ciencia:
    "cientista|físico|física|químico|química|matemático|matemática|biólogo|bióloga|astrônomo|astrônoma|médico|médica|engenheiro|engenheira|inventor|inventora|economista|geólogo|geóloga|psicólogo|psicóloga|psiquiatra|naturalista|pesquisador|pesquisadora|astronauta|filósofo|filósofa|pedagogo|pedagoga",
  outros:
    "empresário|empresária|bilionário|bilionária|empreendedor|empreendedora|estilista|designer|chef|modelo|arquiteto|arquiteta|influenciador|influenciadora|youtuber|streamer|investidor|banqueiro|banqueira|socialite",
};
const REGEX_POR_AREA = (Object.entries(PALAVRAS_POR_AREA) as [Categoria, string][]).map(
  ([area, palavras]) => [area, new RegExp(`(?<![\\p{L}-])(?:${palavras})(?![\\p{L}])`, "iu")] as const,
);

export function refinarArea(descricao: string | null | undefined, atual: Categoria): Categoria {
  if (!descricao) return atual;
  let melhor: { area: Categoria; pos: number } | null = null;
  for (const [area, re] of REGEX_POR_AREA) {
    const m = re.exec(descricao);
    if (m && (melhor === null || m.index < melhor.pos)) melhor = { area, pos: m.index };
  }
  return melhor?.area ?? atual;
}

/** Tira do nome a data entre parênteses que algumas etiquetas do Wikidata trazem: "Isabel de França (1764-1794)". */
export function limparNome(nome: string): string {
  const limpo = nome.replace(/\s*\((?:nascid[oa]\s+(?:em\s+)?)?(?:c\.\s*)?\d{3,4}(?:\s*[–-]\s*\d{0,4})?\)\s*$/u, "").trim();
  return limpo.length > 0 ? limpo : nome;
}
