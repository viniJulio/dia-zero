import { Link, type Rota } from "../lib/router";
import { Logo } from "./Logo";

interface Props {
  rota: Rota;
  onJoin: () => void;
}

export function Header({ rota, onJoin }: Props) {
  const noInicio = rota === "inicio";
  return (
    <header className="sticky top-0 z-30">
      {/* Fundo do topo que se dissolve para baixo: o texto que rola por trás some sem criar uma faixa com borda. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -bottom-4 bg-void/85 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Logo />
        <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-3">
          {noInicio && (
            <>
              <a href="#descobrir" className="hidden rounded-full px-3 py-2 text-sm font-medium text-mist transition hover:text-gold md:inline">
                O que você vai descobrir
              </a>
              <a href="#precos" className="hidden rounded-full px-3 py-2 text-sm font-medium text-mist transition hover:text-gold md:inline">
                Preços
              </a>
            </>
          )}
          {(rota === "inicio" || rota === "privacidade" || rota === "desconhecida") && (
            <Link to="descobrir" className="botao-ouro !px-5 !py-2.5 !text-sm">
              Descubra o seu dia
            </Link>
          )}
          {rota === "descobrir" && (
            <button type="button" onClick={onJoin} className="botao-fantasma !px-5 !py-2.5 !text-sm">
              Quero ser avisado
            </button>
          )}
          {noInicio && (
            <button type="button" onClick={onJoin} className="hidden rounded-full border border-gold/30 px-4 py-2 text-sm font-semibold text-ivory transition hover:border-gold hover:text-gold sm:inline">
              Lista de espera
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
