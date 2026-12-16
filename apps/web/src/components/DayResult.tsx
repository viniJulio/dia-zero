import type { Day, SignoData, VidaData } from "@diazero/data";
import type { PlanId, Variant } from "@diazero/shared";
import { forwardRef } from "react";
import { GRUPOS } from "../content";
import { capitalizar, dataPorExtenso } from "../lib/format";
import { Link } from "../lib/router";
import { CapituloGratis } from "./ChapterCards";
import { LockedChapters } from "./LockedChapters";
import { Ornamento } from "./Ornamento";
import { Roda } from "./Roda";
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
  const sig = day.capitulos.signo;
  const signo = sig.status === "ok" ? (sig.data as SignoData) : null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:py-16">
      <header className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
        <div className="max-w-3xl">
          <p className="rotulo">{primeiroNome ? `${primeiroNome}, este é o seu dia` : "Este é o seu dia"}</p>
          <h1 ref={headingRef} tabIndex={-1} className="titulo mt-4 text-5xl outline-none sm:text-7xl">
            {semana && <>{semana},<br /></>}
            <span className="brilho-ouro">{dataPorExtenso(day.nascimento)}</span>
          </h1>
          <p className="mt-5 text-lg text-mist">
            Em {day.municipio.nome}, {day.municipio.uf}
            {day.hora ? `, às ${day.hora}` : ""}.
          </p>
        </div>
        <Roda className="mx-auto hidden size-64 md:block lg:size-72">
          {signo && (
            <text x="200" y="200" textAnchor="middle" dominantBaseline="central" fontSize="92" fill="#f0c36b" className="glifo">
              {signo.solar.signo.simbolo}
            </text>
          )}
        </Roda>
      </header>

      {recarregando && (
        <p role="status" className="mt-6 rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-ivory">
          Buscando de novo nas fontes…
        </p>
      )}

      {GRUPOS.map((g) => (
        <section key={g.rotulo} className="mt-14" aria-labelledby={`grupo-${g.rotulo}`}>
          <p className="rotulo">{g.rotulo}</p>
          <h2 id={`grupo-${g.rotulo}`} className="titulo mt-2 text-3xl sm:text-4xl">
            {g.titulo}
          </h2>
          <Ornamento className="mt-4 max-w-md" />
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {g.capitulos.map(({ id, largo }) => (
              <CapituloGratis key={id} cap={day.capitulos[id]} onRetry={onRetry} largo={largo} />
            ))}
          </div>
        </section>
      ))}

      <div className="mt-16">
        <ShareCard day={day} primeiroNome={primeiroNome} variant={variant} />
      </div>

      <div id="selados" className="mt-16 scroll-mt-20">
        <LockedChapters day={day} variant={variant} onJoin={onJoin} />
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onNew} className="botao-fantasma">
          Descobrir outro dia
        </button>
        <Link to="inicio" className="rounded-full px-5 py-3 font-semibold text-mist underline-offset-4 hover:text-gold hover:underline">
          Voltar ao início
        </Link>
      </div>
      <p className="mt-6 max-w-2xl text-sm text-mist">
        Nada do que você digitou é guardado por nós. A data e a cidade servem só para montar esta página.
        Astrologia, zodíaco chinês e numerologia são tradição e entretenimento: não têm comprovação científica nem preveem o futuro.
      </p>
    </div>
  );
});
