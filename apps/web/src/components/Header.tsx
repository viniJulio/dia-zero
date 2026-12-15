import { Logo } from "./Logo";

interface Props {
  onJoin?: () => void;
}

export function Header({ onJoin }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Logo />
        <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-3">
          {onJoin ? (
            <>
              <a href="#descobrir" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink sm:inline">
                O que você vai descobrir
              </a>
              <a href="#precos" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink sm:inline">
                Preços
              </a>
              <button
                type="button"
                onClick={onJoin}
                className="rounded-full bg-night px-4 py-2 text-sm font-semibold text-paper transition hover:bg-night-2"
              >
                Quero ser avisado
              </button>
            </>
          ) : (
            <a href="/" className="rounded-full px-4 py-2 text-sm font-semibold text-night underline-offset-4 hover:underline">
              Voltar ao início
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
