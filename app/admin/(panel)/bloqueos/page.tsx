import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateLong, formatTime, toLocalDate } from "@/lib/domain/time";
import { getAjustes } from "@/lib/settings";
import { crearBloqueoAction, eliminarBloqueoAction } from "../config-actions";

async function Content({ searchParams }: PageProps<"/admin/bloqueos">) {
  await connection();
  await requireAdmin();
  const { zonaHoraria: tz } = await getAjustes();
  const [bloqueos, barberos] = await Promise.all([
    db.bloqueo.findMany({
      where: { fin: { gte: new Date() } },
      orderBy: { inicio: "asc" },
      include: { barbero: { select: { nombre: true } } },
    }),
    db.barbero.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);
  const hoy = toLocalDate(new Date(), tz);
  const fmt = (d: Date) => `${formatDateLong(d, tz)} ${formatTime(d, tz)}`;

  return (
    <>
      <Flash searchParams={await searchParams} />
      <form action={crearBloqueoAction} className={`${ui.card} grid gap-3 sm:grid-cols-2`}>
        <h2 className={`${ui.h2} sm:col-span-2`}>Nuevo bloqueo</h2>
        <div className="sm:col-span-2">
          <label htmlFor="barberoId" className={ui.label}>Aplica a</label>
          <select id="barberoId" name="barberoId" className={ui.input}>
            <option value="">Toda la barbería</option>
            {barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="fechaInicio" className={ui.label}>Desde</label>
            <input id="fechaInicio" name="fechaInicio" type="date" defaultValue={hoy} required className={ui.input} />
          </div>
          <div>
            <label htmlFor="horaInicio" className={ui.label}>Hora</label>
            <input id="horaInicio" name="horaInicio" type="time" defaultValue="12:00" required className={ui.input} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="fechaFin" className={ui.label}>Hasta</label>
            <input id="fechaFin" name="fechaFin" type="date" defaultValue={hoy} required className={ui.input} />
          </div>
          <div>
            <label htmlFor="horaFin" className={ui.label}>Hora</label>
            <input id="horaFin" name="horaFin" type="time" defaultValue="13:00" required className={ui.input} />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="motivo" className={ui.label}>Motivo</label>
          <input id="motivo" name="motivo" placeholder="Vacaciones, cita médica, capacitación…" required className={ui.input} />
        </div>
        <button type="submit" className={`${ui.btnPrimary} sm:col-span-2`}>Crear bloqueo</button>
      </form>

      <h2 className={`${ui.h2} mb-3 mt-8`}>Bloqueos vigentes</h2>
      {bloqueos.length === 0 && <p className={ui.muted}>No hay bloqueos programados.</p>}
      <ul className="flex flex-col gap-2">
        {bloqueos.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-4">
            <div>
              <p className="font-medium">{b.motivo} · {b.barbero?.nombre ?? "Toda la barbería"}</p>
              <p className="text-sm text-muted">{fmt(b.inicio)} → {fmt(b.fin)}</p>
            </div>
            <form action={eliminarBloqueoAction}>
              <input type="hidden" name="id" value={b.id} />
              <button type="submit" className={ui.btnDanger}>Eliminar</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function BloqueosPage(props: PageProps<"/admin/bloqueos">) {
  return (
    <>
      <h1 className={`${ui.h1} mb-6`}>Bloqueos y ausencias</h1>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
