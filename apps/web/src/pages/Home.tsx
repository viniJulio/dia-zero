import { PLAN_IDS, formatBRL, priceCentsFor, type PlanId, type Variant } from "@diazero/shared";
import { useEffect, useRef } from "react";
import { Icon } from "../components/Icon";
import { MoonRow } from "../components/MoonRow";
import { Ornamento } from "../components/Ornamento";
import { Roda } from "../components/Roda";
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
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/5 px-4 py-1.5 font-rotulo text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
              Parte gratuita no ar · compra em breve
            </p>
            <h1 className="titulo mt-7 text-6xl sm:text-7xl lg:text-[5.4rem]">
              O dia em que você nasceu, <em className="brilho-ouro font-medium italic">escrito nas estrelas</em> e nos números.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-mist">
              Descubra o seu signo e a Lua do seu nascimento, o seu animal chinês, as pessoas famosas que fazem aniversário com você, o presidente do Brasil, o
              dólar, o salário mínimo e o clima daquele dia. É de graça e não precisa de cadastro.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="descobrir" className="botao-ouro">
                Descubra o seu dia, de graça
              </Link>
              <button type="button" onClick={() => onJoin()} className="botao-fantasma">
                Entrar na lista de espera
              </button>
            </div>
            <p className="mt-5 text-sm text-mist">Sem cartão e sem cadastro para a parte gratuita.</p>
          </div>

          <figure className="relative mx-auto w-full max-w-md">
            <Roda className="w-full animate-float">
              {/* lua crescente no centro */}
              <path d="M214 150a58 58 0 1 0 36 100 46 46 0 0 1-36-100Z" fill="url(#hero-lua)" />
              <defs>
                <linearGradient id="hero-lua" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fbe3a5" />
                  <stop offset="1" stopColor="#d9a645" />
                </linearGradient>
              </defs>
              <path d="M262 156l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#c9b6ff" />
            </Roda>
            <figcaption className="sr-only">Ilustração: a roda do zodíaco ao redor de uma lua crescente.</figcaption>
          </figure>
        </div>
      </section>

      {/* O QUE VOCÊ VAI DESCOBRIR */}
      <section id="descobrir" className="scroll-mt-16 border-y border-gold/15 bg-void-2/70 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <p className="rotulo">O que há dentro</p>
          <h2 className="titulo mt-3 max-w-2xl text-5xl sm:text-6xl">O que você vai descobrir sobre o seu dia</h2>
          <p className="mt-5 max-w-2xl text-lg text-mist">
            Uma parte já é de graça. A outra abrirá quando você quiser guardar ou presentear. Nem tudo estará pronto no primeiro dia: abrimos cada capítulo
            conforme confirmamos as fontes dos dados. O que é astronomia, a gente calcula; o que é tradição (signos, animal chinês, numerologia), a gente avisa.
          </p>

          <h3 className="mt-12 flex items-center gap-3 font-rotulo text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            <span className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1">Grátis</span> já funciona
          </h3>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FREE_CHAPTERS.map((c) => (
              <li key={c.title} className="cartao p-5">
                <span className="grid size-11 place-items-center rounded-xl bg-gold/10 text-gold ring-1 ring-gold/25">
                  <Icon name={c.icon} />
                </span>
                <p className="mt-4 font-display text-2xl font-semibold text-ivory">{c.title}</p>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-mist">{c.text}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-14 flex items-center gap-3 font-rotulo text-xs font-semibold uppercase tracking-[0.22em] text-violet">
            <span className="rounded-full border border-violet/50 bg-violet/15 px-3 py-1">Completo</span> para guardar e presentear
          </h3>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FULL_CHAPTERS.map((c) => (
              <li key={c.title} className="cartao-destaque !rounded-2xl p-5">
                <span className="grid size-11 place-items-center rounded-xl bg-violet/20 text-violet ring-1 ring-violet/40">
                  <Icon name={c.icon} />
                </span>
                <p className="mt-4 font-display text-2xl font-semibold text-ivory">{c.title}</p>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-mist">{c.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* COMO VAI FUNCIONAR */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <p className="rotulo">Três passos</p>
          <h2 className="titulo mt-3 text-5xl sm:text-6xl">Como vai funcionar</h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative border-t border-gold/40 pt-5">
                <span className="brilho-ouro font-display text-6xl font-semibold" aria-hidden="true">
                  {i + 1}
                </span>
                <p className="mt-2 font-display text-2xl font-semibold text-ivory">{s.title}</p>
                <p className="mt-1.5 text-mist">{s.text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-ivory">
              <Icon name="gift" className="size-5 text-gold" /> Pensado para presentear:
            </span>
            {OCCASIONS.map((o) => (
              <span key={o} className="rounded-full border border-gold/25 bg-white/5 px-3.5 py-1.5 text-sm text-ivory">
                {o}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PREÇOS (teste de demanda) */}
      <section id="precos" className="scroll-mt-16 border-y border-gold/15 bg-void-2/70 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <MoonRow className="mb-8 h-5 w-64 text-ivory" />
          <h2 className="titulo max-w-2xl text-5xl sm:text-6xl">Qual destes faria sentido para você?</h2>
          <p className="mt-5 max-w-2xl text-lg text-mist">
            Ainda <strong className="font-semibold text-ivory">não estamos vendendo</strong>. Estes são valores de teste: toque no que te interessa e deixe seu
            e-mail. Não cobramos nada agora e isso nos ajuda a decidir o que construir primeiro. Previsto: pagamento único por Pix ou cartão, sem assinatura.
          </p>

          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLAN_IDS.map((id) => {
              const copy = PLAN_COPY[id];
              return (
                <li key={id} className="cartao flex flex-col p-6">
                  <h3 className="font-display text-3xl font-semibold text-ivory">{copy.name}</h3>
                  <p className="mt-1 text-sm text-mist">{copy.blurb}</p>
                  <p className="brilho-ouro mt-5 font-display text-5xl font-semibold">{formatBRL(priceCentsFor(id, variant))}</p>
                  <p className="mt-0.5 text-sm text-mist">valor de teste · pagamento único</p>
                  <ul className="mt-5 flex-1 space-y-2.5 text-[0.95rem] text-ivory">
                    {copy.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Icon name="check" className="mt-0.5 size-4 shrink-0 text-gold" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => onJoin(id)} className="botao-fantasma mt-6 !py-3">
                    Tenho interesse
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* COMPROMISSOS */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <p className="rotulo">Transparência</p>
          <h2 className="titulo mt-3 max-w-2xl text-5xl sm:text-6xl">Nosso compromisso com você</h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { t: "Fonte à vista", d: "Cada informação mostra de onde veio, para você conferir." },
              { t: "Estrela é estrela, tradição é tradição", d: "As posições dos astros são calculadas. O que cada signo significa é tradição e diversão, e nós avisamos qual é qual." },
              { t: "Só o necessário", d: "Sem cookies de rastreamento e sem vender seus dados. Guardamos apenas o que o serviço precisa." },
            ].map((x) => (
              <li key={x.t} className="border-l border-gold/40 pl-5">
                <p className="font-display text-3xl font-semibold text-ivory">{x.t}</p>
                <p className="mt-2 text-mist">{x.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-gold/15 bg-void-2/70 py-20">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="titulo text-5xl sm:text-6xl">Perguntas frequentes</h2>
          <Ornamento className="mt-4" />
          <div className="mt-6 divide-y divide-gold/15">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-ivory [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Icon name="chevron" className="size-5 shrink-0 text-gold transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 leading-relaxed text-mist">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="px-5 py-20">
        <div className="cartao-destaque relative mx-auto max-w-6xl overflow-hidden px-6 py-16 text-center sm:px-12">
          <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-24 size-80 rounded-full bg-violet/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-gold/15 blur-3xl" />
          <h2 className="titulo relative mx-auto max-w-2xl text-5xl sm:text-6xl">
            Seja a primeira pessoa a abrir <span className="brilho-ouro italic">o seu dia.</span>
          </h2>
          <button type="button" onClick={() => onJoin()} className="botao-ouro relative mt-9">
            Quero ser avisado
          </button>
        </div>
      </section>
    </main>
  );
}
