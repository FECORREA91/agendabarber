import "server-only";
import type { DayOption } from "@/components/SlotPicker";
import { addDaysLocal, localToUtc, toLocalDate } from "@/lib/domain/time";
import type { Ajustes } from "@/lib/generated/prisma/client";
import { isClosedDay } from "@/lib/settings";

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Días que se ofrecen para reservar (hoy … hoy + diasMaxReserva). */
export async function bookableDays(ajustes: Ajustes, now: Date = new Date()): Promise<DayOption[]> {
  const tz = ajustes.zonaHoraria;
  const today = toLocalDate(now, tz);
  const fmt = new Intl.DateTimeFormat("es-CO", { timeZone: tz, weekday: "short", day: "numeric", month: "short" });

  return Promise.all(
    Array.from({ length: ajustes.diasMaxReserva + 1 }, async (_, i) => {
      const fecha = addDaysLocal(today, i);
      return {
        fecha,
        etiqueta: capitalize(fmt.format(localToUtc(fecha, 12 * 60, tz)).replace(/\./g, "")),
        cerrado: await isClosedDay(fecha, ajustes),
      };
    }),
  );
}
