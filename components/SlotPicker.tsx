"use client";

import { useEffect, useState } from "react";
import { ui } from "./ui";

export interface DayOption {
  /** YYYY-MM-DD local. */
  fecha: string;
  /** Etiqueta corta, p. ej. "mar 20 oct". */
  etiqueta: string;
  cerrado: boolean;
}

interface SlotPickerProps {
  servicioId: string;
  barberoId: string;
  days: readonly DayOption[];
  timeZone: string;
  value: string | null;
  onChange: (inicioIso: string | null) => void;
  /** Panel: ignora la antelación mínima y excluye la cita que se edita. */
  admin?: boolean;
  excludeCitaId?: string;
}

interface Slot {
  inicio: string;
  barberoIds: string[];
}

/** Resultado de la última consulta; si su clave no coincide con la actual, se está cargando. */
type LoadResult = { key: string; status: "error" } | { key: string; status: "ready"; slots: Slot[] };

export function SlotPicker({
  servicioId,
  barberoId,
  days,
  timeZone,
  value,
  onChange,
  admin = false,
  excludeCitaId,
}: SlotPickerProps) {
  const firstOpen = days.find((d) => !d.cerrado)?.fecha ?? days[0]?.fecha ?? "";
  const [fecha, setFecha] = useState(firstOpen);
  const [result, setResult] = useState<LoadResult | null>(null);

  const query = new URLSearchParams({ servicioId, barberoId, fecha });
  if (admin) query.set("admin", "1");
  if (excludeCitaId) query.set("excluir", excludeCitaId);
  const requestKey = query.toString();
  const state = result?.key === requestKey ? result : { status: "loading" as const };

  useEffect(() => {
    if (!fecha) return;
    const controller = new AbortController();
    fetch(`/api/disponibilidad?${requestKey}`, { signal: controller.signal })
      .then(async (res) => {
        const body = (await res.json()) as { success: boolean; data?: Slot[] };
        if (!res.ok || !body.success || !body.data) throw new Error("bad response");
        setResult({ key: requestKey, status: "ready", slots: body.data });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setResult({ key: requestKey, status: "error" });
      });
    return () => controller.abort();
  }, [requestKey, fecha]);

  const timeFmt = new Intl.DateTimeFormat("es-CO", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Fecha" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {days.map((d) => (
          <button
            key={d.fecha}
            type="button"
            disabled={d.cerrado}
            aria-pressed={d.fecha === fecha}
            data-testid={`dia-${d.fecha}`}
            onClick={() => {
              setFecha(d.fecha);
              onChange(null);
            }}
            className="flex min-w-16 shrink-0 flex-col items-center rounded-xl border border-line bg-surface px-3 py-2 text-sm transition-colors hover:border-brand disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:border-brand aria-pressed:bg-brand-soft"
          >
            {d.etiqueta}
            {d.cerrado && <span className="text-[10px] normal-case text-muted">Cerrado</span>}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {state.status === "loading" && <p className={ui.muted}>Buscando horarios disponibles…</p>}
        {state.status === "error" && (
          <p className={ui.error}>No pudimos cargar los horarios. Intenta de nuevo en un momento.</p>
        )}
        {state.status === "ready" && state.slots.length === 0 && (
          <p className={ui.muted}>No hay horarios disponibles este día. Prueba otra fecha.</p>
        )}
        {state.status === "ready" && state.slots.length > 0 && (
          <div role="group" aria-label="Hora" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {state.slots.map((s) => (
              <button
                key={s.inicio}
                type="button"
                aria-pressed={s.inicio === value}
                data-testid="franja"
                onClick={() => onChange(s.inicio)}
                className="rounded-lg border border-line bg-surface px-2 py-2.5 text-sm font-medium transition-colors hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
              >
                {timeFmt.format(new Date(s.inicio))}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
