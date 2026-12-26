import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/domain/time";
import { getCalendar } from "@/lib/integrations/calendar";
import { log } from "@/lib/log";
import { enqueueForEvent, processDueNotifications } from "@/lib/notifications/outbox";

type Evento = "CONFIRMACION" | "REAGENDADA" | "CANCELADA";

/** Sincroniza el evento del calendario externo. Los fallos no deshacen la cita. */
async function syncCalendar(citaId: string, evento: Evento): Promise<void> {
  const cita = await db.cita.findUniqueOrThrow({
    where: { id: citaId },
    include: { servicio: true, barbero: true, cliente: { select: { nombre: true } } },
  });
  const calendar = getCalendar();

  if (evento === "CANCELADA") {
    if (cita.googleEventId) {
      await calendar.deleteEvent(cita.googleEventId, cita.barbero.googleCalendarId);
      await db.cita.update({ where: { id: citaId }, data: { googleEventId: null } });
    }
    return;
  }

  const eventId = await calendar.upsertEvent(cita.googleEventId, {
    citaId,
    barberoCalendarId: cita.barbero.googleCalendarId,
    titulo: `${cita.servicio.nombre} · ${cita.cliente.nombre}`,
    descripcion: `Barbero: ${cita.barbero.nombre}\nPrecio: ${formatPrice(cita.precio)}\nReservada desde AgendaBarber.`,
    inicio: cita.inicio,
    fin: cita.fin,
  });
  if (eventId !== cita.googleEventId) {
    await db.cita.update({ where: { id: citaId }, data: { googleEventId: eventId } });
  }
}

/**
 * Efectos tras confirmar un cambio en la base: notificaciones al outbox (en la
 * misma petición, para no perderlas) y, después de responder, calendario + envío.
 */
export async function onCitaChanged(citaId: string, evento: Evento): Promise<void> {
  await enqueueForEvent(citaId, evento);
  after(async () => {
    try {
      await syncCalendar(citaId, evento);
    } catch (error) {
      log.error("No se pudo sincronizar el calendario", error, { citaId, evento });
    }
    try {
      await processDueNotifications();
    } catch (error) {
      log.error("No se pudo procesar el outbox", error, { citaId });
    }
  });
}
