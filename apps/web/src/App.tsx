import type { PlanId } from "@diazero/shared";
import { useCallback, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { WaitlistDialog } from "./components/WaitlistDialog";
import { track } from "./lib/api";
import { getVariant } from "./lib/visitor";
import { Home } from "./pages/Home";
import { Privacy } from "./pages/Privacy";

function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold text-night">Página não encontrada</h1>
      <p className="mt-3 text-ink-soft">O endereço que você abriu não existe.</p>
      <a href="/" className="mt-6 inline-block rounded-full bg-night px-6 py-3 font-semibold text-paper">
        Ir para o início
      </a>
    </main>
  );
}

export function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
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

  const isHome = path === "/";
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>
      <Header onJoin={isHome ? () => openWaitlist() : undefined} />
      <div id="conteudo">
        {isHome ? <Home variant={variant} onJoin={openWaitlist} /> : path === "/privacidade" ? <Privacy /> : <NotFound />}
      </div>
      <Footer />
      <WaitlistDialog open={dialog.open} plan={dialog.plan} variant={variant} onClose={closeWaitlist} />
    </>
  );
}
