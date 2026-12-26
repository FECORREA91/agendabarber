import Link from "next/link";
import type { ReactNode } from "react";

/** Cabecera y pie comunes a las páginas del cliente. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl items-center px-4 py-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Agenda<span className="text-brand">Barber</span>
          </Link>
        </div>
      </header>
      <main className="flex-1 bg-canvas text-ink">{children}</main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted">
          <p>By <span className="font-semibold text-ink">FCS Tech</span></p>
          <Link href="/politica-de-datos" className="hover:text-brand">Política de datos</Link>
        </div>
      </footer>
    </>
  );
}
