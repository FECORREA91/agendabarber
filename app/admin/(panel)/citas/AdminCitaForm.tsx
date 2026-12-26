"use client";

import { useActionState, useState } from "react";
import { SlotPicker, type DayOption } from "@/components/SlotPicker";
import { ui } from "@/components/ui";
import { adminCrearCitaAction, type AdminFormState } from "./actions";

const ANY_BARBER = "cualquiera";

type Props = {
  servicios: { id: string; nombre: string; duracionMin: number }[];
  barberos: { id: string; nombre: string; servicioIds: string[] }[];
  days: DayOption[];
  timeZone: string;
};

export function AdminCitaForm({ servicios, barberos, days, timeZone }: Props) {
  const [servicioId, setServicioId] = useState(servicios[0]?.id ?? "");
  const [barberoId, setBarberoId] = useState(ANY_BARBER);
  const [inicio, setInicio] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState<AdminFormState, FormData>(adminCrearCitaAction, {});
  const disponibles = barberos.filter((b) => b.servicioIds.includes(servicioId));

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className={`${ui.card} grid gap-4 sm:grid-cols-2`}>
        <div>
          <label htmlFor="servicioId" className={ui.label}>Servicio</label>
          <select
            id="servicioId"
            name="servicioId"
            value={servicioId}
            onChange={(e) => { setServicioId(e.target.value); setBarberoId(ANY_BARBER); setInicio(null); }}
            className={ui.input}
          >
            {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre} ({s.duracionMin} min)</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="barberoId" className={ui.label}>Barbero</label>
          <select
            id="barberoId"
            name="barberoId"
            value={barberoId}
            onChange={(e) => { setBarberoId(e.target.value); setInicio(null); }}
            className={ui.input}
          >
            <option value={ANY_BARBER}>Cualquiera disponible</option>
            {disponibles.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </div>
      </div>

      {servicioId && (
        <div className={ui.card}>
          <p className={`${ui.label} mb-3`}>Fecha y hora</p>
          <SlotPicker
            key={`${servicioId}-${barberoId}`}
            servicioId={servicioId}
            barberoId={barberoId}
            days={days}
            timeZone={timeZone}
            value={inicio}
            onChange={setInicio}
            admin
          />
        </div>
      )}
      <input type="hidden" name="inicio" value={inicio ?? ""} />

      <div className={`${ui.card} grid gap-4 sm:grid-cols-2`}>
        <div className="sm:col-span-2">
          <label htmlFor="nombre" className={ui.label}>Nombre del cliente</label>
          <input id="nombre" name="nombre" required className={ui.input} />
        </div>
        <div>
          <label htmlFor="whatsapp" className={ui.label}>WhatsApp</label>
          <div className="flex gap-2">
            <label htmlFor="indicativo" className="sr-only">Indicativo</label>
            <input id="indicativo" name="indicativo" defaultValue="+57" className={`${ui.input} w-20`} />
            <input id="whatsapp" name="whatsapp" type="tel" required className={ui.input} />
          </div>
        </div>
        <div>
          <label htmlFor="email" className={ui.label}>Correo</label>
          <input id="email" name="email" type="email" required className={ui.input} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="notas" className={ui.label}>Notas (opcional)</label>
          <textarea id="notas" name="notas" rows={2} maxLength={500} className={ui.input} />
        </div>
        <label className="flex items-start gap-3 text-sm text-ink-soft sm:col-span-2">
          <input type="checkbox" name="aceptaPolitica" className="mt-1 size-5 accent-brand" />
          El cliente autorizó el tratamiento de sus datos personales.
        </label>
      </div>

      {state.error && <p role="alert" className={ui.error}>{state.error}</p>}
      <button type="submit" className={ui.btnPrimary} disabled={!inicio || isPending}>
        {isPending ? "Guardando…" : "Crear cita"}
      </button>
    </form>
  );
}
