import { Link, type Rota } from "../lib/router";
import { Logo } from "./Logo";

interface Props {
  rota: Rota;
  onJoin: () => void;
}

export function Header({ rota, onJoin }: Props) {
  const noInicio = rota === "inicio";
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Logo />
        <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-3">
          {noInicio && (
            <>
              <a href="#descobrir" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink md:inline">
                O que você vai descobrir
              </a>
              <a href="#precos" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink md:inline">
                Preços
              </a>
            </>
          )}
          {(rota === "inicio" || rota === "privacidade" || rota === "desconhecida") && (
            <Link to="descobrir" className="rounded-full bg-dawn px-4 py-2 text-sm font-bold text-night transition hover:brightness-105">
              Descubra o seu dia
            </Link>
          )}
          {rota === "descobrir" && (
            <button type="button" onClick={onJoin} className="rounded-full bg-night px-4 py-2 text-sm font-semibold text-paper transition hover:bg-night-2">
              Quero ser avisado
            </button>
          )}
          {noInicio && (
            <button type="button" onClick={onJoin} className="hidden rounded-full border border-night px-4 py-2 text-sm font-semibold text-night transition hover:bg-night hover:text-paper sm:inline">
              Lista de espera
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
