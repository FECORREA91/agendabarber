import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { colombianHolidays } from "@/lib/domain/holidays-co";
import { toLocalDate } from "@/lib/domain/time";
import { getAjustes } from "@/lib/settings";
import { crearFestivoAction, eliminarFestivoAction } from "../config-actions";

const fmt = new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", weekday: "short", day: "numeric", month: "long" });
const label = (iso: string) => {
  const text = fmt.format(new Date(`${iso}T12:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

async function Content({ searchParams }: PageProps<"/admin/festivos">) {
  await connection();
  await requireAdmin();
  const ajustes = await getAjustes();
  const hoy = toLocalDate(new Date(), ajustes.zonaHoraria);
  const year = Number(hoy.slice(0, 4));
  const extras = await db.festivo.findMany({ where: { fecha: { gte: new Date(`${hoy}T00:00:00Z`) } }, orderBy: { fecha: "asc" } });
  const oficiales = [...colombianHolidays(year), ...colombianHolidays(year + 1)].filter((h) => h.date >= hoy).slice(0, 12);

  return (
    <>
      <Flash searchParams={await searchParams} />
      <section className={ui.card}>
        <h2 className={ui.h2}>Días de cierre adicionales</h2>
        <form action={crearFestivoAction} className="mt-4 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="fecha" className={ui.label}>Fecha</label>
            <input id="fecha" name="fecha" type="date" min={hoy} required className={ui.input} />
          </div>
          <div className="min-w-48 flex-1">
            <label htmlFor="nombre" className={ui.label}>Motivo</label>
            <input id="nombre" name="nombre" placeholder="Inventario, evento…" required className={ui.input} />
          </div>
          <button type="submit" className={ui.btnPrimary}>Agregar</button>
        </form>
        <ul className="mt-4 flex flex-col gap-2">
          {extras.length === 0 && <li className={ui.muted}>Ninguno.</li>}
          {extras.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-2 border-b border-line pb-2">
              <span>{label(f.fecha.toISOString().slice(0, 10))} · {f.nombre}</span>
              <form action={eliminarFestivoAction}>
                <input type="hidden" name="id" value={f.id} />
                <button type="submit" className="text-sm text-danger hover:underline">Eliminar</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${ui.card} mt-6`}>
        <h2 className={ui.h2}>Próximos festivos de Colombia</h2>
        <p className={`${ui.muted} mt-1`}>
          {ajustes.usarFestivosColombia
            ? "La barbería cierra automáticamente estos días (puedes cambiarlo en Ajustes)."
            : "Desactivado: la barbería abre en festivos según el horario de cada barbero."}
        </p>
        <ul className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
          {oficiales.map((h) => <li key={h.date} className="text-ink-soft">{label(h.date)} · {h.name}</li>)}
        </ul>
      </section>
    </>
  );
}

export default function FestivosPage(props: PageProps<"/admin/festivos">) {
  return (
    <>
      <h1 className={`${ui.h1} mb-6`}>Festivos y cierres</h1>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
