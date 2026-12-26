import "server-only";
import { db } from "@/lib/db";
import { fitsWorkingHours, overlaps } from "@/lib/domain/availability";
import { ACTIVE_STATUSES, canClientModify, type Estado } from "@/lib/domain/policy";
import { ANY_BARBER, type ClientData } from "@/lib/domain/schemas";
import { addDaysLocal, toLocalDate, weekdayOf } from "@/lib/domain/time";
import type { OrigenCita, Prisma } from "@/lib/generated/prisma/client";
import { getCalendar } from "@/lib/integrations/calendar";
import { getAjustes, isClosedDay } from "@/lib/settings";
import { getSlots } from "./availability";
import { onCitaChanged } from "./effects";

/** Error de negocio con mensaje apto para mostrar al usuario. */
export class BookingError extends Error {}

const SLOT_TAKEN = "Ese horario acaba de ser tomado. Elige otro, por favor.";

type Tx = Prisma.TransactionClient;

interface SlotRequest {
  servicioId: string;
  barberoId: string;
  inicio: Date;
  byAdmin: boolean;
  excludeCitaId?: string;
}

function isOverlapViolation(error: unknown): boolean {
  const text = error instanceof Error ? `${error.message} ${JSON.stringify(error)}` : String(error);
  return text.includes("Cita_sin_solapamiento") || text.includes("23P01");
}

/**
 * Valida (dentro de la transacción y con el barbero bloqueado) que la franja
 * se puede reservar. Nunca se confía en la disponibilidad calculada en el cliente.
 */
async function assertSlotBookable(tx: Tx, req: SlotRequest): Promise<{ fin: Date; precio: number }> {
  const ajustes = await getAjustes();
  const tz = ajustes.zonaHoraria;

  const servicio = await tx.servicio.findFirst({ where: { id: req.servicioId, activo: true } });
  if (!servicio) throw new BookingError("El servicio no está disponible.");
  const barbero = await tx.barbero.findFirst({
    where: { id: req.barberoId, activo: true, servicios: { some: { servicioId: servicio.id } } },
    include: { horarios: true },
  });
  if (!barbero) throw new BookingError("El barbero no ofrece este servicio.");

  const fin = new Date(req.inicio.getTime() + servicio.duracionMin * 60_000);
  const fecha = toLocalDate(req.inicio, tz);
  const now = new Date();

  if (!req.byAdmin) {
    if (req.inicio.getTime() < now.getTime() + ajustes.antelacionMinReservaMin * 60_000) {
      throw new BookingError("Ese horario ya no está disponible.");
    }
    if (fecha > addDaysLocal(toLocalDate(now, tz), ajustes.diasMaxReserva)) {
      throw new BookingError(`Solo se puede reservar con ${ajustes.diasMaxReserva} días de anticipación.`);
    }
  }
  if (await isClosedDay(fecha, ajustes)) throw new BookingError("La barbería no abre ese día.");

  const ranges = barbero.horarios
    .filter((h) => h.diaSemana === weekdayOf(fecha))
    .map((h) => ({ startMin: h.inicioMin, endMin: h.finMin }));
  if (!fitsWorkingHours({ start: req.inicio, end: fin }, fecha, ranges, tz)) {
    throw new BookingError("El horario está fuera de la jornada del barbero.");
  }

  const conflicts = await tx.cita.count({
    where: {
      barberoId: barbero.id,
      estado: { in: [...ACTIVE_STATUSES] },
      inicio: { lt: fin },
      fin: { gt: req.inicio },
      ...(req.excludeCitaId ? { id: { not: req.excludeCitaId } } : {}),
    },
  });
  const blocked = await tx.bloqueo.count({
    where: {
      OR: [{ barberoId: barbero.id }, { barberoId: null }],
      inicio: { lt: fin },
      fin: { gt: req.inicio },
    },
  });
  if (conflicts > 0 || blocked > 0) throw new BookingError(SLOT_TAKEN);

  return { fin, precio: servicio.precio };
}

