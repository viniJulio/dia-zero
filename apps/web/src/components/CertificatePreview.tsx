import { Icon, type IconName } from "./Icon";
import { MoonRow } from "./MoonRow";

/**
 * Prévia ILUSTRATIVA do resultado. De propósito não exibe números: usa barras cinza no lugar dos valores,
 * para não parecer que já temos dados reais de uma pessoa ou data.
 */
const ROWS: { icon: IconName; label: string; locked?: boolean; width: string }[] = [
  { icon: "moon", label: "Lua do dia", width: "w-24" },
  { icon: "cloud", label: "Clima (estimado)", width: "w-28" },
  { icon: "dollar", label: "Dólar e salário mínimo", width: "w-20" },
  { icon: "letter", label: "Seu nome na sua década", locked: true, width: "w-16" },
  { icon: "trend", label: "Seus R$ 100 de hoje", locked: true, width: "w-24" },
  { icon: "globe", label: "O Brasil naquele dia", locked: true, width: "w-28" },
];

export function CertificatePreview() {
  return (
    <figure className="relative mx-auto w-full max-w-sm">
      <div className="absolute -inset-6 -z-10 rounded-full bg-gradient-to-br from-sun/60 via-dawn/40 to-transparent blur-3xl" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="animate-float rounded-[1.75rem] border border-ink/10 bg-white p-6 shadow-[0_30px_60px_-20px_rgba(31,29,69,0.35)]"
      >
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-ink-soft">Certificado do dia</p>
        <p className="mt-3 font-display text-3xl font-semibold leading-none text-night">Nome da pessoa</p>
        <p className="mt-2 text-sm text-ink-soft">
          nasceu em <span className="rounded bg-ink/10 px-8 py-0.5" /> em <span className="rounded bg-ink/10 px-6 py-0.5" />
        </p>

        <ul className="mt-5 space-y-3">
          {ROWS.map((row) => (
            <li key={row.label} className="flex items-center gap-3">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${row.locked ? "bg-ink/5 text-ink-soft" : "bg-dawn/15 text-dawn-ink"}`}>
                <Icon name={row.icon} className="size-[1.1rem]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{row.label}</span>
                <span className={`mt-1 block h-2 rounded-full bg-ink/10 ${row.width}`} />
              </span>
              {row.locked && <Icon name="lock" className="size-4 shrink-0 text-ink-soft" />}
            </li>
          ))}
        </ul>

        <MoonRow className="mt-6 h-5 w-full text-ink" />
      </div>
      <figcaption className="mt-4 text-center text-xs text-ink-soft">Exemplo ilustrativo, sem dados reais.</figcaption>
    </figure>
  );
}
