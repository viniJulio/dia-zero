import type { Day } from "@diazero/data";
import { formatBRL, priceCentsFor, type PlanId, type Variant } from "@diazero/shared";
import { CHAPTER_UI, LOCKED_ORDER, LOCKED_TEXT } from "../content";
import { track } from "../lib/api";
import { Icon } from "./Icon";

interface Props {
  day: Day;
  variant: Variant;
  onJoin: (plan?: PlanId) => void;
}

/**
 * Capítulos "selados". O conteúdo NÃO está aqui (nem foi calculado): o servidor só avisa que eles existem.
 * Quando a data de nascimento já exclui o capítulo, dizemos isso em vez de tentar vendê-lo.
 */
export function LockedChapters({ day, variant, onJoin }: Props) {
  const itens = LOCKED_ORDER.map((id) => ({ id, cap: day.capitulos[id] })).filter(
    (x): x is { id: (typeof LOCKED_ORDER)[number]; cap: Extract<Day["capitulos"][keyof Day["capitulos"]], { status: "locked" }> } => x.cap.status === "locked",
  );
  const disponiveis = itens.filter((x) => !x.cap.semDadosParaEstaData).length;
  const plano: PlanId = "dia_completo";

  return (
    <section aria-labelledby="titulo-selados" className="rounded-3xl bg-night p-6 text-paper sm:p-10">
      <h2 id="titulo-selados" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        Tem mais no seu dia
      </h2>
      <p className="mt-3 max-w-2xl text-paper/75">
        {disponiveis > 0
          ? `Mais ${disponiveis} ${disponiveis === 1 ? "capítulo está" : "capítulos estão"} guardados para quando você quiser abrir. Eles só são calculados depois do desbloqueio.`
          : "Os capítulos completos dependem de dados que não existem para a sua data. Quando houver outros, avisaremos."}
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map(({ id, cap }) => {
          const ui = CHAPTER_UI[id];
          const semDados = cap.semDadosParaEstaData;
          return (
            <li key={id} className={`rounded-2xl p-5 ${semDados ? "border border-dashed border-paper/25" : "bg-white/10"}`}>
              <div className="flex items-center gap-3">
                <span className={`grid size-10 place-items-center rounded-xl ${semDados ? "bg-white/5 text-paper/50" : "bg-white/10 text-sun"}`}>
                  <Icon name={semDados ? ui.icon : "lock"} />
                </span>
                <p className="font-display text-lg font-semibold leading-tight">{ui.title}</p>
              </div>
              <p className={`mt-3 text-[0.95rem] leading-relaxed ${semDados ? "text-paper/60" : "text-paper/75"}`}>
                {semDados ? <><strong className="font-semibold text-paper/80">Não existe para a sua data. </strong>{semDados}</> : LOCKED_TEXT[id]}
              </p>
            </li>
          );
        })}
      </ul>

      {disponiveis > 0 && (
        <div className="mt-8 flex flex-col gap-4 rounded-2xl bg-paper p-6 text-ink sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-2xl font-semibold text-night">
              Dia Completo · {formatBRL(priceCentsFor(plano, variant))} <span className="text-base font-normal text-ink-soft">(valor de teste)</span>
            </p>
            <p className="mt-1 text-ink-soft">
              <strong className="text-ink">A compra ainda não está aberta.</strong> Deixe seu e-mail e avisamos quando abrir. Não cobramos nada agora.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              track("locked_click", variant, plano);
              onJoin(plano);
            }}
            className="shrink-0 rounded-full bg-dawn px-6 py-3.5 font-bold text-night shadow-lg shadow-dawn/30 transition hover:brightness-105"
          >
            Quero ser avisado
          </button>
        </div>
      )}
    </section>
  );
}
