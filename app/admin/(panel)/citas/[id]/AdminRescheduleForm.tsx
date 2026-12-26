"use client";

import { useActionState, useState } from "react";
import { SlotPicker, type DayOption } from "@/components/SlotPicker";
import { ui } from "@/components/ui";
import { adminReagendarAction, type AdminFormState } from "../actions";

type Props = {
  citaId: string;
  servicioId: string;
  barberoId: string;
  servicios: { id: string; nombre: string; duracionMin: number }[];
  barberos: { id: string; nombre: string; servicioIds: string[] }[];
  days: DayOption[];
  timeZone: string;
};

export function AdminRescheduleForm(props: Props) {
  const { citaId, servicios, barberos, days, timeZone } = props;
  const [servicioId, setServicioId] = useState(props.servicioId);
  const [barberoId, setBarberoId] = useState(props.barberoId);
  const [inicio, setInicio] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState<AdminFormState, FormData>(adminReagendarAction, {});
  const disponibles = barberos.filter((b) => b.servicioIds.includes(servicioId));

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="citaId" value={citaId} />
      <input type="hidden" name="inicio" value={inicio ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="r-servicio" className={ui.label}>Servicio</label>
          <select id="r-servicio" name="servicioId" value={servicioId} className={ui.input}
            onChange={(e) => { setServicioId(e.target.value); setInicio(null); }}>
            {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="r-barbero" className={ui.label}>Barbero</label>
          <select id="r-barbero" name="barberoId" value={barberoId} className={ui.input}
            onChange={(e) => { setBarberoId(e.target.value); setInicio(null); }}>
            {disponibles.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </div>
      </div>
      <SlotPicker
        key={`${servicioId}-${barberoId}`}
        servicioId={servicioId}
        barberoId={barberoId}
        days={days}
        timeZone={timeZone}
        value={inicio}
        onChange={setInicio}
        admin
        excludeCitaId={citaId}
      />
      {state.error && <p role="alert" className={ui.error}>{state.error}</p>}
      <button type="submit" className={ui.btnPrimary} disabled={!inicio || isPending}>
        {isPending ? "Guardando…" : "Guardar nuevo horario"}
      </button>
    </form>
  );
}
