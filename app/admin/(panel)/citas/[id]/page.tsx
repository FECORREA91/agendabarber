import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { bookingOptions } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { bookableDays } from "@/lib/booking/days";
import { db } from "@/lib/db";
import { isActiveStatus } from "@/lib/domain/policy";
import { formatDateLong, formatPrice, formatTime, toLocalDate } from "@/lib/domain/time";
import { getAjustes } from "@/lib/settings";
import { citaUrl } from "@/lib/tokens";
import { ESTADO_BADGE } from "../../estado";
import { adminEstadoAction } from "../actions";
import { AdminRescheduleForm } from "./AdminRescheduleForm";

const ESTADO_BOTONES = [
  { estado: "CONFIRMADA", label: "Marcar confirmada" },
  { estado: "COMPLETADA", label: "Marcar completada" },
  { estado: "NO_ASISTIO", label: "No asistió" },
] as const;

async function Detail({ params, searchParams }: PageProps<"/admin/citas/[id]">) {
  await connection();
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const cita = await db.cita.findUnique({
    where: { id },
    include: {
      servicio: true,
      barbero: true,
      cliente: true,
      notificaciones: { orderBy: { enviarEn: "asc" } },
    },
  });
  if (!cita) notFound();

  const ajustes = await getAjustes();
  const tz = ajustes.zonaHoraria;
  const activa = isActiveStatus(cita.estado);
  const [{ servicios, barberos }, days, enlace] = await Promise.all([
    bookingOptions(),
    bookableDays(ajustes),
    citaUrl(cita.id, cita.tokenVersion, cita.fin),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <Flash searchParams={sp} />
      <Link href={`/admin?fecha=${toLocalDate(cita.inicio, tz)}`} className="text-sm text-muted hover:text-ink">
        ← Agenda del día
      </Link>

      <section className={ui.card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className={ui.h1}>{cita.cliente.nombre}</h1>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${ESTADO_BADGE[cita.estado].className}`}>
            {ESTADO_BADGE[cita.estado].label}
          </span>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-ink-soft">
          <dt className="text-muted">Fecha</dt>
          <dd>{formatDateLong(cita.inicio, tz)}</dd>
          <dt className="text-muted">Hora</dt>
          <dd>{formatTime(cita.inicio, tz)} – {formatTime(cita.fin, tz)}</dd>
          <dt className="text-muted">Servicio</dt>
          <dd>{cita.servicio.nombre} · {formatPrice(cita.precio)}</dd>
          <dt className="text-muted">Barbero</dt>
          <dd>{cita.barbero.nombre}</dd>
          <dt className="text-muted">WhatsApp</dt>
          <dd><a className="text-brand" href={`https://wa.me/${cita.cliente.whatsapp.replace("+", "")}`} target="_blank" rel="noopener noreferrer">{cita.cliente.whatsapp}</a></dd>
          <dt className="text-muted">Correo</dt>
          <dd className="break-all">{cita.cliente.email}</dd>
          <dt className="text-muted">Origen</dt>
          <dd>{cita.origen === "ADMIN" ? "Panel" : "Cliente en línea"}</dd>
          {cita.notas && (<><dt className="text-muted">Notas</dt><dd>{cita.notas}</dd></>)}
          <dt className="text-muted">Enlace cliente</dt>
          <dd><a href={enlace} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-brand">Abrir vista del cliente</a></dd>
        </dl>
      </section>

      <section className="flex flex-wrap gap-2" aria-label="Cambiar estado">
        {ESTADO_BOTONES.filter((b) => b.estado !== cita.estado).map((b) => (
          <form key={b.estado} action={adminEstadoAction}>
            <input type="hidden" name="citaId" value={cita.id} />
            <input type="hidden" name="estado" value={b.estado} />
            <button type="submit" className={ui.btnSecondary}>{b.label}</button>
          </form>
        ))}
        {activa && (
          <form action={adminEstadoAction}>
            <input type="hidden" name="citaId" value={cita.id} />
            <input type="hidden" name="estado" value="CANCELADA" />
            <button type="submit" className={ui.btnDanger}>Cancelar cita</button>
          </form>
        )}
      </section>

      {activa && (
        <section className={ui.card}>
          <h2 className={ui.h2}>Reagendar / editar</h2>
          <div className="mt-4">
            <AdminRescheduleForm
              citaId={cita.id}
              servicioId={cita.servicioId}
              barberoId={cita.barberoId}
              servicios={servicios}
              barberos={barberos}
              days={days}
              timeZone={tz}
            />
          </div>
        </section>
      )}

      <section className={ui.card}>
        <h2 className={ui.h2}>Mensajes</h2>
        {cita.notificaciones.length === 0 && <p className={`${ui.muted} mt-2`}>Sin mensajes.</p>}
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          {cita.notificaciones.map((n) => (
            <li key={n.id} className="flex flex-wrap justify-between gap-2 border-b border-line pb-2">
              <span>{n.tipo} · {n.canal}</span>
              <span className="text-muted">
                {n.estado} · {formatDateLong(n.enviarEn, tz)} {formatTime(n.enviarEn, tz)}
                {n.intentos > 0 && ` · ${n.intentos} intento(s)`}
              </span>
              {n.ultimoError && <span className="w-full text-danger">{n.ultimoError}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function CitaAdminPage(props: PageProps<"/admin/citas/[id]">) {
  return (
    <Suspense fallback={<p className={ui.muted}>Cargando cita…</p>}>
      <Detail {...props} />
    </Suspense>
  );
}
