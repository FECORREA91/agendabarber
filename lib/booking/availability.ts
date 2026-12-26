import "server-only";
import { db } from "@/lib/db";
import { computeSlots, type Interval } from "@/lib/domain/availability";
import { ACTIVE_STATUSES } from "@/lib/domain/policy";
import { ANY_BARBER } from "@/lib/domain/schemas";
import { addDaysLocal, localToUtc, weekdayOf } from "@/lib/domain/time";
import { getCalendar } from "@/lib/integrations/calendar";
import { getAjustes, isClosedDay } from "@/lib/settings";

export interface Slot {
  /** ISO UTC. */
  inicio: string;
  /** Barberos libres en esa franja (en orden de preferencia). */
  barberoIds: string[];
}

export interface SlotOptions {
  /** Cita a ignorar al calcular ocupación (cuando se reagenda). */
  excludeCitaId?: string;
  /** El panel puede saltarse la antelación mínima. */
  ignoreLeadTime?: boolean;
}

/** Barberos activos que ofrecen el servicio (o solo el indicado). */
async function candidateBarbers(servicioId: string, barberoId: string) {
  return db.barbero.findMany({
    where: {
      activo: true,
      servicios: { some: { servicioId } },
      ...(barberoId === ANY_BARBER ? {} : { id: barberoId }),
    },
    select: { id: true, googleCalendarId: true, horarios: true },
    orderBy: { nombre: "asc" },
  });
}

/** Ocupación de un barbero en un rango: citas activas, bloqueos y calendario externo. */
export async function busyIntervals(
  barbero: { id: string; googleCalendarId: string | null },
  from: Date,
  to: Date,
  excludeCitaId?: string,
): Promise<Interval[]> {
  const [citas, bloqueos, externos] = await Promise.all([
    db.cita.findMany({
      where: {
        barberoId: barbero.id,
        estado: { in: [...ACTIVE_STATUSES] },
        inicio: { lt: to },
        fin: { gt: from },
        ...(excludeCitaId ? { id: { not: excludeCitaId } } : {}),
      },
      select: { inicio: true, fin: true },
    }),
    db.bloqueo.findMany({
      where: {
        OR: [{ barberoId: barbero.id }, { barberoId: null }],
        inicio: { lt: to },
        fin: { gt: from },
      },
      select: { inicio: true, fin: true },
    }),
    getCalendar().busy(barbero.googleCalendarId, from, to),
  ]);
  return [
    ...citas.map((c) => ({ start: c.inicio, end: c.fin })),
    ...bloqueos.map((b) => ({ start: b.inicio, end: b.fin })),
    ...externos,
  ];
}

export async function getSlots(
  servicioId: string,
  barberoId: string,
  fecha: string,
  options: SlotOptions = {},
): Promise<Slot[]> {
  const ajustes = await getAjustes();
  const servicio = await db.servicio.findFirst({ where: { id: servicioId, activo: true } });
  if (!servicio || (await isClosedDay(fecha, ajustes))) return [];

  const tz = ajustes.zonaHoraria;
  const dayStart = localToUtc(fecha, 0, tz);
  const dayEnd = localToUtc(addDaysLocal(fecha, 1), 0, tz);
  const weekday = weekdayOf(fecha);
  const barberos = await candidateBarbers(servicioId, barberoId);

  const perBarber = await Promise.all(
    barberos.map(async (b) => {
      const busy = await busyIntervals(b, dayStart, dayEnd, options.excludeCitaId);
      const slots = computeSlots({
        date: fecha,
        timeZone: tz,
        durationMin: servicio.duracionMin,
        stepMin: ajustes.intervaloMin,
        workingRanges: b.horarios
          .filter((h) => h.diaSemana === weekday)
          .map((h) => ({ startMin: h.inicioMin, endMin: h.finMin })),
        busy,
        now: new Date(),
        minLeadMin: options.ignoreLeadTime ? 0 : ajustes.antelacionMinReservaMin,
      });
      return { barberoId: b.id, slots };
    }),
  );

  const byStart = new Map<string, string[]>();
  for (const { barberoId: id, slots } of perBarber) {
    for (const s of slots) {
      const key = s.toISOString();
      byStart.set(key, [...(byStart.get(key) ?? []), id]);
    }
  }
  return [...byStart.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([inicio, barberoIds]) => ({ inicio, barberoIds }));
}
