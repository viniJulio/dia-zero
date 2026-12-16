import type { Day } from "@diazero/data";
import { useEffect, useState } from "react";
import { track } from "../lib/api";
import { canvasParaBlob, desenharCartao, textoDoCartao } from "../lib/card";
import { PREVIEW } from "../lib/env";
import type { Variant } from "@diazero/shared";

interface Props {
  day: Day;
  /** Primeiro nome digitado (fica só no navegador); vazio se a pessoa não informou. */
  primeiroNome: string;
  variant: Variant;
}

type Estado = { fase: "gerando" } | { fase: "pronto"; dataUrl: string; blob: Blob } | { fase: "erro" };

export function ShareCard({ day, primeiroNome, variant }: Props) {
  const [estado, setEstado] = useState<Estado>({ fase: "gerando" });
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let cancelado = false;
    setEstado({ fase: "gerando" });
    desenharCartao(day, primeiroNome)
      .then(async (canvas) => {
        const blob = await canvasParaBlob(canvas);
        if (!cancelado) setEstado({ fase: "pronto", dataUrl: canvas.toDataURL("image/png"), blob });
      })
      .catch(() => {
        if (!cancelado) setEstado({ fase: "erro" });
      });
    return () => {
      cancelado = true;
    };
  }, [day, primeiroNome]);

  const t = textoDoCartao(day, primeiroNome);
  const alt = `Cartão para compartilhar: ${t.titulo} ${t.data}. ${t.fatos.join(". ")}.`;

  async function compartilhar() {
    if (estado.fase !== "pronto") return;
    const file = new File([estado.blob], "meu-dia.png", { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: "O meu dia" });
      track("card_shared", variant);
      setAviso("");
    } catch (e) {
      // Cancelar a janela de compartilhar não é erro.
      if (!(e instanceof DOMException && e.name === "AbortError")) setAviso("Não foi possível abrir o compartilhamento. Use “Baixar imagem”.");
    }
  }

  function baixar() {
    if (estado.fase !== "pronto") return;
    const a = document.createElement("a");
    a.href = estado.dataUrl;
    a.download = "meu-dia.png";
    document.body.append(a);
    a.click();
    a.remove();
    track("card_shared", variant);
  }

  const podeCompartilhar =
    estado.fase === "pronto" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [new File([estado.blob], "meu-dia.png", { type: "image/png" })] });

  return (
    <section aria-labelledby="titulo-cartao" className="cartao p-6 sm:p-8">
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,340px)_1fr]">
        <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl bg-void shadow-[0_30px_80px_-30px_rgba(157,125,255,0.6)] ring-1 ring-gold/30" style={{ aspectRatio: "1080 / 1350" }}>
          {estado.fase === "pronto" && <img src={estado.dataUrl} alt={alt} className="size-full object-cover" />}
          {estado.fase === "gerando" && <p className="grid size-full place-items-center text-sm text-ivory/70">Desenhando o cartão…</p>}
          {estado.fase === "erro" && <p className="grid size-full place-items-center p-6 text-center text-sm text-ivory/70">Não foi possível desenhar o cartão neste navegador.</p>}
        </div>
        <div>
          <p className="rotulo">Para compartilhar</p>
          <h2 id="titulo-cartao" className="titulo mt-2 text-4xl">
            Um cartão para compartilhar
          </h2>
          <p className="mt-3 max-w-md text-mist">
            Gerado aqui, no seu navegador: a imagem não passa pelos nossos servidores. Ele mostra a data, a lua, o seu signo e o seu animal chinês. A cidade e a hora
            ficam de fora.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {podeCompartilhar && (
              <button type="button" onClick={compartilhar} className="botao-ouro !px-6 !py-3">
                Compartilhar
              </button>
            )}
            {!PREVIEW && (
              <button
                type="button"
                onClick={baixar}
                disabled={estado.fase !== "pronto"}
                className="botao-fantasma !px-6 !py-3 disabled:opacity-50"
              >
                Baixar imagem
              </button>
            )}
          </div>
          {PREVIEW && <p className="mt-3 text-sm text-mist">Nesta prévia o download é bloqueado pelo navegador. No site, aparece o botão “Baixar imagem”. Aqui, você pode salvar a imagem com o botão direito (ou segurando o dedo sobre ela).</p>}
          {aviso && (
            <p role="status" className="mt-3 text-sm text-gold">
              {aviso}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
