import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDaysLocal, formatDateLong, formatTime, ISO_DATE_RE, localToUtc, toLocalDate } from "@/lib/domain/time";
import { getAjustes } from "@/lib/settings";
import { ESTADO_BADGE } from "./estado";

async function Agenda({ searchParams }: PageProps<"/admin">) {
  await connection();
  await requireAdmin();
  const sp = await searchParams;
  const ajustes = await getAjustes();
  const tz = ajustes.zonaHoraria;

  const fecha = typeof sp.fecha === "string" && ISO_DATE_RE.test(sp.fecha) ? sp.fecha : toLocalDate(new Date(), tz);
  const barberoId = typeof sp.barbero === "string" && sp.barbero ? sp.barbero : undefined;

  const [barberos, citas] = await Promise.all([
    db.barbero.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    db.cita.findMany({
      where: {
        inicio: { gte: localToUtc(fecha, 0, tz), lt: localToUtc(addDaysLocal(fecha, 1), 0, tz) },
        ...(barberoId ? { barberoId } : {}),
      },
      orderBy: [{ inicio: "asc" }],
      include: { servicio: { select: { nombre: true } }, barbero: { select: { nombre: true } }, cliente: { select: { nombre: true } } },
    }),
  ]);

  const qs = (f: string) => `?fecha=${f}${barberoId ? `&barbero=${barberoId}` : ""}`;

  return (
    <>
      <Flash searchParams={sp} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={ui.h1}>{formatDateLong(localToUtc(fecha, 12 * 60, tz), tz)}</h1>
        <Link href="/admin/citas/nueva" className={ui.btnPrimary}>+ Nueva cita</Link>
      </div>

      <form className="mt-4 flex flex-wrap items-end gap-2" action="/admin">
        <Link href={qs(addDaysLocal(fecha, -1))} className={ui.btnSecondary} aria-label="Día anterior">←</Link>
        <div>
          <label htmlFor="fecha" className="sr-only">Fecha</label>
          <input id="fecha" type="date" name="fecha" defaultValue={fecha} className={ui.input} />
        </div>
        <div>
          <label htmlFor="barbero" className="sr-only">Barbero</label>
          <select id="barbero" name="barbero" defaultValue={barberoId ?? ""} className={ui.input}>
            <option value="">Todos los barberos</option>
            {barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </div>
        <button type="submit" className={ui.btnSecondary}>Ver</button>
        <Link href={qs(addDaysLocal(fecha, 1))} className={ui.btnSecondary} aria-label="Día siguiente">→</Link>
        <Link href="/admin" className="px-2 text-sm text-brand">Hoy</Link>
      </form>

      <section className="mt-6 flex flex-col gap-2" aria-label="Citas del día">
        {citas.length === 0 && <p className={ui.muted}>No hay citas este día.</p>}
        {citas.map((c) => (
          <Link
            key={c.id}
            href={`/admin/citas/${c.id}`}
            data-testid="cita-agenda"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-4 hover:border-brand"
          >
            <div>
              <p className="font-semibold">
                {formatTime(c.inicio, tz)} – {formatTime(c.fin, tz)} · {c.cliente.nombre}
              </p>
              <p className="text-sm text-muted">{c.servicio.nombre} con {c.barbero.nombre}</p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${ESTADO_BADGE[c.estado].className}`}>
              {ESTADO_BADGE[c.estado].label}
            </span>
          </Link>
        ))}
      </section>
    </>
  );
}

export default function AgendaPage(props: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className={ui.muted}>Cargando agenda…</p>}>
      <Agenda {...props} />
    </Suspense>
  );
}
