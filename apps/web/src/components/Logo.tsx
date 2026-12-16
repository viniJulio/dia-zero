import { BRAND } from "@diazero/shared";
import { Link } from "../lib/router";

/** Marca: uma lua crescente dourada e uma estrela, num selo de noite. */
export function Marca({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="marca-ouro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe3a5" />
          <stop offset="1" stopColor="#d9a645" />
        </linearGradient>
        <radialGradient id="marca-noite" cx="0.3" cy="0.2" r="1">
          <stop offset="0" stopColor="#3a2f8f" />
          <stop offset="1" stopColor="#120f33" />
        </radialGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#marca-noite)" stroke="#f0c36b" strokeOpacity="0.55" />
      <path d="M24.5 8.5a11.5 11.5 0 1 0 7 15.8 9.2 9.2 0 0 1-7-15.8Z" fill="url(#marca-ouro)" />
      <path d="M29.5 9.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="#c9b6ff" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="inicio" className={`inline-flex items-center gap-3 ${className}`}>
      <Marca />
      <span className="font-rotulo text-lg font-semibold uppercase tracking-[0.22em] text-ivory">{BRAND.name}</span>
    </Link>
  );
}
