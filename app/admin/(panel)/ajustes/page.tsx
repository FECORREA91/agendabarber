import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getAjustes } from "@/lib/settings";
import { guardarAjustesAction } from "../config-actions";

function Field({ id, label, hint, ...input }: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className={ui.label}>{label}</label>
      <input id={id} name={id} className={ui.input} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

async function Content({ searchParams }: PageProps<"/admin/ajustes">) {
  await connection();
  await requireAdmin();
  const a = await getAjustes();
  const recordatoriosHoras = a.recordatoriosMin.map((m) => m / 60).join(", ");

  return (
    <>
      <Flash searchParams={await searchParams} />
      <form action={guardarAjustesAction} className="flex flex-col gap-4">
        <section className={`${ui.card} grid gap-4 sm:grid-cols-2`}>
          <h2 className={`${ui.h2} sm:col-span-2`}>Negocio</h2>
          <Field id="nombreNegocio" label="Nombre" defaultValue={a.nombreNegocio} required />
          <Field id="telefono" label="Teléfono de contacto" defaultValue={a.telefono} required />
          <div className="sm:col-span-2">
            <Field id="direccion" label="Dirección (aparece en los mensajes)" defaultValue={a.direccion} required />
          </div>
          <div className="sm:col-span-2">
            <Field id="politicaDatosUrl" label="Política de tratamiento de datos" defaultValue={a.politicaDatosUrl} hint="Ruta interna (/politica-de-datos) o enlace https:// a tu política." required />
          </div>
          <p className={`${ui.muted} sm:col-span-2`}>Zona horaria: {a.zonaHoraria}</p>
        </section>

        <section className={`${ui.card} grid gap-4 sm:grid-cols-2`}>
          <h2 className={`${ui.h2} sm:col-span-2`}>Reservas</h2>
          <div>
            <label htmlFor="intervaloMin" className={ui.label}>Intervalo entre horarios</label>
            <select id="intervaloMin" name="intervaloMin" defaultValue={a.intervaloMin} className={ui.input}>
              {[10, 15, 20, 30, 60].map((v) => <option key={v} value={v}>{v} minutos</option>)}
            </select>
          </div>
          <Field id="diasMaxReserva" label="Días máximos de anticipación" type="number" min={1} max={180} defaultValue={a.diasMaxReserva} required />
          <Field id="antelacionMinReservaMin" label="Antelación mínima para reservar (min)" type="number" min={0} defaultValue={a.antelacionMinReservaMin} required />
          <Field id="antelacionCancelarMin" label="Antelación mínima para cancelar/reagendar (min)" type="number" min={0} defaultValue={a.antelacionCancelarMin} required />
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="usarFestivosColombia" defaultChecked={a.usarFestivosColombia} className="size-5 accent-brand" />
            Cerrar en festivos de Colombia
          </label>
        </section>

        <section className={ui.card}>
          <h2 className={`${ui.h2} mb-4`}>Recordatorios</h2>
          <Field id="recordatorios" label="Horas antes de la cita" defaultValue={recordatoriosHoras} hint="Separa con coma. Ejemplo: 24, 2 → un recordatorio 24 h antes y otro 2 h antes." />
        </section>

        <button type="submit" className={ui.btnPrimary}>Guardar ajustes</button>
      </form>
    </>
  );
}

export default function AjustesPage(props: PageProps<"/admin/ajustes">) {
  return (
    <>
      <h1 className={`${ui.h1} mb-6`}>Ajustes</h1>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
