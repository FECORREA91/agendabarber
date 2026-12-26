import { localToUtc } from "./time";

export interface Interval {
  start: Date;
  end: Date;
}

/** Franja laboral en minutos desde medianoche (hora local de la barbería). */
export interface MinuteRange {
  startMin: number;
  endMin: number;
}

export interface AvailabilityInput {
  /** Fecha local YYYY-MM-DD. */
  date: string;
  timeZone: string;
  durationMin: number;
  stepMin: number;
  workingRanges: readonly MinuteRange[];
  /** Citas activas, bloqueos y eventos externos que ocupan la agenda. */
  busy: readonly Interval[];
  now: Date;
  /** Antelación mínima para reservar, en minutos. */
  minLeadMin: number;
}

const MS_PER_MIN = 60_000;

/** Intervalos semiabiertos [start, end): contiguos no se solapan. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
}

/** Inicios (UTC) de las franjas libres para un barbero en una fecha. */
export function computeSlots(input: AvailabilityInput): Date[] {
  const earliest = input.now.getTime() + input.minLeadMin * MS_PER_MIN;
  const slots: Date[] = [];

  for (const range of input.workingRanges) {
    for (
      let startMin = range.startMin;
      startMin + input.durationMin <= range.endMin;
      startMin += input.stepMin
    ) {
      const start = localToUtc(input.date, startMin, input.timeZone);
      if (start.getTime() < earliest) continue;
      const candidate = { start, end: new Date(start.getTime() + input.durationMin * MS_PER_MIN) };
      if (!input.busy.some((b) => overlaps(candidate, b))) slots.push(start);
    }
  }

  return slots.sort((a, b) => a.getTime() - b.getTime());
}

/** ¿El intervalo cabe completo en alguna franja laboral del día? */
export function fitsWorkingHours(
  interval: Interval,
  date: string,
  ranges: readonly MinuteRange[],
  timeZone: string,
): boolean {
  return ranges.some((r) => {
    const start = localToUtc(date, r.startMin, timeZone).getTime();
    const end = localToUtc(date, r.endMin, timeZone).getTime();
    return interval.start.getTime() >= start && interval.end.getTime() <= end;
  });
}
