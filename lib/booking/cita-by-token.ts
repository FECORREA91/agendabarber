import "server-only";
import { db } from "@/lib/db";
import { verifyCitaToken } from "@/lib/tokens";

/** Carga la cita de un enlace. Null si el token es inválido, venció o fue reemplazado. */
export async function citaFromToken(token: string) {
  const payload = await verifyCitaToken(token);
  if (!payload) return null;
  const cita = await db.cita.findUnique({
    where: { id: payload.citaId },
    include: { servicio: true, barbero: true, cliente: { select: { nombre: true } } },
  });
  if (!cita || cita.tokenVersion !== payload.version) return null;
  return cita;
}
