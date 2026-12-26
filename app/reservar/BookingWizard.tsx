"use client";

import { useActionState, useState } from "react";
import { SlotPicker, type DayOption } from "@/components/SlotPicker";
import { ui } from "@/components/ui";
import { reservarAction, type BookingFormState } from "./actions";

const ANY_BARBER = "cualquiera";

interface ServicioOption {
  id: string;
  nombre: string;
  descripcion: string | null;
  duracionMin: number;
  precio: number;
}

interface BarberoOption {
  id: string;
  nombre: string;
  servicioIds: string[];
}

type Props = {
  servicios: ServicioOption[];
  /** Servicio elegido desde la página de inicio. */
  servicioInicial: string | null;
  barberos: BarberoOption[];
  days: DayOption[];
  timeZone: string;
  politicaUrl: string;
};

const price = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

function StepHeader({ n, title, summary, onEdit }: { n: number; title: string; summary?: string; onEdit?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className={ui.h2}>
        <span className="mr-2 text-brand">{n}.</span>
        {title}
      </h2>
      {summary && onEdit && (
        <button type="button" onClick={onEdit} className="text-sm text-brand hover:underline">
          Cambiar
        </button>
      )}
    </div>
  );
}

export function BookingWizard({ servicios, servicioInicial, barberos, days, timeZone, politicaUrl }: Props) {
  const [servicioId, setServicioId] = useState<string | null>(servicioInicial);
  const [barberoId, setBarberoId] = useState<string | null>(null);
  const [inicio, setInicio] = useState<string | null>(null);
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [state, formAction, isPending] = useActionState<BookingFormState, FormData>(reservarAction, {});

  const servicio = servicios.find((s) => s.id === servicioId);
  const disponibles = barberos.filter((b) => servicioId && b.servicioIds.includes(servicioId));
  const barberoNombre = barberoId === ANY_BARBER ? "Cualquier barbero" : barberos.find((b) => b.id === barberoId)?.nombre;
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (servicios.length === 0) {
    return <p className={ui.muted}>Por ahora no hay servicios disponibles para reservar.</p>;
  }

  const paso = !servicio ? 1 : !barberoId ? 2 : !inicio ? 3 : 4;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className={ui.muted}>Paso {paso} de 4</p>
        <div aria-hidden="true" className="mt-2 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={`h-1.5 rounded-full transition-colors ${n <= paso ? "bg-brand" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <section className={ui.card} aria-labelledby="paso-servicio">
        <div id="paso-servicio">
          <StepHeader n={1} title="Servicio" summary={servicio?.nombre} onEdit={() => { setServicioId(null); setBarberoId(null); setInicio(null); }} />
        </div>
        {servicio ? (
          <p className="mt-2 text-ink-soft">
            {servicio.nombre} · {servicio.duracionMin} min · {price.format(servicio.precio)}
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-2">
            {servicios.map((s) => (
              <button key={s.id} type="button" className={ui.option} onClick={() => setServicioId(s.id)} data-testid={`servicio-${s.id}`}>
                <span>
                  <span className="block font-medium">{s.nombre}</span>
                  {s.descripcion && <span className="block text-sm text-muted">{s.descripcion}</span>}
                  <span className="block text-sm text-muted">{s.duracionMin} min</span>
                </span>
                <span className="font-semibold text-brand">{price.format(s.precio)}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {servicio && (
        <section className={ui.card} aria-labelledby="paso-barbero">
          <div id="paso-barbero">
            <StepHeader n={2} title="Barbero" summary={barberoNombre} onEdit={() => { setBarberoId(null); setInicio(null); }} />
          </div>
          {barberoId ? (
            <p className="mt-2 text-ink-soft">{barberoNombre}</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button type="button" className={ui.option} onClick={() => setBarberoId(ANY_BARBER)} data-testid="barbero-cualquiera">
                <span className="font-medium">Cualquier barbero</span>
                <span className="text-sm text-muted">Más horarios</span>
              </button>
              {disponibles.map((b) => (
                <button key={b.id} type="button" className={ui.option} onClick={() => setBarberoId(b.id)} data-testid={`barbero-${b.id}`}>
                  <span className="flex items-center gap-3 font-medium">
                    <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-brand-soft font-semibold text-brand">
                      {b.nombre.charAt(0)}
                    </span>
                    {b.nombre}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {servicio && barberoId && (
        <section className={ui.card} aria-labelledby="paso-horario">
          <h2 id="paso-horario" className={ui.h2}>
            <span className="mr-2 text-brand">3.</span>Fecha y hora
          </h2>
          <div className="mt-4">
            <SlotPicker
              key={`${servicio.id}-${barberoId}`}
              servicioId={servicio.id}
              barberoId={barberoId}
              days={days}
              timeZone={timeZone}
              value={inicio}
              onChange={setInicio}
            />
          </div>
        </section>
      )}

      {servicio && barberoId && inicio && (
        <form key={JSON.stringify(v)} action={formAction} onReset={() => setAceptaPolitica(false)} className={ui.card} aria-labelledby="paso-datos" noValidate>
          <h2 id="paso-datos" className={ui.h2}>
            <span className="mr-2 text-brand">4.</span>Tus datos
          </h2>
          <input type="hidden" name="servicioId" value={servicio.id} />
          <input type="hidden" name="barberoId" value={barberoId} />
          <input type="hidden" name="inicio" value={inicio} />

          <div className="mt-4 flex flex-col gap-4">
            <div>
              <label htmlFor="nombre" className={ui.label}>Nombre completo</label>
              <input id="nombre" name="nombre" defaultValue={v.nombre} autoComplete="name" required className={ui.input} aria-invalid={!!fe.nombre} aria-describedby={fe.nombre ? "nombre-error" : undefined} />
              {fe.nombre && <p id="nombre-error" className="mt-1 text-sm text-danger">{fe.nombre}</p>}
            </div>

            <div>
              <label htmlFor="whatsapp" className={ui.label}>WhatsApp</label>
              <div className="flex gap-2">
                <label htmlFor="indicativo" className="sr-only">Indicativo del país</label>
                <input id="indicativo" name="indicativo" defaultValue={v.indicativo ?? "+57"} inputMode="tel" className={`${ui.input} max-w-20 shrink-0`} aria-invalid={!!fe.indicativo} />
                <input id="whatsapp" name="whatsapp" defaultValue={v.whatsapp} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="300 123 4567" required className={ui.input} aria-invalid={!!fe.whatsapp} aria-describedby={fe.whatsapp ? "whatsapp-error" : undefined} />
              </div>
              {(fe.whatsapp ?? fe.indicativo) && <p id="whatsapp-error" className="mt-1 text-sm text-danger">{fe.whatsapp ?? fe.indicativo}</p>}
            </div>

            <div>
              <label htmlFor="email" className={ui.label}>Correo electrónico</label>
              <input id="email" name="email" defaultValue={v.email} type="email" autoComplete="email" required className={ui.input} aria-invalid={!!fe.email} aria-describedby={fe.email ? "email-error" : undefined} />
              {fe.email && <p id="email-error" className="mt-1 text-sm text-danger">{fe.email}</p>}
            </div>

            <div>
              <label className="flex items-start gap-3 text-sm text-ink-soft">
                <input type="checkbox" name="aceptaPolitica" required checked={aceptaPolitica} onChange={(e) => setAceptaPolitica(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand" aria-invalid={!!fe.aceptaPolitica} />
                <span>
                  Acepto la{" "}
                  <a href={politicaUrl} target="_blank" rel="noopener noreferrer" className="text-brand underline">
                    política de tratamiento de datos personales
                  </a>
                  .
                </span>
              </label>
              {fe.aceptaPolitica && <p className="mt-1 text-sm text-danger">{fe.aceptaPolitica}</p>}
            </div>

            {state.error && <p role="alert" className={ui.error}>{state.error}</p>}

            <button type="submit" className={ui.btnPrimary} disabled={isPending || !aceptaPolitica} aria-describedby={aceptaPolitica ? undefined : "politica-ayuda"}>
              {isPending ? "Agendando…" : "Agendar cita"}
            </button>
            {!aceptaPolitica && (
              <p id="politica-ayuda" className={`${ui.muted} text-center`}>Acepta la política de datos para agendar.</p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
