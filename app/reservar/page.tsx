import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import { ui } from "@/components/ui";
import { bookableDays } from "@/lib/booking/days";
import { db } from "@/lib/db";
import { getAjustes } from "@/lib/settings";
import { BookingWizard } from "./BookingWizard";

export const metadata: Metadata = { title: "Reservar cita · AgendaBarber" };

async function WizardLoader({ searchParams }: Pick<PageProps<"/reservar">, "searchParams">) {
  await connection();
  const { servicio } = await searchParams;
  const ajustes = await getAjustes();
  const [servicios, barberos, days] = await Promise.all([
    db.servicio.findMany({
      where: { activo: true, barberos: { some: { barbero: { activo: true } } } },
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, descripcion: true, duracionMin: true, precio: true },
    }),
    db.barbero.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, servicios: { select: { servicioId: true } } },
    }),
    bookableDays(ajustes),
  ]);

  return (
    <BookingWizard
      servicios={servicios}
      servicioInicial={servicios.find((s) => s.id === servicio)?.id ?? null}
      barberos={barberos.map((b) => ({ id: b.id, nombre: b.nombre, servicioIds: b.servicios.map((s) => s.servicioId) }))}
      days={days}
      timeZone={ajustes.zonaHoraria}
      politicaUrl={ajustes.politicaDatosUrl}
    />
  );
}

export default function ReservarPage({ searchParams }: PageProps<"/reservar">) {
  return (
    <PublicShell>
      <div className={ui.page}>
        <Link href="/" className="text-sm text-muted hover:text-ink">
          ← Inicio
        </Link>
        <h1 className={`${ui.h1} mt-2`}>Reserva tu cita</h1>
        <div className="mt-6">
          <Suspense fallback={<p className={ui.muted}>Cargando servicios…</p>}>
            <WizardLoader searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PublicShell>
  );
}
