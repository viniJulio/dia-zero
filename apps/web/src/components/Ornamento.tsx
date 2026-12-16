/** Divisória com uma estrela de quatro pontas no meio. */
export function Ornamento({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 text-gold ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/50 to-gold/10" />
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
        <path d="M12 1.5l2.2 8.3 8.3 2.2-8.3 2.2L12 22.5l-2.2-8.3L1.5 12l8.3-2.2z" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/50 to-gold/10" />
    </div>
  );
}
