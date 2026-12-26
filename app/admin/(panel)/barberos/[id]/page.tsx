import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { DIAS_SEMANA, formatRanges } from "@/lib/domain/schedule";
import { guardarBarberoAction } from "../../config-actions";

/** Orden de visualización: lunes primero. */
const DIAS_ORDEN = [1, 2, 3, 4, 5, 6, 0] as const;

async function Content({ params, searchParams }: PageProps<"/admin/barberos/[id]">) {
  await connection();
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "nuevo";
  const [barbero, servicios] = await Promise.all([
    isNew ? null : db.barbero.findUnique({ where: { id }, include: { servicios: true, horarios: true } }),
    db.servicio.findMany({ orderBy: [{ orden: "asc" }, { nombre: "asc" }] }),
  ]);
  if (!isNew && !barbero) notFound();

  const ofrece = new Set(barbero?.servicios.map((s) => s.servicioId));
  const horarioDe = (dia: number) =>
    formatRanges((barbero?.horarios ?? []).filter((h) => h.diaSemana === dia).map((h) => ({ startMin: h.inicioMin, endMin: h.finMin })));

  return (
    <>
      <Flash searchParams={await searchParams} />
      <h1 className={`${ui.h1} mb-6`}>{barbero?.nombre ?? "Nuevo barbero"}</h1>
      <form action={guardarBarberoAction} className="flex flex-col gap-4">
        {barbero && <input type="hidden" name="id" value={barbero.id} />}
        <section className={`${ui.card} grid gap-4 sm:grid-cols-2`}>
          <div>
            <label htmlFor="nombre" className={ui.label}>Nombre</label>
            <input id="nombre" name="nombre" defaultValue={barbero?.nombre} required className={ui.input} />
          </div>
          <div>
            <label htmlFor="gcal" className={ui.label}>ID de Google Calendar (opcional)</label>
            <input id="gcal" name="googleCalendarId" defaultValue={barbero?.googleCalendarId ?? ""} placeholder="Se configura en la fase 2" className={ui.input} />
          </div>
          {barbero && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="activo" defaultChecked={barbero.activo} className="size-5 accent-brand" />
              Activo (recibe reservas)
            </label>
          )}
        </section>

        <fieldset className={ui.card}>
          <legend className={`${ui.h2} px-1`}>Servicios que ofrece</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {servicios.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="servicios" value={s.id} defaultChecked={ofrece.has(s.id)} className="size-5 accent-brand" />
                {s.nombre} {!s.activo && <span className="text-muted">(inactivo)</span>}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={ui.card}>
          <legend className={`${ui.h2} px-1`}>Horario laboral</legend>
          <p className={`${ui.muted} mb-4`}>Formato HH:MM-HH:MM, separa varias franjas con coma (p. ej. 09:00-12:00, 13:00-19:00). Vacío = no trabaja.</p>
          <div className="flex flex-col gap-3">
            {DIAS_ORDEN.map((dia) => (
              <div key={dia} className="grid items-center gap-1 sm:grid-cols-[8rem_1fr]">
                <label htmlFor={`dia-${dia}`} className="text-sm font-medium text-ink-soft">{DIAS_SEMANA[dia]}</label>
                <input id={`dia-${dia}`} name={`dia-${dia}`} defaultValue={horarioDe(dia)} placeholder="Descanso" className={ui.input} />
              </div>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-2">
          <button type="submit" className={ui.btnPrimary}>Guardar</button>
          <Link href="/admin/barberos" className={ui.btnSecondary}>Volver</Link>
        </div>
      </form>
    </>
  );
}

export default function BarberoPage(props: PageProps<"/admin/barberos/[id]">) {
  return (
    <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
      <Content {...props} />
    </Suspense>
  );
}
