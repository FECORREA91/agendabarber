import "server-only";
import type { Interval } from "@/lib/domain/availability";
import { env } from "@/lib/env";

/**
 * Puerto de calendario externo. Fase 1: implementación simulada.
 * TODO(fase 2): implementación con Google Calendar (googleapis, cuenta de servicio).
 */
export interface CalendarEventInput {
  citaId: string;
  barberoCalendarId: string | null;
  titulo: string;
  descripcion: string;
  inicio: Date;
  fin: Date;
}

export interface CalendarPort {
  /** Intervalos ocupados en el calendario externo (eventos ajenos a la app). */
  busy(barberoCalendarId: string | null, from: Date, to: Date): Promise<Interval[]>;
  /** Crea o actualiza el evento; devuelve su id externo. */
  upsertEvent(eventId: string | null, input: CalendarEventInput): Promise<string>;
  deleteEvent(eventId: string, barberoCalendarId: string | null): Promise<void>;
}

const mockCalendar: CalendarPort = {
  busy: async () => [],
  upsertEvent: async (eventId, input) => eventId ?? `mock-${input.citaId}`,
  deleteEvent: async () => undefined,
};

export function getCalendar(): CalendarPort {
  switch (env.CALENDAR_PROVIDER) {
    case "google":
      throw new Error("TODO(fase 2): proveedor de Google Calendar aún no implementado.");
    default:
      return mockCalendar;
  }
}
