import Link from "next/link";
import { useState } from "react";
import { ESTADO_BADGE } from "@/app/admin/(panel)/estado";
import { CitaActions } from "@/app/cita/[token]/CitaActions";
import { RescheduleForm } from "@/app/cita/[token]/reagendar/RescheduleForm";
import { BookingWizard } from "@/app/reservar/BookingWizard";
import { PublicShell } from "@/components/PublicShell";
import type { DayOption } from "@/components/SlotPicker";
import { ui } from "@/components/ui";
import { isColombianHoliday } from "@/lib/domain/holidays-co";
import { canClientModify, isActiveStatus } from "@/lib/domain/policy";
import { addDaysLocal, formatDateLong, formatPrice, formatTime, localToUtc } from "@/lib/domain/time";
import { BARBEROS, buscarCita, cambiarEstado, citasDelDia, hoy, NEGOCIO, reiniciar, SERVICIOS } from "./almacen";

const TZ = NEGOCIO.zonaHoraria;
const servicioDe = (id: string) => SERVICIOS.find((s) => s.id === id)!;
const barberoDe = (id: string) => BARBEROS.find((b) => b.id === id)!;

function dias(): DayOption[] {
  const fmt = new Intl.DateTimeFormat("es-CO", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
  return Array.from({ length: NEGOCIO.diasMaxReserva + 1 }, (_, i) => {
    const fecha = addDaysLocal(hoy(), i);
    const texto = fmt.format(localToUtc(fecha, 12 * 60, TZ)).replace(/\./g, "");
    return { fecha, etiqueta: texto.charAt(0).toUpperCase() + texto.slice(1), cerrado: isColombianHoliday(fecha) };
  });
}

export function Reservar({ servicio }: { servicio: string | null }) {
  return (
    <PublicShell>
      <div className={ui.page}>
        <Link href="/" className="text-sm text-muted hover:text-ink">← Inicio</Link>
        <h1 className={`${ui.h1} mt-2`}>Reserva tu cita</h1>
        <div className="mt-6">
          <BookingWizard
            servicios={SERVICIOS}
            servicioInicial={SERVICIOS.find((s) => s.id === servicio)?.id ?? null}
            barberos={BARBEROS}
            days={dias()}
            timeZone={TZ}
            politicaUrl="#/politica-de-datos"
          />
        </div>
      </div>
    </PublicShell>
  );
}

const AVISOS: Record<string, string> = {
  nueva: "¡Listo! Tu cita de prueba quedó agendada. En la app real recibirías la confirmación por WhatsApp y correo.",
  reagendada: "Tu cita fue reagendada.",
  cancelada: "Tu cita fue cancelada.",
  confirmada: "¡Gracias! Confirmaste tu asistencia.",
};

function CitaNoEncontrada() {
  return (
    <div className={ui.card}>
      <h1 className={ui.h1}>Cita no encontrada</h1>
      <p className="mt-2 text-ink-soft">En la demo, cada cita solo existe en el navegador donde se creó.</p>
      <Link href="/reservar" className={`${ui.btnPrimary} mt-6`}>Agendar una cita</Link>
    </div>
  );
}

export function DetalleCita({ id, query }: { id: string; query: URLSearchParams }) {
  const cita = buscarCita(id);
  if (!cita) return <PublicShell><div className={ui.page}><CitaNoEncontrada /></div></PublicShell>;

  const inicio = new Date(cita.inicio);
  const servicio = servicioDe(cita.servicioId);
  const permiso = canClientModify({ inicio, estado: cita.estado }, new Date(), NEGOCIO.antelacionCancelarMin);
  const activa = isActiveStatus(cita.estado);
  const aviso = Object.keys(AVISOS).find((k) => query.has(k));
  const filas = [
    ["Fecha", formatDateLong(inicio, TZ)],
    ["Hora", `${formatTime(inicio, TZ)} – ${formatTime(new Date(cita.fin), TZ)}`],
    ["Barbero", barberoDe(cita.barberoId).nombre],
    ["Precio", formatPrice(servicio.precio)],
    ["Dirección", NEGOCIO.direccion],
  ];

  return (
    <PublicShell>
      <div className={`${ui.page} flex flex-col gap-4`}>
        <Link href="/" className="text-sm text-muted hover:text-ink">← Inicio</Link>
        {aviso && <p role="status" className={ui.success}>{AVISOS[aviso]}</p>}
        <article className={ui.card} data-testid="detalle-cita">
          <p className="text-sm font-medium text-brand">{ESTADO_BADGE[cita.estado].label}</p>
          <h1 className={`${ui.h1} mt-1`}>{servicio.nombre}</h1>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-ink-soft">
            {filas.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </article>
        {activa && permiso.ok && <CitaActions token={id} canConfirm={cita.estado === "PENDIENTE"} />}
        {activa && !permiso.ok && <p className={ui.muted}>{permiso.reason}</p>}
        {!activa && <Link href="/reservar" className={ui.btnSecondary}>Agendar otra cita</Link>}
      </div>
    </PublicShell>
  );
}

export function Reagendar({ id }: { id: string }) {
  const cita = buscarCita(id);
  return (
    <PublicShell>
      <div className={ui.page}>
        {cita ? (
          <>
            <h1 className={ui.h1}>Reagendar cita</h1>
            <div className="mt-6">
              <RescheduleForm
                token={id}
                servicioId={cita.servicioId}
                barberoId={cita.barberoId}
                barberoNombre={barberoDe(cita.barberoId).nombre}
                days={dias()}
                timeZone={TZ}
              />
            </div>
          </>
        ) : (
          <CitaNoEncontrada />
        )}
      </div>
    </PublicShell>
  );
}

export function Panel() {
  const [fecha, setFecha] = useState(hoy);
  const [barberoId, setBarberoId] = useState("");
  const [, refrescar] = useState(0);
  const citas = citasDelDia(fecha).filter((c) => !barberoId || c.barberoId === barberoId);

  const marcar = (id: string, estado: "COMPLETADA" | "NO_ASISTIO" | "CANCELADA") => {
    cambiarEstado(id, estado);
    refrescar((n) => n + 1);
  };

  return (
    <PublicShell>
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <p className={ui.muted}>Panel del negocio</p>
        <h1 className={`${ui.h1} mt-1`}>{formatDateLong(localToUtc(fecha, 12 * 60, TZ), TZ)}</h1>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" className={ui.btnSecondary} aria-label="Día anterior" onClick={() => setFecha(addDaysLocal(fecha, -1))}>←</button>
          <button type="button" className={ui.btnSecondary} onClick={() => setFecha(hoy())}>Hoy</button>
          <button type="button" className={ui.btnSecondary} aria-label="Día siguiente" onClick={() => setFecha(addDaysLocal(fecha, 1))}>→</button>
          <select aria-label="Barbero" value={barberoId} onChange={(e) => setBarberoId(e.target.value)} className={`${ui.input} sm:max-w-56`}>
            <option value="">Todos los barberos</option>
            {BARBEROS.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </div>

        <section className="mt-6 flex flex-col gap-2" aria-label="Citas del día">
          {citas.length === 0 && <p className={ui.muted}>No hay citas este día.</p>}
          {citas.map((c) => (
            <article key={c.id} data-testid="cita-agenda" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
              <div>
                <p className="font-semibold">
                  {formatTime(new Date(c.inicio), TZ)} – {formatTime(new Date(c.fin), TZ)} · {c.cliente}
                </p>
                <p className={ui.muted}>{servicioDe(c.servicioId).nombre} con {barberoDe(c.barberoId).nombre}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {isActiveStatus(c.estado) && (
                  <>
                    <button type="button" className="py-1 text-brand hover:underline" onClick={() => marcar(c.id, "COMPLETADA")}>Asistió</button>
                    <button type="button" className="py-1 text-ink-soft hover:underline" onClick={() => marcar(c.id, "NO_ASISTIO")}>No asistió</button>
                    <button type="button" className="py-1 text-danger hover:underline" onClick={() => marcar(c.id, "CANCELADA")}>Cancelar</button>
                  </>
                )}
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${ESTADO_BADGE[c.estado].className}`}>
                  {ESTADO_BADGE[c.estado].label}
                </span>
              </div>
            </article>
          ))}
        </section>

        <button type="button" className="mt-8 text-sm text-muted hover:text-ink" onClick={() => { reiniciar(); refrescar((n) => n + 1); }}>
          Borrar mis pruebas y empezar de nuevo
        </button>
      </div>
    </PublicShell>
  );
}
