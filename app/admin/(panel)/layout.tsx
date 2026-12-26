import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logoutAction } from "../login/actions";
import { NavLinks, PanelNav } from "./PanelNav";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/admin" className="text-lg font-semibold tracking-tight">
            Agenda<span className="text-brand">Barber</span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="text-sm text-muted hover:text-ink">Salir</button>
          </form>
        </div>
        <nav aria-label="Panel" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2">
          <Suspense fallback={<NavLinks pathname={null} />}>
            <PanelNav />
          </Suspense>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-line px-4 py-4 text-center text-sm text-muted">
        By <span className="font-semibold text-ink">FCS Tech</span>
      </footer>
    </div>
  );
}
