import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { guardarServicioAction } from "../config-actions";

type ServicioRow = {
  id?: string;
  nombre?: string;
  descripcion?: string | null;
  duracionMin?: number;
  precio?: number;
  orden?: number;
  activo?: boolean;
};

function ServicioForm({ s }: { s: ServicioRow }) {
  const key = s.id ?? "nuevo";
  return (
    <form action={guardarServicioAction} className={`${ui.card} grid gap-3 sm:grid-cols-6`}>
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <div className="sm:col-span-2">
        <label htmlFor={`nombre-${key}`} className={ui.label}>Nombre</label>
        <input id={`nombre-${key}`} name="nombre" defaultValue={s.nombre} required className={ui.input} />
      </div>
      <div>
        <label htmlFor={`dur-${key}`} className={ui.label}>Duración (min)</label>
        <input id={`dur-${key}`} name="duracionMin" type="number" min={5} step={5} defaultValue={s.duracionMin ?? 30} required className={ui.input} />
      </div>
      <div>
        <label htmlFor={`precio-${key}`} className={ui.label}>Precio (COP)</label>
        <input id={`precio-${key}`} name="precio" type="number" min={0} step={1000} defaultValue={s.precio ?? 0} required className={ui.input} />
      </div>
      <div>
        <label htmlFor={`orden-${key}`} className={ui.label}>Orden</label>
        <input id={`orden-${key}`} name="orden" type="number" min={0} defaultValue={s.orden ?? 0} className={ui.input} />
      </div>
      <div className="flex items-end">
        {s.id && (
          <label className="flex items-center gap-2 pb-3 text-sm">
            <input type="checkbox" name="activo" defaultChecked={s.activo} className="size-5 accent-brand" /> Activo
          </label>
        )}
      </div>
      <div className="sm:col-span-5">
        <label htmlFor={`desc-${key}`} className={ui.label}>Descripción</label>
        <input id={`desc-${key}`} name="descripcion" defaultValue={s.descripcion ?? ""} className={ui.input} />
      </div>
      <div className="flex items-end">
        <button type="submit" className={`${ui.btnPrimary} w-full`}>{s.id ? "Guardar" : "Agregar"}</button>
      </div>
    </form>
  );
}

async function Content({ searchParams }: PageProps<"/admin/servicios">) {
  await connection();
  await requireAdmin();
  const servicios = await db.servicio.findMany({ orderBy: [{ orden: "asc" }, { nombre: "asc" }] });
  return (
    <>
      <Flash searchParams={await searchParams} />
      <div className="flex flex-col gap-3">
        {servicios.map((s) => <ServicioForm key={s.id} s={s} />)}
      </div>
      <h2 className={`${ui.h2} mb-3 mt-8`}>Nuevo servicio</h2>
      <ServicioForm s={{}} />
    </>
  );
}

export default function ServiciosPage(props: PageProps<"/admin/servicios">) {
  return (
    <>
      <h1 className={`${ui.h1} mb-2`}>Servicios</h1>
      <p className={`${ui.muted} mb-6`}>Desactivar un servicio lo oculta de las reservas; las citas existentes se mantienen.</p>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
