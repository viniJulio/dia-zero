import type {
  Categoria,
  Chapter,
  ChapterOk,
  ChapterUnavailable,
  ChinesData,
  ClimaData,
  DolarData,
  EpocaData,
  FamososData,
  LuaData,
  NumeroData,
  Quality,
  SalarioData,
  SignoData,
  VidaData,
} from "@diazero/data";
import type { ReactNode } from "react";
import { CHAPTER_UI } from "../content";
import { capitalizar, dataCurta, mesPorExtenso, numero, reais, valorNaMoeda } from "../lib/format";
import { Icon, type IconName } from "./Icon";
import { MoonPhase } from "./MoonPhase";

/** Rótulo de qualidade: o usuário precisa saber se o dado é medido, calculado, estimado ou tradição. */
const QUALIDADE: Record<Quality, { rotulo: string; ajuda: string; classe: string }> = {
  official: { rotulo: "Dado oficial", ajuda: "Série publicada por um órgão público.", classe: "border-aurora/40 bg-aurora/10 text-aurora" },
  calculated: { rotulo: "Calculado", ajuda: "Calculado por nós com fórmulas conhecidas.", classe: "border-violet/40 bg-violet/10 text-violet" },
  estimated: { rotulo: "Estimativa", ajuda: "Estimativa de modelo, não uma medição do local.", classe: "border-gold/40 bg-gold/10 text-gold" },
  crowdsourced: { rotulo: "Colaborativo", ajuda: "Registro feito por voluntários (Wikipédia e Wikidata).", classe: "border-gold/40 bg-gold/10 text-gold" },
  symbolic: {
    rotulo: "Cálculo + tradição",
    ajuda: "A posição ou a data é calculada; o significado vem da tradição e é entretenimento, sem comprovação científica.",
    classe: "border-rose/40 bg-rose/10 text-rose",
  },
};

function Destaque({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`titulo text-4xl sm:text-[2.7rem] ${className}`}>{children}</p>;
}

