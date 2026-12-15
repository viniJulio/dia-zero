import type { Chapter, ChapterOk, ChapterUnavailable, ClimaData, DolarData, LuaData, Quality, SalarioData, VidaData } from "@diazero/data";
import type { ReactNode } from "react";
import { CHAPTER_UI } from "../content";
import { capitalizar, dataCurta, mesPorExtenso, numero, reais, valorNaMoeda } from "../lib/format";
import { Icon } from "./Icon";
import { MoonPhase } from "./MoonPhase";

/** Rótulo de qualidade: o usuário precisa saber se o dado é medido, calculado ou estimado. */
const QUALIDADE: Record<Quality, { rotulo: string; ajuda: string; classe: string }> = {
  official: { rotulo: "Dado oficial", ajuda: "Série publicada por um órgão público.", classe: "bg-night/10 text-night" },
  calculated: { rotulo: "Calculado", ajuda: "Calculado por nós com fórmulas conhecidas.", classe: "bg-night/10 text-night" },
  estimated: { rotulo: "Estimativa", ajuda: "Estimativa de modelo, não uma medição do local.", classe: "bg-sun/40 text-night" },
  crowdsourced: { rotulo: "Colaborativo", ajuda: "Registro feito por voluntários (Wikipédia).", classe: "bg-sun/40 text-night" },
};

function Destaque({ children }: { children: ReactNode }) {
  return <p className="font-display text-4xl font-semibold leading-tight tracking-tight text-night sm:text-[2.6rem]">{children}</p>;
}

function Linha({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 leading-relaxed text-ink-soft">{children}</p>;
}

function Casca({ cap, children }: { cap: ChapterOk; children: ReactNode }) {
  const ui = CHAPTER_UI[cap.id];
  const q = QUALIDADE[cap.quality];
  return (
    <article className="flex flex-col rounded-2xl border border-ink/10 bg-white p-6" aria-labelledby={`cap-${cap.id}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-dawn/15 text-dawn-ink">
            <Icon name={ui.icon} />
          </span>
          <h3 id={`cap-${cap.id}`} className="font-display text-xl font-semibold text-night">
            {ui.title}
          </h3>
        </div>
        <span title={q.ajuda} className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${q.classe}`}>
          {q.rotulo}
        </span>
      </header>
      <div className="mt-5 flex-1">{children}</div>
      <footer className="mt-5 border-t border-ink/10 pt-4 text-sm text-ink-soft">
        {cap.notes.length > 0 && (
          <ul className="mb-2 space-y-1">
            {cap.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p>
          <span className="font-semibold text-ink">Fonte: </span>
          {cap.sources.map((s, i) => (
            <span key={s.name}>
              {i > 0 && "; "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                {s.name}
              </a>
            </span>
          ))}
        </p>
      </footer>
    </article>
  );
}

/* ---------- conteúdo de cada capítulo ---------- */

function Lua({ d }: { d: LuaData }) {
  return (
    <div className="flex items-center gap-5">
      <MoonPhase p={d.anguloDeFase / 360} label={`${d.fase}, ${d.iluminacaoPercentual}% iluminada`} className="size-24 shrink-0" />
      <div>
        <Destaque>{d.fase}</Destaque>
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
            <dt className="text-ink-soft">{k}</dt>
            <dd className="font-display text-xl font-semibold text-night">{v}</dd>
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
          Corrigido pela inflação, equivale a <strong className="text-ink">{reais(d.realEmReaisDeHoje)}</strong> em reais de {mesPorExtenso(d.mesDeReferencia)}.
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

function Indisponivel({ cap, onRetry }: { cap: ChapterUnavailable; onRetry?: () => void }) {
  const ui = CHAPTER_UI[cap.id];
  return (
    <article className="flex flex-col rounded-2xl border border-dashed border-ink/25 bg-paper-2/60 p-6" aria-labelledby={`cap-${cap.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink/10 text-ink-soft">
          <Icon name={ui.icon} />
        </span>
        <h3 id={`cap-${cap.id}`} className="font-display text-xl font-semibold text-night">
          {ui.title}
        </h3>
      </header>
      <p className="mt-4 text-ink-soft">
        <strong className="text-ink">{cap.retryable ? "Não deu para trazer agora. " : "Indisponível. "}</strong>
        {cap.reason}
      </p>
      {cap.retryable && onRetry && (
        <button type="button" onClick={onRetry} className="mt-4 self-start rounded-full border border-night px-4 py-2 text-sm font-semibold text-night transition hover:bg-night hover:text-paper">
          Tentar de novo
        </button>
      )}
    </article>
  );
}

export function CapituloGratis({ cap, onRetry }: { cap: Chapter; onRetry?: () => void }) {
  if (cap.status === "unavailable") return <Indisponivel cap={cap} onRetry={onRetry} />;
  if (cap.status !== "ok") return null; // um capítulo gratuito nunca vem selado
  switch (cap.id) {
    case "lua":
      return <Casca cap={cap}><Lua d={cap.data as LuaData} /></Casca>;
    case "vida_em_numeros":
      return <Casca cap={cap}><Vida d={cap.data as VidaData} /></Casca>;
    case "dolar":
      return <Casca cap={cap}><Dolar d={cap.data as DolarData} /></Casca>;
    case "salario_minimo":
      return <Casca cap={cap}><Salario d={cap.data as SalarioData} /></Casca>;
    case "clima":
      return <Casca cap={cap}><Clima d={cap.data as ClimaData} /></Casca>;
    default:
      return null;
  }
}
