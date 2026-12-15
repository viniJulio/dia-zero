import { useEffect, useId, useRef, useState } from "react";
import { buscarMunicipios, type MunicipioOpcao } from "../lib/api";

interface Props {
  value: MunicipioOpcao | null;
  onChange: (m: MunicipioOpcao | null) => void;
  /** Mensagem de erro do campo (já em português), se houver. */
  error?: string;
  /** Id do elemento que descreve o erro, para leitores de tela. */
  describedBy?: string;
  /** Id do campo de texto (para o formulário poder focá-lo). */
  id?: string;
}

type Estado = "ocioso" | "buscando" | "pronto" | "falhou";

/**
 * Campo "cidade onde nasceu" com busca. Segue o padrão ARIA de combobox com lista:
 * setas navegam, Enter escolhe, Esc fecha. A busca só começa com 2 letras e espera a pessoa parar de digitar.
 */
export function CityPicker({ value, onChange, error, describedBy, id }: Props) {
  const gerado = useId();
  const inputId = id ?? gerado;
  const listId = useId();
  const [texto, setTexto] = useState("");
  const [opcoes, setOpcoes] = useState<MunicipioOpcao[]>([]);
  const [estado, setEstado] = useState<Estado>("ocioso");
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);

  // Busca com espera de 250 ms e cancelamento da busca anterior.
  useEffect(() => {
    if (value) return;
    const q = texto.trim();
    if (q.length < 2) {
      setOpcoes([]);
      setEstado("ocioso");
      return;
    }
    setEstado("buscando");
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      buscarMunicipios(q, ctrl.signal)
        .then((lista) => {
          setOpcoes(lista);
          setAtivo(0);
          setEstado("pronto");
        })
        .catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") return;
          setOpcoes([]);
          setEstado("falhou");
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [texto, value]);

  // No celular a lista abre perto do rodapé da tela: traz ela para a vista quando chegam os resultados.
  useEffect(() => {
    if (estado === "pronto" && aberto) lista.current?.scrollIntoView({ block: "nearest" });
  }, [estado, aberto, opcoes]);

  // Clicar fora fecha a lista.
  useEffect(() => {
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, []);

  function escolher(m: MunicipioOpcao) {
    onChange(m);
    setAberto(false);
    setTexto("");
    setOpcoes([]);
  }

  function limpar() {
    onChange(null);
    setTexto("");
    // devolve o foco ao campo assim que ele volta a existir
    requestAnimationFrame(() => document.getElementById(inputId)?.focus());
  }

  function aoTeclar(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAberto(true);
      setAtivo((i) => Math.min(i + 1, Math.max(opcoes.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && aberto && opcoes[ativo]) {
      e.preventDefault(); // não envia o formulário: só escolhe a cidade
      escolher(opcoes[ativo]);
    } else if (e.key === "Escape") {
      setAberto(false);
    }
  }

  const mostrarLista = aberto && !value && texto.trim().length >= 2;
  const statusId = `${listId}-status`;

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-ink/20 bg-white px-4 py-3">
        <span className="font-medium text-night">
          {value.nome}, {value.uf}
        </span>
        <button type="button" onClick={limpar} className="rounded-full px-3 py-1 text-sm font-semibold text-dawn-ink underline underline-offset-4 hover:bg-paper-2">
          Trocar<span className="sr-only"> cidade</span>
        </button>
      </div>
    );
  }

  return (
    <div ref={caixa} className="relative">
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={mostrarLista}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={mostrarLista && opcoes[ativo] ? `${listId}-${opcoes[ativo].id}` : undefined}
        aria-describedby={[statusId, describedBy].filter(Boolean).join(" ")}
        aria-invalid={error ? true : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Comece a digitar o nome da cidade"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={aoTeclar}
        className="w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base outline-none transition focus:border-night-2 aria-[invalid=true]:border-dawn-ink"
      />
      <p id={statusId} className="sr-only" aria-live="polite">
        {estado === "buscando" && "Buscando cidades…"}
        {estado === "pronto" && (opcoes.length ? `${opcoes.length} cidades encontradas. Use as setas para escolher.` : "Nenhuma cidade encontrada.")}
        {estado === "falhou" && "Não foi possível buscar cidades agora."}
      </p>
      {mostrarLista && (
        <ul ref={lista} id={listId} role="listbox" aria-label="Cidades encontradas" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-ink/15 bg-white py-1 shadow-xl">
          {opcoes.map((m, i) => (
            <li
              key={m.id}
              id={`${listId}-${m.id}`}
              role="option"
              aria-selected={i === ativo}
              onMouseDown={(e) => e.preventDefault()} // não tira o foco do campo antes do clique
              onClick={() => escolher(m)}
              onMouseMove={() => setAtivo(i)}
              className={`cursor-pointer px-4 py-2.5 ${i === ativo ? "bg-paper-2 text-night" : "text-ink"}`}
            >
              {m.nome} <span className="text-ink-soft">· {m.uf}</span>
            </li>
          ))}
          {estado === "buscando" && opcoes.length === 0 && <li className="px-4 py-3 text-sm text-ink-soft">Buscando…</li>}
          {estado === "pronto" && opcoes.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-soft">Nenhuma cidade com esse nome. Confira a escrita (acentos não importam).</li>
          )}
          {estado === "falhou" && <li className="px-4 py-3 text-sm text-dawn-ink">Não conseguimos buscar agora. Tente de novo em instantes.</li>}
        </ul>
      )}
    </div>
  );
}
