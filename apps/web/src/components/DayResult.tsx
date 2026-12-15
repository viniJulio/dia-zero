import type { Day, VidaData } from "@diazero/data";
import type { PlanId, Variant } from "@diazero/shared";
import { forwardRef } from "react";
import { FREE_ORDER } from "../content";
import { capitalizar, dataPorExtenso } from "../lib/format";
import { Link } from "../lib/router";
import { CapituloGratis } from "./ChapterCards";
import { LockedChapters } from "./LockedChapters";
import { ShareCard } from "./ShareCard";

interface Props {
  day: Day;
  primeiroNome: string;
  variant: Variant;
  recarregando: boolean;
  onRetry: () => void;
  onNew: () => void;
  onJoin: (plan?: PlanId) => void;
}

export const DayResult = forwardRef<HTMLHeadingElement, Props>(function DayResult(
  { day, primeiroNome, variant, recarregando, onRetry, onNew, onJoin },
  headingRef,
) {
  const vida = day.capitulos.vida_em_numeros;
  const semana = vida.status === "ok" ? capitalizar((vida.data as VidaData).diaDaSemana) : "";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-dawn-ink">{primeiroNome ? `${primeiroNome}, este é o seu dia` : "Este é o seu dia"}</p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-night outline-none sm:text-6xl">
          {semana && <>{semana},<br /></>}
          {dataPorExtenso(day.nascimento)}
        </h1>
        <p className="mt-4 text-lg text-ink-soft">
          Em {day.municipio.nome}, {day.municipio.uf}
          {day.hora ? `, às ${day.hora}` : ""}.
        </p>
      </header>

      {recarregando && (
        <p role="status" className="mt-6 rounded-xl bg-sun/30 px-4 py-3 text-night">
          Buscando de novo nas fontes…
        </p>
      )}

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {FREE_ORDER.map((id) => (
          <CapituloGratis key={id} cap={day.capitulos[id]} onRetry={onRetry} />
        ))}
      </div>

      <div className="mt-12">
        <ShareCard day={day} primeiroNome={primeiroNome} variant={variant} />
      </div>

      <div className="mt-12">
        <LockedChapters day={day} variant={variant} onJoin={onJoin} />
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onNew} className="rounded-full border border-night px-6 py-3 font-semibold text-night transition hover:bg-night hover:text-paper">
          Descobrir outro dia
        </button>
        <Link to="inicio" className="rounded-full px-5 py-3 font-semibold text-ink-soft underline-offset-4 hover:underline">
          Voltar ao início
        </Link>
      </div>
      <p className="mt-6 max-w-2xl text-sm text-ink-soft">
        Nada do que você digitou é guardado por nós. A data e a cidade servem só para montar esta página.
      </p>
    </div>
  );
});
