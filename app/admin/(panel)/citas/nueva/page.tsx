import { connection } from "next/server";
import { Suspense } from "react";
import { ui } from "@/components/ui";
import { bookingOptions } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { bookableDays } from "@/lib/booking/days";
import { getAjustes } from "@/lib/settings";
import { AdminCitaForm } from "../AdminCitaForm";

async function Content() {
  await connection();
  await requireAdmin();
  const ajustes = await getAjustes();
  const [{ servicios, barberos }, days] = await Promise.all([bookingOptions(), bookableDays(ajustes)]);
  return <AdminCitaForm servicios={servicios} barberos={barberos} days={days} timeZone={ajustes.zonaHoraria} />;
}

export default function NuevaCitaPage() {
  return (
    <>
      <h1 className={`${ui.h1} mb-6`}>Nueva cita</h1>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
