import { BRAND } from "@diazero/shared";
import { Link } from "../lib/router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="inicio" className={`inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#1f1d45" />
        <circle cx="16" cy="16" r="8" fill="#f26b4e" />
        <circle cx="20" cy="13.5" r="7.5" fill="#1f1d45" />
      </svg>
      <span>{BRAND.name}</span>
    </Link>
  );
}
