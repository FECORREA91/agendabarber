"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SlotPicker, type DayOption } from "@/components/SlotPicker";
import { ui } from "@/components/ui";
import { reagendarAction, type CitaActionState } from "../actions";

const ANY_BARBER = "cualquiera";

type Props = {
  token: string;
  servicioId: string;
  barberoId: string;
  barberoNombre: string;
  days: DayOption[];
  timeZone: string;
};

export function RescheduleForm({ token, servicioId, barberoId, barberoNombre, days, timeZone }: Props) {
  const [isAnyBarber, setIsAnyBarber] = useState(false);
  const [inicio, setInicio] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState<CitaActionState, FormData>(
    reagendarAction.bind(null, token),
    {},
  );
  const selectedBarber = isAnyBarber ? ANY_BARBER : barberoId;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className={ui.card}>
        <label className="flex items-center gap-3 text-sm text-ink-soft">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={isAnyBarber}
            onChange={(e) => {
              setIsAnyBarber(e.target.checked);
              setInicio(null);
            }}
          />
          Ver horarios con cualquier barbero (actual: {barberoNombre})
        </label>
        <div className="mt-4">
          <SlotPicker
            key={selectedBarber}
            servicioId={servicioId}
            barberoId={selectedBarber}
            days={days}
            timeZone={timeZone}
            value={inicio}
            onChange={setInicio}
          />
        </div>
      </div>
      <input type="hidden" name="barberoId" value={selectedBarber} />
      <input type="hidden" name="inicio" value={inicio ?? ""} />
      {state.error && <p role="alert" className={ui.error}>{state.error}</p>}
      <button type="submit" className={ui.btnPrimary} disabled={!inicio || isPending}>
        {isPending ? "Reagendando…" : "Confirmar nuevo horario"}
      </button>
      <Link href={`/cita/${token}`} className="text-center text-sm text-muted hover:text-ink">
        Volver sin cambios
      </Link>
    </form>
  );
}
