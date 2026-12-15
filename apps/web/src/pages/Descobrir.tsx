import type { Day } from "@diazero/data";
import type { PlanId, Variant } from "@diazero/shared";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CityPicker } from "../components/CityPicker";
import { DayResult } from "../components/DayResult";
import { MoonRow } from "../components/MoonRow";
import { montarDia, track, type MunicipioOpcao, type PedidoDoDia } from "../lib/api";
import { PREVIEW } from "../lib/env";
import { hojeLocal } from "../lib/format";
import { Link } from "../lib/router";

type Fase = "form" | "carregando" | "resultado";

const MENSAGENS_DA_API: Record<string, string> = {
  data_invalida: "Confira a data de nascimento.",
  data_no_futuro: "A data de nascimento não pode estar no futuro.",
  hora_invalida: "Confira a hora: use o formato 14:30.",
  municipio_desconhecido: "Escolha a cidade na lista que aparece enquanto você digita.",
};

interface Props {
  variant: Variant;
  onJoin: (plan?: PlanId) => void;
}

export function Descobrir({ variant, onJoin }: Props) {
  const [nome, setNome] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [hora, setHora] = useState("");
  const [cidade, setCidade] = useState<MunicipioOpcao | null>(null);
  const [erros, setErros] = useState<{ nascimento?: string; cidade?: string; geral?: string }>({});
  const [fase, setFase] = useState<Fase>("form");
  const [dia, setDia] = useState<Day | null>(null);
  const [recarregando, setRecarregando] = useState(false);
  const pedido = useRef<PedidoDoDia | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const idNascimento = useId();
  const idHora = useId();
  const idNome = useId();
  const idErroData = useId();
  const idErroCidade = useId();
  const idCidade = useId();

  const primeiroNome = nome.trim().split(/\s+/)[0] ?? "";
  const hoje = hojeLocal();

  // Ao mostrar o resultado, o foco vai para o título: leitores de tela leem de cima e a página começa no topo.
  useEffect(() => {
    if (fase === "resultado") {
      window.scrollTo({ top: 0 });
      titulo.current?.focus({ preventScroll: true });
    }
  }, [fase]);

  // O botão "voltar" do navegador volta ao formulário em vez de sair do site.
  useEffect(() => {
    const aoVoltar = () => setFase((f) => (f === "resultado" ? "form" : f));
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, []);

  const enviar = useCallback(async (p: PedidoDoDia): Promise<Day | null> => {
    const r = await montarDia(p);
    if (r.ok) return r.dia;
    const msg =
      r.motivo === "muitas_tentativas"
        ? "Muitas consultas seguidas. Espere um minuto e tente de novo."
        : r.motivo === "dados_invalidos"
          ? ((r.erro && MENSAGENS_DA_API[r.erro]) ?? "Confira os dados digitados e tente de novo.")
          : "Não conseguimos montar o seu dia agora. Tente de novo em instantes.";
    setErros({ geral: msg });
    return null;
  }, []);

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: typeof erros = {};
    if (!nascimento) novos.nascimento = "Informe a data de nascimento.";
    else if (nascimento < "1900-01-01") novos.nascimento = "Só calculamos datas a partir de 1900.";
    else if (nascimento > hoje) novos.nascimento = "A data de nascimento não pode estar no futuro.";
    if (!cidade) novos.cidade = "Escolha a cidade onde você nasceu.";
    setErros(novos);
    if (novos.nascimento || novos.cidade || !cidade) {
      // foco no primeiro campo com erro
      document.getElementById(novos.nascimento ? idNascimento : idCidade)?.focus();
      return;
    }

    // O NOME NÃO É ENVIADO: só serve para personalizar a tela e o cartão, no seu navegador.
    const p: PedidoDoDia = { nascimento, hora: hora || undefined, municipioId: cidade.id };
    pedido.current = p;
    setFase("carregando");
    const resultado = await enviar(p);
    if (resultado) {
      setDia(resultado);
      setFase("resultado");
      track("day_generated", variant);
      try {
        history.pushState({ dz: "resultado" }, "");
      } catch {
        /* quadro isolado (prévia): sem histórico, tudo bem */
      }
    } else {
      setFase("form");
    }
  }

  async function tentarDeNovo() {
    if (!pedido.current) return;
    setRecarregando(true);
    const resultado = await enviar(pedido.current);
    if (resultado) setDia(resultado);
    setRecarregando(false);
  }

  if (fase === "resultado" && dia) {
    return (
      <main>
        <DayResult
          ref={titulo}
          day={dia}
          primeiroNome={primeiroNome}
          variant={variant}
          recarregando={recarregando}
          onRetry={tentarDeNovo}
          onNew={() => {
            setFase("form");
            setErros({});
          }}
          onJoin={onJoin}
        />
      </main>
    );
  }

  const carregando = fase === "carregando";

  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-start gap-12 px-5 py-12 sm:py-20 lg:grid-cols-[1fr_1fr]">
        <div>
          <MoonRow className="mb-6 h-5 w-64 text-night" />
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-night sm:text-6xl">
            Como era o mundo no dia em que você <em className="font-medium italic text-dawn-ink">nasceu?</em>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
            Conte a data e a cidade. Em segundos você vê a lua, o dólar, o salário mínimo, o clima e os números da sua vida — cada um com a fonte e a indicação
            de quando é estimativa.
          </p>
          <ul className="mt-6 space-y-2 text-ink-soft">
            <li>De graça, sem cadastro.</li>
            <li>
              Não guardamos a sua data nem a sua cidade.{" "}
              <Link to="privacidade" className="font-semibold text-dawn-ink underline underline-offset-2">
                Como tratamos os dados
              </Link>
            </li>
          </ul>
          {PREVIEW && (
            <p className="mt-6 rounded-xl border border-sun/60 bg-sun/20 px-4 py-3 text-sm text-night">
              <strong>Esta é uma prévia.</strong> Os cálculos são os mesmos do site, mas aqui não há acesso à internet: o <strong>clima</strong> e os capítulos que
              consultam o Wikidata aparecem como indisponíveis. Cadastro de e-mail e estatísticas também não funcionam nesta prévia.
            </p>
          )}
        </div>

        <form onSubmit={aoEnviar} noValidate className="rounded-3xl border border-ink/10 bg-white p-6 shadow-xl shadow-night/5 sm:p-8" aria-busy={carregando}>
          <div>
            <label htmlFor={idNome} className="block font-semibold text-night">
              Seu nome <span className="font-normal text-ink-soft">(opcional)</span>
            </label>
            <input
              id={idNome}
              type="text"
              autoComplete="given-name"
              maxLength={40}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              disabled={carregando}
              className="mt-1.5 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base outline-none transition focus:border-night-2"
            />
            <p className="mt-1.5 text-sm text-ink-soft">Só personaliza a tela e o cartão. Não sai do seu navegador.</p>
          </div>

          <div className="mt-5">
            <label htmlFor={idNascimento} className="block font-semibold text-night">
              Data de nascimento
            </label>
            <input
              id={idNascimento}
              type="date"
              required
              min="1900-01-01"
              max={hoje}
              value={nascimento}
              onChange={(e) => setNascimento(e.target.value)}
              disabled={carregando}
              aria-invalid={erros.nascimento ? true : undefined}
              aria-describedby={erros.nascimento ? idErroData : undefined}
              className="mt-1.5 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base outline-none transition focus:border-night-2 aria-[invalid=true]:border-dawn-ink"
            />
            <p id={idErroData} role="alert" className="mt-1.5 min-h-5 text-sm font-medium text-dawn-ink">
              {erros.nascimento}
            </p>
          </div>

          <div className="mt-2">
            <label htmlFor={idHora} className="block font-semibold text-night">
              Hora de nascimento <span className="font-normal text-ink-soft">(opcional)</span>
            </label>
            <input
              id={idHora}
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              disabled={carregando}
              className="mt-1.5 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base outline-none transition focus:border-night-2"
            />
            <p className="mt-1.5 text-sm text-ink-soft">Deixe em branco se não souber: a lua será calculada para o meio-dia.</p>
          </div>

          <div className="mt-5">
            <span className="block font-semibold text-night" id={`${idErroCidade}-rotulo`}>
              Cidade onde nasceu
            </span>
            <div className="mt-1.5" role="group" aria-labelledby={`${idErroCidade}-rotulo`}>
              <CityPicker id={idCidade} value={cidade} onChange={setCidade} error={erros.cidade} describedBy={erros.cidade ? idErroCidade : undefined} />
            </div>
            <p id={idErroCidade} role="alert" className="mt-1.5 min-h-5 text-sm font-medium text-dawn-ink">
              {erros.cidade}
            </p>
          </div>

          <p role="alert" className="mt-2 min-h-5 text-sm font-medium text-dawn-ink">
            {erros.geral}
          </p>

          <button
            type="submit"
            disabled={carregando}
            className="mt-3 w-full rounded-full bg-dawn px-7 py-4 text-base font-bold text-night shadow-lg shadow-dawn/30 transition hover:brightness-105 disabled:opacity-70"
          >
            {carregando ? "Consultando as fontes…" : "Descobrir o meu dia"}
          </button>
          {carregando && (
            <p role="status" className="mt-3 text-center text-sm text-ink-soft">
              {PREVIEW ? "Calculando…" : "Pode levar alguns segundos: buscamos o clima numa fonte da NASA."}
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
