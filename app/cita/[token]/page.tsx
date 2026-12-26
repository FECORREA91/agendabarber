import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import { ui } from "@/components/ui";
import { citaFromToken } from "@/lib/booking/cita-by-token";
import { canClientModify, isActiveStatus } from "@/lib/domain/policy";
import { formatDateLong, formatPrice, formatTime } from "@/lib/domain/time";
import { getAjustes } from "@/lib/settings";
import { CitaActions } from "./CitaActions";

export const metadata: Metadata = {
  title: "Tu cita · AgendaBarber",
  // El enlace es privado: que no lo indexen ni se filtre por Referer.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ESTADO_LABEL: Record<string, string> = {
  PENDIENTE: "Agendada",
  CONFIRMADA: "Asistencia confirmada",
  CANCELADA: "Cancelada",
  COMPLETADA: "Completada",
  NO_ASISTIO: "No asistió",
};

type SearchParams = Record<string, string | string[] | undefined>;

function Banner({ sp }: { sp: SearchParams }) {
  if (sp.nueva) return <p role="status" className={ui.success}>¡Listo! Tu cita quedó agendada. Te enviamos la confirmación por WhatsApp y correo.</p>;
  if (sp.reagendada) return <p role="status" className={ui.success}>Tu cita fue reagendada. Te enviamos los nuevos datos.</p>;
  if (sp.cancelada) return <p role="status" className={ui.success}>Tu cita fue cancelada.</p>;
  if (sp.confirmada) return <p role="status" className={ui.success}>¡Gracias! Confirmaste tu asistencia.</p>;
  return null;
}

async function CitaDetail({ params, searchParams }: PageProps<"/cita/[token]">) {
  await connection();
  const { token } = await params;
  const sp = await searchParams;
  const [cita, ajustes] = await Promise.all([citaFromToken(token), getAjustes()]);

  if (!cita) {
    return (
      <div className={ui.card}>
        <h1 className={ui.h1}>Enlace no válido</h1>
        <p className="mt-2 text-ink-soft">
          Este enlace venció o fue reemplazado por uno más reciente. Revisa el último mensaje de la barbería o
          comunícate al {ajustes.telefono}.
        </p>
        <Link href="/reservar" className={`${ui.btnPrimary} mt-6`}>Agendar una cita</Link>
      </div>
    );
  }

  const tz = ajustes.zonaHoraria;
  const policy = canClientModify(cita, new Date(), ajustes.antelacionCancelarMin);
  const activa = isActiveStatus(cita.estado);

  return (
    <div className="flex flex-col gap-4">
      <Banner sp={sp} />
      <article className={ui.card} data-testid="detalle-cita">
        <p className="text-sm uppercase tracking-widest text-brand">{ESTADO_LABEL[cita.estado]}</p>
        <h1 className={`${ui.h1} mt-1`}>{cita.servicio.nombre}</h1>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-ink-soft">
          <dt className="text-muted">Fecha</dt>
          <dd>{formatDateLong(cita.inicio, tz)}</dd>
          <dt className="text-muted">Hora</dt>
          <dd>{formatTime(cita.inicio, tz)} – {formatTime(cita.fin, tz)}</dd>
          <dt className="text-muted">Barbero</dt>
          <dd>{cita.barbero.nombre}</dd>
          <dt className="text-muted">Precio</dt>
          <dd>{formatPrice(cita.precio)}</dd>
          <dt className="text-muted">Dirección</dt>
          <dd>{ajustes.direccion}</dd>
        </dl>
      </article>

      {activa && policy.ok && (
        <CitaActions token={token} canConfirm={cita.estado === "PENDIENTE"} />
      )}
      {activa && !policy.ok && <p className={ui.muted}>{policy.reason} Teléfono: {ajustes.telefono}</p>}
      {!activa && (
        <Link href="/reservar" className={ui.btnSecondary}>Agendar otra cita</Link>
      )}
    </div>
  );
}

export default function CitaPage(props: PageProps<"/cita/[token]">) {
  return (
    <PublicShell>
      <div className={ui.page}>
        <Link href="/" className="mb-4 inline-block text-sm text-muted hover:text-ink">
          ← Inicio
        </Link>
        <Suspense fallback={<p className={ui.muted}>Cargando tu cita…</p>}>
          <CitaDetail {...props} />
        </Suspense>
      </div>
    </PublicShell>
  );
}
