import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import { ui } from "@/components/ui";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/domain/time";

async function Servicios() {
  await connection();
  const servicios = await db.servicio.findMany({
    where: { activo: true, barberos: { some: { barbero: { activo: true } } } },
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    select: { id: true, nombre: true, duracionMin: true, precio: true },
  });
  if (servicios.length === 0) return <p className={`${ui.muted} py-4`}>Pronto publicaremos los servicios.</p>;

  return (
    <ul className="divide-y divide-line">
      {servicios.map((s) => (
        <li key={s.id}>
          <Link
            href={`/reservar?servicio=${encodeURIComponent(s.id)}`}
            className="group flex items-center justify-between gap-4 py-4"
          >
            <span>
              <span className="block font-medium group-hover:text-brand">{s.nombre}</span>
              <span className={ui.muted}>{s.duracionMin} min</span>
            </span>
            <span className="font-semibold tabular-nums">{formatPrice(s.precio)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <PublicShell>
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 md:grid-cols-2 md:items-center md:gap-16 md:py-24">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">AgendaBarber</h1>
          <p className="mt-5 max-w-md text-lg text-ink-soft">
            Reserva tu corte con tu barbero favorito, elige el servicio y el horario que mejor te quede.
          </p>
          <Link href="/reservar" className={`${ui.btnPrimary} mt-8 w-full sm:w-auto sm:px-10`}>
            Reservar cita
          </Link>
        </div>
        <section className={ui.card} aria-labelledby="servicios">
          <h2 id="servicios" className={ui.h2}>Servicios</h2>
          <div className="mt-2">
            <Suspense fallback={<p className={`${ui.muted} py-4`}>Cargando servicios…</p>}>
              <Servicios />
            </Suspense>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
