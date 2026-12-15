import { useEffect, useState, type AnchorHTMLAttributes } from "react";
import { PREVIEW } from "./env";

/**
 * Roteamento mínimo, sem biblioteca.
 *  - No site: o endereço real (/, /descobrir, /privacidade). O servidor devolve a mesma página para todos.
 *  - Na prévia (uma página só, dentro de um quadro): só o "#nome" do endereço pode mudar, então cada tela ganha um nome de âncora.
 */
export type Rota = "inicio" | "descobrir" | "privacidade" | "desconhecida";

const CAMINHO: Record<Exclude<Rota, "desconhecida">, string> = { inicio: "/", descobrir: "/descobrir", privacidade: "/privacidade" };
const ANCORA: Record<Exclude<Rota, "desconhecida">, string> = { inicio: "#inicio", descobrir: "#descobrir-o-dia", privacidade: "#privacidade" };

export const rotaHref = (r: Exclude<Rota, "desconhecida">): string => (PREVIEW ? ANCORA[r] : CAMINHO[r]);

function rotaAtual(anterior?: Rota): Rota {
  if (PREVIEW) {
    const hash = window.location.hash;
    const achada = (Object.keys(ANCORA) as Exclude<Rota, "desconhecida">[]).find((r) => ANCORA[r] === hash);
    // Âncoras dentro da página (#precos etc.) não trocam de tela.
    return achada ?? anterior ?? "inicio";
  }
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return (Object.keys(CAMINHO) as Exclude<Rota, "desconhecida">[]).find((r) => CAMINHO[r] === path) ?? "desconhecida";
}

export function useRota(): Rota {
  const [rota, setRota] = useState<Rota>(() => rotaAtual());
  useEffect(() => {
    if (!PREVIEW) return;
    const aoMudar = () => {
      setRota((anterior) => rotaAtual(anterior));
      if (!Object.values(ANCORA).includes(window.location.hash)) return;
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", aoMudar);
    return () => window.removeEventListener("hashchange", aoMudar);
  }, []);
  return rota;
}

export function Link({ to, ...props }: { to: Exclude<Rota, "desconhecida"> } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return <a href={rotaHref(to)} {...props} />;
}
