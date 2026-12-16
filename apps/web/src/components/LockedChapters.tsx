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
    <section aria-labelledby="titulo-selados" className="cartao-destaque relative overflow-hidden p-6 sm:p-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-violet/25 blur-3xl" />
      <p className="rotulo relative">Capítulos selados</p>
      <h2 id="titulo-selados" className="titulo relative mt-2 text-4xl sm:text-5xl">
        Tem <span className="italic brilho-ouro">mais</span> no seu dia
      </h2>
      <p className="relative mt-3 max-w-2xl text-mist">
        {disponiveis > 0
          ? `Mais ${disponiveis} ${disponiveis === 1 ? "capítulo está guardado" : "capítulos estão guardados"} para quando você quiser abrir. Eles só são calculados depois do desbloqueio.`
          : "Os capítulos completos dependem de dados que não existem para a sua data. Quando houver outros, avisaremos."}
      </p>

      <ul className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map(({ id, cap }) => {
          const ui = CHAPTER_UI[id];
          const semDados = cap.semDadosParaEstaData;
          return (
            <li key={id} className={`rounded-2xl p-5 ${semDados ? "border border-dashed border-ivory/20" : "border border-gold/20 bg-white/[0.06]"}`}>
              <div className="flex items-center gap-3">
                <span className={`grid size-10 place-items-center rounded-xl ${semDados ? "bg-white/5 text-mist/60" : "bg-gold/10 text-gold ring-1 ring-gold/25"}`}>
                  <Icon name={semDados ? ui.icon : "lock"} />
                </span>
                <p className="font-display text-xl font-semibold leading-tight text-ivory">{ui.title}</p>
              </div>
              <p className={`mt-3 text-[0.95rem] leading-relaxed ${semDados ? "text-mist/80" : "text-mist"}`}>
                {semDados ? <><strong className="font-semibold text-ivory/80">Não existe para a sua data. </strong>{semDados}</> : LOCKED_TEXT[id]}
              </p>
            </li>
          );
        })}
      </ul>

      {disponiveis > 0 && (
        <div className="relative mt-8 flex flex-col gap-5 rounded-2xl border border-gold/30 bg-void/60 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-3xl font-semibold text-ivory">
              Dia Completo · <span className="brilho-ouro">{formatBRL(priceCentsFor(plano, variant))}</span>{" "}
              <span className="font-sans text-base font-normal text-mist">(valor de teste)</span>
            </p>
            <p className="mt-1 text-mist">
              <strong className="text-ivory">A compra ainda não está aberta.</strong> Deixe seu e-mail e avisamos quando abrir. Não cobramos nada agora.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              track("locked_click", variant, plano);
              onJoin(plano);
            }}
            className="botao-ouro shrink-0"
          >
            Quero ser avisado
          </button>
        </div>
      )}
    </section>
  );
}