/** Bloqueo transaccional por barbero: serializa reservas concurrentes del mismo barbero. */
async function lockBarber(tx: Tx, barberoId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${barberoId}))`;
}

/** Comprueba eventos externos del calendario (fuera de la transacción: es una llamada de red). */
async function assertCalendarFree(barberoId: string, inicio: Date, servicioId: string): Promise<void> {
  const [barbero, servicio] = await Promise.all([
    db.barbero.findUnique({ where: { id: barberoId }, select: { id: true, googleCalendarId: true } }),
    db.servicio.findUnique({ where: { id: servicioId }, select: { duracionMin: true } }),
  ]);
  if (!barbero || !servicio) return;
  const fin = new Date(inicio.getTime() + servicio.duracionMin * 60_000);
  const busy = await getCalendar().busy(barbero.googleCalendarId, inicio, fin);
  if (busy.some((b) => overlaps(b, { start: inicio, end: fin }))) throw new BookingError(SLOT_TAKEN);
}

/** Si piden "cualquiera", devuelve los barberos libres en esa franja; si no, el indicado. */
async function resolveBarbers(servicioId: string, barberoId: string, inicio: Date, byAdmin: boolean): Promise<string[]> {
  if (barberoId !== ANY_BARBER) return [barberoId];
  const ajustes = await getAjustes();
  const slots = await getSlots(servicioId, ANY_BARBER, toLocalDate(inicio, ajustes.zonaHoraria), {
    ignoreLeadTime: byAdmin,
  });
  const match = slots.find((s) => s.inicio === inicio.toISOString());
  if (!match) throw new BookingError(SLOT_TAKEN);
  return match.barberoIds;
}

export interface CreateCitaInput {
  servicioId: string;
  barberoId: string;
  inicio: Date;
  cliente: ClientData;
  origen: OrigenCita;
  notas?: string;
}

export async function createCita(input: CreateCitaInput): Promise<{ id: string }> {
  const byAdmin = input.origen === "ADMIN";
  const candidates = await resolveBarbers(input.servicioId, input.barberoId, input.inicio, byAdmin);

  for (const barberoId of candidates) {
    try {
      await assertCalendarFree(barberoId, input.inicio, input.servicioId);
      const cita = await db.$transaction(async (tx) => {
        await lockBarber(tx, barberoId);
        const { fin, precio } = await assertSlotBookable(tx, {
          servicioId: input.servicioId,
          barberoId,
          inicio: input.inicio,
          byAdmin,
        });
        const cliente = await tx.cliente.upsert({
          where: { whatsapp: input.cliente.whatsapp },
          update: { nombre: input.cliente.nombre, email: input.cliente.email, aceptoPoliticaEn: new Date() },
          create: { ...input.cliente, aceptoPoliticaEn: new Date() },
        });
        return tx.cita.create({
          data: {
            clienteId: cliente.id,
            barberoId,
            servicioId: input.servicioId,
            inicio: input.inicio,
            fin,
            precio,
            estado: "PENDIENTE",
            origen: input.origen,
            notas: input.notas,
          },
          select: { id: true },
        });
      });
      await onCitaChanged(cita.id, "CONFIRMACION");
      return cita;
    } catch (error) {
      const retryable = error instanceof BookingError || isOverlapViolation(error);
      // Con "cualquiera" se intenta el siguiente barbero libre.
      if (retryable && candidates.length > 1 && barberoId !== candidates.at(-1)) continue;
      if (isOverlapViolation(error)) throw new BookingError(SLOT_TAKEN);
      throw error;
    }
  }
  throw new BookingError(SLOT_TAKEN);
}

export interface RescheduleInput {
  inicio: Date;
  barberoId?: string;
  servicioId?: string;
}

async function loadCita(citaId: string) {
  const cita = await db.cita.findUnique({ where: { id: citaId } });
  if (!cita) throw new BookingError("La cita no existe.");
  return cita;
}

export async function rescheduleCita(citaId: string, input: RescheduleInput, byAdmin: boolean): Promise<void> {
  const cita = await loadCita(citaId);
  const ajustes = await getAjustes();
  if (!byAdmin) {
    const policy = canClientModify(cita, new Date(), ajustes.antelacionCancelarMin);
    if (!policy.ok) throw new BookingError(policy.reason);
  }
  const servicioId = input.servicioId ?? cita.servicioId;
  const [barberoId] = await resolveBarbers(servicioId, input.barberoId ?? cita.barberoId, input.inicio, byAdmin);
  if (!barberoId) throw new BookingError(SLOT_TAKEN);

  try {
    await assertCalendarFree(barberoId, input.inicio, servicioId);
    await db.$transaction(async (tx) => {
      await lockBarber(tx, barberoId);
      const { fin, precio } = await assertSlotBookable(tx, {
        servicioId,
        barberoId,
        inicio: input.inicio,
        byAdmin,
        excludeCitaId: citaId,
      });
      const updated = await tx.cita.updateMany({
        where: { id: citaId, estado: { in: [...ACTIVE_STATUSES] } },
        data: {
          barberoId,
          servicioId,
          inicio: input.inicio,
          fin,
          precio,
          estado: "PENDIENTE",
          tokenVersion: { increment: 1 },
        },
      });
      if (updated.count === 0) throw new BookingError("La cita ya no está activa.");
    });
  } catch (error) {
    if (isOverlapViolation(error)) throw new BookingError(SLOT_TAKEN);
    throw error;
  }
  await onCitaChanged(citaId, "REAGENDADA");
}

export async function cancelCita(citaId: string, byAdmin: boolean): Promise<void> {
  const cita = await loadCita(citaId);
  if (!byAdmin) {
    const ajustes = await getAjustes();
    const policy = canClientModify(cita, new Date(), ajustes.antelacionCancelarMin);
    if (!policy.ok) throw new BookingError(policy.reason);
  }
  const updated = await db.cita.updateMany({
    where: { id: citaId, estado: { in: [...ACTIVE_STATUSES] } },
    data: { estado: "CANCELADA", canceladaEn: new Date(), tokenVersion: { increment: 1 } },
  });
  if (updated.count === 0) throw new BookingError("La cita ya no está activa.");
  await onCitaChanged(citaId, "CANCELADA");
}

/** Cambios de estado del panel que no mueven la agenda (asistió, no asistió, confirmar). */
export async function setEstado(citaId: string, estado: Exclude<Estado, "CANCELADA">): Promise<void> {
  await loadCita(citaId);
  await db.cita.update({ where: { id: citaId }, data: { estado } });
}

/** El cliente confirma asistencia desde el recordatorio. */
export async function confirmAttendance(citaId: string): Promise<void> {
  const updated = await db.cita.updateMany({
    where: { id: citaId, estado: { in: [...ACTIVE_STATUSES] } },
    data: { estado: "CONFIRMADA" },
  });
  if (updated.count === 0) throw new BookingError("La cita ya no está activa.");
}