function Linha({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-2 leading-relaxed text-mist ${className}`}>{children}</p>;
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="rounded-full border border-gold/25 bg-white/5 px-3 py-1 text-sm text-ivory">{children}</span>;
}

function Casca({ cap, children, largo = false }: { cap: ChapterOk; children: ReactNode; largo?: boolean }) {
  const ui = CHAPTER_UI[cap.id];
  const q = QUALIDADE[cap.quality];
  return (
    <article className={`cartao flex flex-col p-6 sm:p-7 ${largo ? "md:col-span-2" : ""}`} aria-labelledby={`cap-${cap.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold ring-1 ring-gold/25">
            <Icon name={ui.icon} />
          </span>
          <h3 id={`cap-${cap.id}`} className="font-display text-2xl font-semibold leading-tight text-ivory">
            {ui.title}
          </h3>
        </div>
        <span title={q.ajuda} className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${q.classe}`}>
          {q.rotulo}
        </span>
      </header>
      <div className="mt-5 flex-1">{children}</div>
      <footer className="mt-6 border-t border-gold/15 pt-4 text-sm text-mist">
        {cap.notes.length > 0 && (
          <ul className="mb-2 space-y-1">
            {cap.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p>
          <span className="font-semibold text-ivory">Fonte: </span>
          {cap.sources.map((s, i) => (
            <span key={s.name}>
              {i > 0 && "; "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gold">
                {s.name}
              </a>
            </span>
          ))}
        </p>
      </footer>
    </article>
  );
}

/* ---------- signo ---------- */

function GlifoDoSigno({ simbolo, className = "size-32 text-7xl" }: { simbolo: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`glifo relative grid shrink-0 place-items-center rounded-full text-gold ring-1 ring-gold/40 ${className}`}
      style={{ backgroundImage: "radial-gradient(circle at 30% 25%, rgba(157,125,255,0.45), rgba(21,18,47,0.9) 70%)", boxShadow: "0 0 40px -6px rgba(157,125,255,0.55)" }}
    >
      {simbolo}
    </span>
  );
}

function Signo({ d }: { d: SignoData }) {
  const s = d.solar.signo;
  const incerto = d.solar.incerto && d.solar.mudancaNoDia;
  const alt = d.solar.alternativa;
  const lua = d.lua;
  return (
    <div>
      {incerto && alt && (
        <p role="note" className="mb-5 rounded-xl border border-gold/35 bg-gold/10 px-4 py-3 text-sm text-ivory">
          <strong className="text-gold">Dia de virada.</strong> Neste dia o Sol passou de {d.solar.mudancaNoDia!.de.nome} para {d.solar.mudancaNoDia!.para.nome} às{" "}
          {d.solar.mudancaNoDia!.horaLocal} (horário local). Sem a hora do seu nascimento, não dá para saber qual é o seu. Mostramos {s.nome} (meio-dia) e,
          abaixo, também {alt.nome}.
        </p>
      )}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <GlifoDoSigno simbolo={s.simbolo} />
        <div className="min-w-0">
          <p className="rotulo">Sol em</p>
          <Destaque className="mt-1">
            <span className="brilho-ouro">{s.nome}</span>
            <span className="ml-3 font-sans text-lg font-medium text-mist">{String(d.solar.grau).replace(".", ",")}°</span>
          </Destaque>
          <ul className="mt-3 flex flex-wrap gap-2">
            <li><Chip>Elemento {s.elemento}</Chip></li>
            <li><Chip>{s.modalidade}</Chip></li>
            <li><Chip>Regente: {s.regente}</Chip></li>
            <li><Chip>No Brasil, o Sol está em {s.nome} no {s.estacaoNoBrasil}</Chip></li>
          </ul>
        </div>
      </div>
      <p className="mt-5 text-lg leading-relaxed text-ivory/90">{s.perfil}</p>
      <dl className="mt-4 grid gap-3 text-[0.97rem] sm:grid-cols-2">
        <div className="rounded-xl bg-white/5 p-4">
          <dt className="rotulo text-[0.65rem]">Dom</dt>
          <dd className="mt-1 text-ivory">{s.dom}</dd>
        </div>
        <div className="rounded-xl bg-white/5 p-4">
          <dt className="rotulo text-[0.65rem]">Aprendizado</dt>
          <dd className="mt-1 text-ivory">{s.desafio}</dd>
        </div>
      </dl>

      {incerto && alt && (
        <div className="mt-4 rounded-xl border border-gold/25 p-4">
          <p className="flex items-center gap-3">
            <span aria-hidden="true" className="glifo text-3xl text-gold">{alt.simbolo}</span>
            <span className="font-display text-2xl font-semibold text-ivory">Ou {alt.nome}</span>
          </p>
          <p className="mt-2 text-mist">{alt.perfil}</p>
        </div>
      )}

      <div className="mt-6 grid gap-4 border-t border-gold/15 pt-6 md:grid-cols-2">
        <div>
          <p className="rotulo">Lua em</p>
          <p className="mt-1 flex items-center gap-3 font-display text-3xl font-semibold text-ivory">
            <span aria-hidden="true" className="glifo text-3xl text-gold">{lua.signo.simbolo}</span>
            {lua.incerto && lua.mudancaNoDia ? `${lua.mudancaNoDia.de.nome} ou ${lua.mudancaNoDia.para.nome}` : lua.signo.nome}
          </p>
          <p className="mt-2 text-mist">
            {lua.incerto && lua.mudancaNoDia
              ? `A Lua passou de ${lua.mudancaNoDia.de.nome} para ${lua.mudancaNoDia.para.nome} às ${lua.mudancaNoDia.horaLocal} (horário local). Com a hora do nascimento, dá para saber qual vale.`
              : lua.leitura}
          </p>
        </div>
        <div className="rounded-xl bg-violet/10 p-4 ring-1 ring-violet/25">
          <p className="rotulo text-violet">Curiosidade</p>
          <p className="mt-2 text-[0.97rem] leading-relaxed text-ivory/90">
            {d.constelacaoDiferente ? (
              <>
                O seu signo é {s.nome}, mas no céu de verdade o Sol estava na constelação de <strong>{d.constelacaoDoSol}</strong>. Os signos foram
                desenhados há mais de dois mil anos e, de lá para cá, o céu “escorregou” (precessão dos equinócios).
              </>
            ) : (
              <>
                Hoje é raro, mas no seu nascimento o Sol estava mesmo na constelação de <strong>{d.constelacaoDoSol}</strong>, a mesma do seu signo.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- animal chinês ---------- */

function Chines({ d }: { d: ChinesData }) {
  return (
    <div>
      <p className="rotulo">{d.polaridade} · ano lunar {d.anoLunar}</p>
      <Destaque className="mt-1">
        <span className="brilho-ouro">{d.animal.nome}</span> <span className="italic text-ivory">de {d.elemento.nome}</span>
      </Destaque>
      <p className="mt-4 leading-relaxed text-ivory/90">{d.animal.texto}</p>
      <Linha>{d.elemento.texto}</Linha>
      <Linha>O ano lunar {d.anoLunar} começou em {dataCurta(d.anoNovo)}, o Ano-Novo Chinês.</Linha>
    </div>
  );
}

/* ---------- número da vida ---------- */

function Numero({ d }: { d: NumeroData }) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <span
        className="grid size-28 shrink-0 place-items-center rounded-2xl font-display text-7xl font-semibold text-gold ring-1 ring-gold/40"
        style={{ backgroundImage: "radial-gradient(circle at 30% 25%, rgba(157,125,255,0.35), rgba(21,18,47,0.9) 70%)" }}
        aria-label={`Número ${d.numero}`}
      >
        {d.numero}
      </span>
      <div>
        <p className="rotulo">{d.mestre ? "Caminho de vida · número mestre" : "Caminho de vida"}</p>
        <Destaque className="mt-1">{d.titulo.replace(/ \(número mestre\)/, "")}</Destaque>
        <p className="mt-3 leading-relaxed text-ivory/90">{d.texto}</p>
        <details className="mt-4 text-sm text-mist">
          <summary className="cursor-pointer font-semibold text-gold">Ver a conta</summary>
          <ul className="mt-2 space-y-1">
            {d.conta.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

/* ---------- famosos ---------- */

const ICONE_DA_AREA: Record<Categoria, IconName> = {
  cinema: "clapper",
  musica: "music",
  esporte: "trophy",
  letras: "file",
  ciencia: "orbit",
  politica: "flag",
  outros: "users",
};

function Famosos({ d }: { d: FamososData }) {
  const [mm, dd] = d.diaEMes.split("-");
  const mes = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"][Number(mm) - 1];
  return (
    <div>
      <p className="text-lg text-ivory/90">
        Estas pessoas também fazem aniversário em <strong className="text-gold">{Number(dd)} de {mes}</strong>:
      </p>
      <ul className="mt-4 divide-y divide-gold/15">
        {d.destaques.map((f) => (
          <li key={f.id} className="flex items-start gap-4 py-3.5">
            <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-violet/15 text-violet ring-1 ring-violet/30">
              <Icon name={ICONE_DA_AREA[f.area]} className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-2xl font-semibold leading-tight text-ivory">
                <a href={f.url} target="_blank" rel="noopener noreferrer" className="hover:text-gold">
                  {f.nome}
                </a>{" "}
                <span className="font-sans text-base font-normal text-mist">· {f.ano}</span>
              </p>
              <p className="mt-0.5 text-[0.95rem] text-mist">
                {f.areaTitulo}
                {f.brasileiro ? " · Brasil" : ""}
                {f.descricao ? ` · ${f.descricao}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {d.restantes.total > 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/5 p-4 text-[0.95rem] text-mist">
          <Icon name="lock" className="mt-0.5 size-4 shrink-0 text-gold" />
          <span>
            Mais <strong className="text-ivory">{d.restantes.total} pessoas</strong> fazem parte do capítulo completo (
            {d.restantes.porArea.map((g) => `${g.quantidade} em ${g.titulo}`).join(", ")}).
          </span>
        </p>
      )}
    </div>
  );
}

