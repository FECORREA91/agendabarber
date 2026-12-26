import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import { ui } from "@/components/ui";
import { citaFromToken } from "@/lib/booking/cita-by-token";
import { bookableDays } from "@/lib/booking/days";
import { canClientModify } from "@/lib/domain/policy";
import { getAjustes } from "@/lib/settings";
import { RescheduleForm } from "./RescheduleForm";

export const metadata: Metadata = {
  title: "Reagendar cita · AgendaBarber",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function Content({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const [cita, ajustes] = await Promise.all([citaFromToken(token), getAjustes()]);
  const policy = cita ? canClientModify(cita, new Date(), ajustes.antelacionCancelarMin) : null;

  if (!cita || !policy?.ok) {
    return (
      <div className={ui.card}>
        <p className="text-ink-soft">{policy && !policy.ok ? policy.reason : "Este enlace ya no es válido."}</p>
        <Link href={`/cita/${token}`} className={`${ui.btnSecondary} mt-4`}>Volver</Link>
      </div>
    );
  }

  return (
    <RescheduleForm
      token={token}
      servicioId={cita.servicioId}
      barberoId={cita.barberoId}
      barberoNombre={cita.barbero.nombre}
      days={await bookableDays(ajustes)}
      timeZone={ajustes.zonaHoraria}
    />
  );
}

export default function ReagendarPage(props: PageProps<"/cita/[token]/reagendar">) {
  return (
    <PublicShell>
      <div className={ui.page}>
        <h1 className={ui.h1}>Reagendar cita</h1>
        <div className="mt-6">
          <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
            <Content params={props.params} />
          </Suspense>
        </div>
      </div>
    </PublicShell>
  );
}
