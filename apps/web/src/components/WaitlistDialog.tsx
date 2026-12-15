import { WAITLIST_CONSENT_TEXT, formatBRL, priceCentsFor, type PlanId, type Variant } from "@diazero/shared";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { PLAN_COPY } from "../content";
import { joinWaitlist, track } from "../lib/api";
import { DEMO } from "../lib/env";
import { Link } from "../lib/router";
import { Icon } from "./Icon";

type Status = "idle" | "sending" | "done" | "invalid" | "rate_limited" | "unavailable" | "preview" | "demo";

const ERRORS: Partial<Record<Status, string>> = {
  invalid: "Confira o e-mail digitado e tente de novo.",
  rate_limited: "Muitas tentativas seguidas. Espere um minuto e tente novamente.",
  unavailable: "Não conseguimos salvar agora. Tente novamente em instantes.",
  demo: "Esta é uma versão de demonstração: o cadastro de e-mail está desativado e nada é coletado.",
  preview: "Esta é uma prévia do site: o cadastro de e-mail só funciona no site publicado. Nada foi enviado nem guardado.",
};

interface Props {
  open: boolean;
  plan?: PlanId;
  variant: Variant;
  onClose: () => void;
}

export function WaitlistDialog({ open, plan, variant, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot: pessoas não veem nem preenchem
  const [status, setStatus] = useState<Status>("idle");
  const titleId = useId();
  const errorId = useId();

  // Abre/fecha o <dialog> nativo conforme o estado do pai. O nativo cuida de foco e Esc.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStatus("idle");
      setEmail("");
      setConsent(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending" || !consent) return;
    setStatus("sending");
    const result = await joinWaitlist({ email, variant, plan, website });
    if (result.ok) {
      track("waitlist_submit", variant, plan);
      setStatus("done");
    } else {
      setStatus(result.reason);
    }
  }

  const copy = plan ? PLAN_COPY[plan] : undefined;
  const price = plan ? formatBRL(priceCentsFor(plan, variant)) : undefined;
  const error = ERRORS[status];

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // clique fora do cartão
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-night/60 backdrop:backdrop-blur-sm"
    >
      <div className="relative p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5"
        >
          <Icon name="close" />
        </button>

        {DEMO ? (
          <div className="py-4 text-center" role="status">
            <h2 id={titleId} className="pr-6 font-display text-2xl font-semibold">
              Cadastro desativado nesta demonstração
            </h2>
            <p className="mt-2 text-ink-soft">
              Esta é uma versão de demonstração do site: ainda não há responsável pelos dados definido, então <strong>não coletamos e-mails</strong>. Quando o
              lançamento estiver próximo, o cadastro será aberto aqui.
            </p>
            <button type="button" onClick={onClose} className="mt-6 rounded-full bg-night px-6 py-3 font-semibold text-paper transition hover:bg-night-2">
              Entendi
            </button>
          </div>
        ) : status === "done" ? (
          <div className="py-4 text-center" role="status">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-dawn/15 text-dawn-ink">
              <Icon name="check" className="size-7" />
            </div>
            <h2 id={titleId} className="font-display text-2xl font-semibold">
              Você está na lista.
            </h2>
            <p className="mt-2 text-ink-soft">Avisaremos neste e-mail assim que abrirmos. Obrigado por nos ajudar a decidir o que construir primeiro.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-night px-6 py-3 font-semibold text-paper transition hover:bg-night-2"
            >
              Fechar
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <h2 id={titleId} className="pr-8 font-display text-2xl font-semibold leading-tight">
              {copy ? `Quero o plano ${copy.name}` : "Quero ser avisado no lançamento"}
            </h2>
            <p className="mt-2 text-ink-soft">
              {copy && price
                ? `Valor de teste: ${price}. Ainda não estamos vendendo — não cobramos nada agora. Deixe seu e-mail e avisamos quando abrir.`
                : "Deixe seu e-mail e avisamos quando abrir. Sem cartão, sem cadastro."}
            </p>

            <label htmlFor="wl-email" className="mt-6 block text-sm font-semibold">
              Seu e-mail
            </label>
            <input
              id="wl-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={error && status === "invalid" ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              placeholder="voce@exemplo.com"
              className="mt-1.5 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base outline-none transition focus:border-night-2 focus:ring-4 focus:ring-night-2/15"
            />

            {/* Honeypot: invisível para pessoas e leitores de tela; robôs costumam preencher. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Não preencha este campo
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-snug text-ink-soft">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-night"
              />
              <span>
                {WAITLIST_CONSENT_TEXT}{" "}
                <Link to="privacidade" className="font-semibold text-dawn-ink underline underline-offset-2">
                  Política de Privacidade
                </Link>
              </span>
            </label>

            <p id={errorId} role="alert" className="mt-3 min-h-5 text-sm font-medium text-dawn-ink">
              {error}
            </p>

            <button
              type="submit"
              disabled={status === "sending" || !consent}
              className="mt-2 w-full rounded-full bg-dawn px-6 py-3.5 text-base font-bold text-night transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "sending" ? "Enviando…" : "Entrar na lista"}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