/* ---------- Brasil na época ---------- */

function Estrelas({ n, de }: { n: number; de: number }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`${n} de ${de} títulos`}>
      {Array.from({ length: de }, (_, i) => (
        <Icon key={i} name="trophy" className={`size-6 ${i < n ? "text-gold" : "text-mist/30"}`} />
      ))}
    </span>
  );
}

function fraseDaCopa(c: NonNullable<EpocaData["copas"]["copaMaisProxima"]>): string {
  if (c.dias === 0) return `Você nasceu no dia da final da Copa de ${c.ano} (campeão: ${c.campeao}).`;
  const n = Math.abs(c.dias);
  const un = n === 1 ? "dia" : "dias";
  return c.dias > 0
    ? `Você nasceu ${n} ${un} antes da final da Copa de ${c.ano} (campeão: ${c.campeao}).`
    : `Você nasceu ${n} ${un} depois da final da Copa de ${c.ano} (campeão: ${c.campeao}).`;
}

function Epoca({ d }: { d: EpocaData }) {
  const p = d.presidente;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl bg-white/5 p-5">
        <p className="rotulo text-[0.65rem]">Presidente do Brasil</p>
        {p ? (
          <>
            <p className="mt-2 font-display text-3xl font-semibold leading-tight text-ivory">{p.nome}</p>
            <p className="mt-2 text-sm text-mist">
              No cargo desde {dataCurta(p.inicio)}
              {p.fim ? `, até ${dataCurta(p.fim)}` : ", até hoje"}.
            </p>
          </>
        ) : (
          <p className="mt-2 text-mist">Sem registro para esta data.</p>
        )}
      </div>
      <div className="rounded-xl bg-white/5 p-5">
        <p className="rotulo text-[0.65rem]">Sua geração</p>
        <p className="mt-2 font-display text-3xl font-semibold leading-tight text-ivory">{d.geracao.nome}</p>
        <p className="mt-2 text-sm text-mist">
          Nascidos em {d.geracao.faixa}. {d.geracao.texto}
        </p>
      </div>
      <div className="rounded-xl bg-white/5 p-5">
        <p className="rotulo text-[0.65rem]">Copas do Mundo</p>
        <p className="mt-2 flex items-center gap-3">
          <Estrelas n={d.copas.titulosDoBrasil} de={5} />
        </p>
        <p className="mt-2 text-sm text-mist">
          {d.copas.titulosDoBrasil === 0
            ? "Quando você nasceu, o Brasil ainda não tinha sido campeão do mundo."
            : `Quando você nasceu, o Brasil tinha ${d.copas.titulosDoBrasil} ${d.copas.titulosDoBrasil === 1 ? "título" : "títulos"} mundiais (${d.copas.anosDosTitulos.join(", ")}).`}
          {d.copas.campeaoEmExercicio && ` O campeão do mundo era ${d.copas.campeaoEmExercicio.pais} (${d.copas.campeaoEmExercicio.ano}).`}
        </p>
        {d.copas.copaMaisProxima && <p className="mt-2 text-sm text-gold">{fraseDaCopa(d.copas.copaMaisProxima)}</p>}
      </div>
    </div>
  );
}

