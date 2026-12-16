import { BRAND } from "@diazero/shared";
import { Link } from "../lib/router";
import { Logo } from "./Logo";
import { Ornamento } from "./Ornamento";

export function Footer() {
  return (
    <footer className="mt-10 bg-void-2/80">
      <Ornamento className="mx-auto max-w-6xl px-5 py-6" />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 pb-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo />
          <p className="mt-3 max-w-md text-sm text-mist">Projeto em construção. A parte gratuita já funciona; a lista de espera está aberta.</p>
          <p className="mt-2 max-w-md text-xs text-mist/80">
            Astrologia, zodíaco chinês e numerologia são tradição e entretenimento, sem comprovação científica. As posições dos astros e as datas são calculadas.
          </p>
        </div>
        <nav aria-label="Rodapé" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-ivory">
          <Link to="descobrir" className="underline-offset-4 hover:text-gold hover:underline">
            Descubra o seu dia
          </Link>
          <Link to="privacidade" className="underline-offset-4 hover:text-gold hover:underline">
            Privacidade
          </Link>
          {BRAND.contactEmail && (
            <a href={`mailto:${BRAND.contactEmail}`} className="underline-offset-4 hover:text-gold hover:underline">
              Contato
            </a>
          )}
          <span className="text-mist">© {new Date().getFullYear()} {BRAND.name}</span>
        </nav>
      </div>
    </footer>
  );
}
