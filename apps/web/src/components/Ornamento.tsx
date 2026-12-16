/** Estrela de quatro pontas, só como detalhe de título (sem linhas dos lados: o fundo da página é inteiro). */
export function Ornamento({ className = "" }: { className?: string }) {
  return (
    <div className={`text-gold/80 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
        <path d="M12 1.5l2.2 8.3 8.3 2.2-8.3 2.2L12 22.5l-2.2-8.3L1.5 12l8.3-2.2z" />
      </svg>
    </div>
  );
}