/* ---------- lua, vida, dólar, salário, clima ---------- */

function Lua({ d }: { d: LuaData }) {
  return (
    <div className="flex items-center gap-5">
      <MoonPhase p={d.anguloDeFase / 360} label={`${d.fase}, ${d.iluminacaoPercentual}% iluminada`} className="size-24 shrink-0" />
      <div>
        <Destaque className="text-[2.2rem]">{d.fase}</Destaque>
        <Linha>
          {d.iluminacaoPercentual}% iluminada · {numero(d.idadeDaLuaEmDias, 1)} dias desde a lua nova
        </Linha>
        {d.luaNovaAnterior && <Linha>Lua nova anterior: {dataCurta(d.luaNovaAnterior)}.</Linha>}
        <Linha>
          Calculada para as {d.horaLocal}
          {d.horaInformada ? "" : " (meio-dia, porque a hora não foi informada)"}.
        </Linha>
      </div>
    </div>
  );
}

function Vida({ d }: { d: VidaData }) {
  const p = d.proximoAniversario;
  return (
    <div>
      <Destaque>{numero(d.diasVividos)} dias</Destaque>
      <Linha>de vida até hoje. Você nasceu numa {d.diaDaSemana}.</Linha>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {(
          [
            ["Semanas", numero(d.semanasVividas)],
            ["Anos completos", numero(d.anosCompletos)],
            ["Voltas da Terra ao redor do Sol", numero(d.voltasDaTerraAoSol, 2)],
            ["Ciclos da Lua", numero(d.ciclosDaLua, 1)],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt className="text-mist">{k}</dt>
            <dd className="font-display text-2xl font-semibold text-gold">{v}</dd>
          </div>
        ))}
      </dl>
      <Linha>
        {p.diasRestantes === 0
          ? `Hoje é o seu aniversário: você completa ${p.idadeQueVaiCompletar} anos!`
          : `Próximo aniversário: ${dataCurta(p.data)} (${p.diaDaSemana}), daqui a ${numero(p.diasRestantes)} dias, quando você completa ${p.idadeQueVaiCompletar} anos.`}
      </Linha>
    </div>
  );
}

function Dolar({ d }: { d: DolarData }) {
  const moedaAntiga = d.moeda.code !== "BRL";
  return (
    <div>
      <Destaque>US$ 1 = {valorNaMoeda(d.valorNaMoedaDaEpoca, d.moeda.symbol)}</Destaque>
      <Linha>
        {d.tipo === "diaria"
          ? `Cotação de venda de ${dataCurta(d.dataDaCotacao ?? "")}.`
          : `Média do mês de ${mesPorExtenso(d.mesDaMedia ?? "")}: nessa época o Banco Central só publicou a média mensal.`}
        {moedaAntiga && ` Valor em ${d.moeda.name}, a moeda daquele tempo.`}
      </Linha>
      <Linha>
        Hoje, US$ 1 = {reais(d.cotacaoAtual.valor)} (cotação de {dataCurta(d.cotacaoAtual.data)}).
        {d.vezesEmReais !== null && ` Em reais, hoje ele vale ${numero(d.vezesEmReais, 1)} vezes o que valia quando você nasceu.`}
      </Linha>
    </div>
  );
}

