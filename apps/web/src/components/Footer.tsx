import { BRAND } from "@diazero/shared";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-paper-2">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-ink-soft">Projeto em construção. Lista de espera aberta.</p>
        </div>
        <nav aria-label="Rodapé" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
          <a href="/privacidade" className="underline-offset-4 hover:underline">
            Privacidade
          </a>
          {BRAND.contactEmail && (
            <a href={`mailto:${BRAND.contactEmail}`} className="underline-offset-4 hover:underline">
              Contato
            </a>
          )}
          <span className="text-ink-soft">© {new Date().getFullYear()} {BRAND.name}</span>
        </nav>
      </div>
    </footer>
  );
}
