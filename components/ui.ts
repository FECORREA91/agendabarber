/** Clases de Tailwind compartidas. Los colores salen de los tokens de marca en app/globals.css. */
export const ui = {
  page: "mx-auto w-full max-w-2xl px-4 py-8 sm:py-12",
  card: "rounded-2xl border border-line bg-surface p-4 sm:p-6",
  h1: "text-2xl font-semibold tracking-tight text-balance sm:text-3xl",
  h2: "text-lg font-semibold",
  muted: "text-sm text-muted",
  label: "mb-1.5 block text-sm font-medium text-ink-soft",
  input:
    "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25",
  btnPrimary:
    "inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-6 py-2.5 font-semibold text-on-brand transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50",
  btnSecondary:
    "inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-5 py-2.5 font-medium text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-50",
  btnDanger:
    "inline-flex min-h-11 items-center justify-center rounded-xl border border-danger/40 bg-surface px-5 py-2.5 font-medium text-danger transition-colors hover:bg-danger/5 disabled:opacity-50",
  option:
    "flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-left transition-colors hover:border-brand hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft",
  error: "rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger",
  success: "rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm text-success",
} as const;