function Salario({ d }: { d: SalarioData }) {
  const nominal = d.nominalNaMoedaDaEpoca;
  return (
    <div>
      {nominal ? (
        <>
          <Destaque>{valorNaMoeda(nominal.valor, nominal.moeda.symbol)}</Destaque>
          <Linha>era o salário mínimo em {mesPorExtenso(d.mes)}, em {nominal.moeda.name}.</Linha>
        </>
      ) : (
        d.realEmReaisDeHoje !== null && (
          <>
            <Destaque>{reais(d.realEmReaisDeHoje)}</Destaque>
            <Linha>era o poder de compra do salário mínimo de {mesPorExtenso(d.mes)}, em reais de hoje.</Linha>
          </>
        )
      )}
      {nominal && d.realEmReaisDeHoje !== null && (
        <Linha>
          Corrigido pela inflação, equivale a <strong className="text-ivory">{reais(d.realEmReaisDeHoje)}</strong> em reais de {mesPorExtenso(d.mesDeReferencia)}.
        </Linha>
      )}
      {d.proporcaoDoSalarioAtual !== null && (
        <Linha>
          Isso é {numero(d.proporcaoDoSalarioAtual * 100)}% do que o salário mínimo atual ({reais(d.salarioMinimoAtual.valor)}) compra.
        </Linha>
      )}
    </div>
  );
}

function Clima({ d }: { d: ClimaData }) {
  return (
    <div>
      <Destaque>{numero(d.temperaturaMedia, 1)} °C</Destaque>
      <Linha>de temperatura média, com máxima de {numero(d.temperaturaMaxima, 1)} °C e mínima de {numero(d.temperaturaMinima, 1)} °C.</Linha>
      <Linha>
        {capitalizar(d.resumoDaChuva)}: {numero(d.chuvaMm, 1)} mm de chuva no dia.
      </Linha>
    </div>
  );
}

/* ---------- capítulo pronto ou indisponível ---------- */

function Indisponivel({ cap, onRetry, largo }: { cap: ChapterUnavailable; onRetry?: () => void; largo?: boolean }) {
  const ui = CHAPTER_UI[cap.id];
  return (
    <article className={`flex flex-col rounded-2xl border border-dashed border-gold/30 bg-white/[0.03] p-6 ${largo ? "md:col-span-2" : ""}`} aria-labelledby={`cap-${cap.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-mist">
          <Icon name={ui.icon} />
        </span>
        <h3 id={`cap-${cap.id}`} className="font-display text-2xl font-semibold text-ivory">
          {ui.title}
        </h3>
      </header>
      <p className="mt-4 text-mist">
        <strong className="text-ivory">{cap.retryable ? "Não deu para trazer agora. " : "Indisponível. "}</strong>
        {cap.reason}
      </p>
      {cap.retryable && onRetry && (
        <button type="button" onClick={onRetry} className="botao-fantasma mt-4 self-start !px-5 !py-2.5 text-sm">
          Tentar de novo
        </button>
      )}
    </article>
  );
}

export function CapituloGratis({ cap, onRetry, largo = false }: { cap: Chapter; onRetry?: () => void; largo?: boolean }) {
  if (cap.status === "unavailable") return <Indisponivel cap={cap} onRetry={onRetry} largo={largo} />;
  if (cap.status !== "ok") return null; // um capítulo gratuito nunca vem selado
  const c = (conteudo: ReactNode) => (
    <Casca cap={cap} largo={largo}>
      {conteudo}
    </Casca>
  );
  switch (cap.id) {
    case "lua":
      return c(<Lua d={cap.data as LuaData} />);
    case "signo":
      return c(<Signo d={cap.data as SignoData} />);
    case "chines":
      return c(<Chines d={cap.data as ChinesData} />);
    case "numero":
      return c(<Numero d={cap.data as NumeroData} />);
    case "famosos":
      return c(<Famosos d={cap.data as FamososData} />);
    case "epoca":
      return c(<Epoca d={cap.data as EpocaData} />);
    case "vida_em_numeros":
      return c(<Vida d={cap.data as VidaData} />);
    case "dolar":
      return c(<Dolar d={cap.data as DolarData} />);
    case "salario_minimo":
      return c(<Salario d={cap.data as SalarioData} />);
    case "clima":
      return c(<Clima d={cap.data as ClimaData} />);
    default:
      return null;
  }
}
