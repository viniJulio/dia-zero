import { PLAN_IDS, formatBRL, priceCentsFor, type PlanId, type Variant } from "@diazero/shared";
import { useEffect, useRef } from "react";
import { CertificatePreview } from "../components/CertificatePreview";
import { Icon } from "../components/Icon";
import { MoonRow } from "../components/MoonRow";
import { FAQ, FREE_CHAPTERS, FULL_CHAPTERS, OCCASIONS, PLAN_COPY, STEPS } from "../content";
import { track } from "../lib/api";
import { Link } from "../lib/router";

interface Props {
  variant: Variant;
  onJoin: (plan?: PlanId) => void;
}

export function Home({ variant, onJoin }: Props) {
  // Um único evento "view" por carregamento (o React em desenvolvimento executa efeitos duas vezes).
  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    track("view", variant);
  }, [variant]);

  return (
    <main>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/70 px-3.5 py-1.5 text-sm font-medium">
              <span className="size-2 rounded-full bg-dawn" aria-hidden="true" />
              Parte gratuita no ar · compra em breve
            </p>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.02] tracking-tight text-night sm:text-6xl lg:text-7xl">
              O primeiro dia da sua história, <em className="font-medium italic text-dawn-ink">em dados.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Descubra como era o mundo no dia em que alguém nasceu: a lua no céu, o clima, o dólar, o salário mínimo e quantos dias de vida já se passaram.
              É de graça e não precisa de cadastro. Os capítulos completos ainda vão abrir: entre na lista para saber primeiro.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="descobrir"
                className="rounded-full bg-dawn px-7 py-4 text-center text-base font-bold text-night shadow-lg shadow-dawn/30 transition hover:brightness-105"
              >
                Descubra o seu dia, de graça
              </Link>
              <button
                type="button"
                onClick={() => onJoin()}
                className="rounded-full border border-ink/20 px-7 py-4 text-center text-base font-semibold transition hover:bg-white"
              >
                Entrar na lista de espera
              </button>
            </div>
            <p className="mt-4 text-sm text-ink-soft">Sem cartão e sem cadastro para a parte gratuita.</p>
          </div>
          <CertificatePreview />
        </div>
      </section>

      {/* O QUE VOCÊ VAI DESCOBRIR */}
      <section id="descobrir" className="scroll-mt-16 border-y border-ink/10 bg-paper-2 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight text-night sm:text-5xl">
            O que você vai descobrir sobre o seu dia
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            Uma parte já é de graça. A outra abrirá quando você quiser guardar ou presentear. Nem tudo estará pronto no primeiro dia: abrimos cada capítulo
            conforme confirmamos as fontes dos dados.
          </p>

          <h3 className="mt-12 flex items-center gap-3 text-sm font-bold uppercase tracking-[0.18em] text-dawn-ink">
            <span className="rounded-full bg-dawn/20 px-3 py-1">Grátis</span> já funciona
          </h3>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FREE_CHAPTERS.map((c) => (
              <li key={c.title} className="rounded-2xl border border-ink/10 bg-white p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-dawn/15 text-dawn-ink">
                  <Icon name={c.icon} />
                </span>
                <p className="mt-4 font-display text-xl font-semibold text-night">{c.title}</p>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">{c.text}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-12 flex items-center gap-3 text-sm font-bold uppercase tracking-[0.18em] text-night">
            <span className="rounded-full bg-night px-3 py-1 text-paper">Completo</span> para guardar e presentear
          </h3>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FULL_CHAPTERS.map((c) => (
              <li key={c.title} className="rounded-2xl bg-night p-5 text-paper">
                <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-sun">
                  <Icon name={c.icon} />
                </span>
                <p className="mt-4 font-display text-xl font-semibold">{c.title}</p>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-paper/75">{c.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* COMO VAI FUNCIONAR */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-night sm:text-5xl">Como vai funcionar</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative border-t-2 border-night pt-5">
                <span className="font-display text-5xl font-semibold text-dawn" aria-hidden="true">
                  {i + 1}
                </span>
                <p className="mt-2 font-display text-xl font-semibold text-night">{s.title}</p>
                <p className="mt-1.5 text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-night">
              <Icon name="gift" className="size-5 text-dawn-ink" /> Pensado para presentear:
            </span>
            {OCCASIONS.map((o) => (
              <span key={o} className="rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-sm">
                {o}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PREÇOS (teste de demanda) */}
      <section id="precos" className="scroll-mt-16 bg-night py-20 text-paper">
        <div className="mx-auto max-w-6xl px-5">
          <MoonRow className="mb-8 h-5 w-64 text-paper" />
          <h2 className="max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Qual destes faria sentido para você?
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-paper/75">
            Ainda <strong className="font-semibold text-paper">não estamos vendendo</strong>. Estes são valores de teste: toque no que te interessa e deixe seu
            e-mail. Não cobramos nada agora e isso nos ajuda a decidir o que construir primeiro. Previsto: pagamento único por Pix ou cartão, sem assinatura.
          </p>

          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLAN_IDS.map((id) => {
              const copy = PLAN_COPY[id];
              return (
                <li key={id} className="flex flex-col rounded-3xl bg-paper p-6 text-ink">
                  <h3 className="font-display text-2xl font-semibold text-night">{copy.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{copy.blurb}</p>
                  <p className="mt-5 font-display text-4xl font-semibold text-night">{formatBRL(priceCentsFor(id, variant))}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">valor de teste · pagamento único</p>
                  <ul className="mt-5 flex-1 space-y-2.5 text-[0.95rem]">
                    {copy.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Icon name="check" className="mt-0.5 size-4 shrink-0 text-dawn-ink" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => onJoin(id)}
                    className="mt-6 rounded-full bg-night px-5 py-3 font-semibold text-paper transition hover:bg-night-2"
                  >
                    Tenho interesse
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* COMPROMISSOS */}
      <section className="bg-paper-2 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight text-night sm:text-5xl">Nosso compromisso com você</h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { t: "Fonte à vista", d: "Cada informação mostra de onde veio, para você conferir." },
              { t: "Estimativa é estimativa", d: "Quando um dado não foi medido, como o clima de décadas atrás, dizemos com todas as letras." },
              { t: "Só o necessário", d: "Sem cookies de rastreamento e sem vender seus dados. Guardamos apenas o que o serviço precisa." },
            ].map((x) => (
              <li key={x.t}>
                <p className="font-display text-2xl font-semibold text-night">{x.t}</p>
                <p className="mt-2 text-ink-soft">{x.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-night sm:text-5xl">Perguntas frequentes</h2>
          <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-night [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Icon name="chevron" className="size-5 shrink-0 text-ink-soft transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 leading-relaxed text-ink-soft">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-6xl rounded-[2rem] bg-gradient-to-br from-dawn via-dawn to-sun px-6 py-14 text-center sm:px-12">
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight text-night sm:text-5xl">
            Seja a primeira pessoa a abrir o seu dia.
          </h2>
          <button
            type="button"
            onClick={() => onJoin()}
            className="mt-8 rounded-full bg-night px-8 py-4 text-base font-bold text-paper transition hover:bg-night-2"
          >
            Quero ser avisado
          </button>
        </div>
      </section>
    </main>
  );
}
