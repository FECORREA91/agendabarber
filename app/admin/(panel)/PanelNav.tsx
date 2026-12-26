"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Agenda" },
  { href: "/admin/citas/nueva", label: "Nueva cita" },
  { href: "/admin/servicios", label: "Servicios" },
  { href: "/admin/barberos", label: "Barberos" },
  { href: "/admin/bloqueos", label: "Bloqueos" },
  { href: "/admin/festivos", label: "Festivos" },
  { href: "/admin/mensajes", label: "Mensajes" },
  { href: "/admin/ajustes", label: "Ajustes" },
] as const;

export function NavLinks({ pathname }: { pathname: string | null }) {
  return NAV.map((item) => {
    const isActive = pathname !== null &&
      (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href));
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className="shrink-0 rounded-lg px-3 py-2 text-sm text-ink-soft transition-colors hover:bg-brand-soft hover:text-brand aria-[current=page]:bg-brand-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand"
      >
        {item.label}
      </Link>
    );
  });
}

export function PanelNav() {
  return <NavLinks pathname={usePathname()} />;
}
