"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { BookingError, cancelCita, confirmAttendance, rescheduleCita } from "@/lib/booking/booking";
import { citaFromToken } from "@/lib/booking/cita-by-token";
import { db } from "@/lib/db";
import { ANY_BARBER } from "@/lib/domain/schemas";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { signCitaToken } from "@/lib/tokens";

export interface CitaActionState {
  error?: string;
}

const LINK_INVALID = "Este enlace ya no es válido. Revisa el mensaje más reciente de la barbería.";

async function guard(token: string) {
  if (!(await rateLimit("cita", 20, 10 * 60_000))) {
    throw new BookingError("Demasiados intentos. Espera unos minutos.");
  }
  const cita = await citaFromToken(token);
  if (!cita) throw new BookingError(LINK_INVALID);
  return cita;
}

function toState(error: unknown, context: string): CitaActionState {
  if (error instanceof BookingError) return { error: error.message };
  log.error(context, error);
  return { error: "Ocurrió un error. Intenta de nuevo." };
}

export async function confirmarAction(token: string): Promise<CitaActionState> {
  try {
    const cita = await guard(token);
    await confirmAttendance(cita.id);
  } catch (error) {
    return toState(error, "Error al confirmar cita");
  }
  redirect(`/cita/${token}?confirmada=1`);
}

export async function cancelarAction(token: string): Promise<CitaActionState> {
  let nuevoToken: string;
  try {
    const cita = await guard(token);
    await cancelCita(cita.id, false);
    const updated = await db.cita.findUniqueOrThrow({ where: { id: cita.id }, select: { tokenVersion: true, fin: true } });
    nuevoToken = await signCitaToken(cita.id, updated.tokenVersion, updated.fin);
  } catch (error) {
    return toState(error, "Error al cancelar cita");
  }
  redirect(`/cita/${nuevoToken}?cancelada=1`);
}

const rescheduleSchema = z.object({
  inicio: z.iso.datetime({ offset: true }),
  barberoId: z.string().min(1).max(40),
});

export async function reagendarAction(token: string, _prev: CitaActionState, formData: FormData): Promise<CitaActionState> {
  const parsed = rescheduleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Selecciona un nuevo horario." };

  let nuevoToken: string;
  try {
    const cita = await guard(token);
    const barberoId = parsed.data.barberoId === ANY_BARBER ? ANY_BARBER : cita.barberoId;
    await rescheduleCita(cita.id, { inicio: new Date(parsed.data.inicio), barberoId }, false);
    const updated = await db.cita.findUniqueOrThrow({ where: { id: cita.id }, select: { tokenVersion: true, fin: true } });
    nuevoToken = await signCitaToken(cita.id, updated.tokenVersion, updated.fin);
  } catch (error) {
    return toState(error, "Error al reagendar cita");
  }
  redirect(`/cita/${nuevoToken}?reagendada=1`);
}
