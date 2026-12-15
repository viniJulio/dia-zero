import type { PlanId } from "@diazero/shared";
import { useCallback, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { WaitlistDialog } from "./components/WaitlistDialog";
import { track } from "./lib/api";
import { DEMO } from "./lib/env";
import { Link, useRota } from "./lib/router";
import { getVariant } from "./lib/visitor";
import { Descobrir } from "./pages/Descobrir";
import { Home } from "./pages/Home";
import { Privacy } from "./pages/Privacy";

function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold text-night">Página não encontrada</h1>
      <p className="mt-3 text-ink-soft">O endereço que você abriu não existe.</p>
      <Link to="inicio" className="mt-6 inline-block rounded-full bg-night px-6 py-3 font-semibold text-paper">
        Ir para o início
      </Link>
    </main>
  );
}

export function App() {
  const rota = useRota();
  const [variant] = useState(getVariant);
  const [dialog, setDialog] = useState<{ open: boolean; plan?: PlanId }>({ open: false });

  const openWaitlist = useCallback(
    (plan?: PlanId) => {
      if (plan) track("plan_click", variant, plan);
      track("waitlist_open", variant, plan);
      setDialog({ open: true, plan });
    },
    [variant],
  );
  const closeWaitlist = useCallback(() => setDialog((d) => ({ ...d, open: false })), []);

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>
      {DEMO && (
        <p className="bg-sun/40 px-5 py-2 text-center text-sm font-medium text-night">
          <strong>Versão de demonstração.</strong> Dados de contato e de responsável são exemplos, o cadastro de e-mail está desativado e o site não aparece em
          buscadores.
        </p>
      )}
      <Header rota={rota} onJoin={() => openWaitlist()} />
      <div id="conteudo">
        {rota === "inicio" && <Home variant={variant} onJoin={openWaitlist} />}
        {rota === "descobrir" && <Descobrir variant={variant} onJoin={openWaitlist} />}
        {rota === "privacidade" && <Privacy />}
        {rota === "desconhecida" && <NotFound />}
      </div>
      <Footer />
      <WaitlistDialog open={dialog.open} plan={dialog.plan} variant={variant} onClose={closeWaitlist} />
    </>
  );
}
