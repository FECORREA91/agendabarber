import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

async function Content({ searchParams }: PageProps<"/admin/barberos">) {
  await connection();
  await requireAdmin();
  const barberos = await db.barbero.findMany({
    orderBy: { nombre: "asc" },
    include: { servicios: { include: { servicio: { select: { nombre: true } } } } },
  });
  return (
    <>
      <Flash searchParams={await searchParams} />
      <div className="flex flex-col gap-2">
        {barberos.map((b) => (
          <Link key={b.id} href={`/admin/barberos/${b.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 hover:border-brand">
            <div>
              <p className="font-semibold">{b.nombre} {!b.activo && <span className="text-sm text-muted">(inactivo)</span>}</p>
              <p className="text-sm text-muted">{b.servicios.map((s) => s.servicio.nombre).join(", ") || "Sin servicios"}</p>
            </div>
            <span className="text-brand">Editar →</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function BarberosPage(props: PageProps<"/admin/barberos">) {
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className={ui.h1}>Barberos</h1>
        <Link href="/admin/barberos/nuevo" className={ui.btnPrimary}>+ Nuevo</Link>
      </div>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
