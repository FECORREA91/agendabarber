import "server-only";
import { db } from "@/lib/db";
import type { CanalNotificacion, Prisma, TipoNotificacion } from "@/lib/generated/prisma/client";
import { log } from "@/lib/log";
import { getAjustes } from "@/lib/settings";
import { citaUrl } from "@/lib/tokens";
import { nextRetryAt, shouldGiveUp } from "./retry";
import { getEmailSender, getWhatsappSender, type Sender } from "./senders";
import { renderMessage } from "./templates";

const CANALES: readonly CanalNotificacion[] = ["WHATSAPP", "EMAIL"];
const BATCH_SIZE = 25;

/** Encola el mensaje inmediato del evento y (re)programa los recordatorios. */
export async function enqueueForEvent(citaId: string, tipo: Exclude<TipoNotificacion, "RECORDATORIO">): Promise<void> {
  const cita = await db.cita.findUniqueOrThrow({ where: { id: citaId } });
  const now = new Date();
  const version = cita.tokenVersion;

  const rows: Prisma.NotificacionCreateManyInput[] = CANALES.map((canal) => ({
    citaId,
    tipo,
    canal,
    clave: `${tipo}:v${version}`,
    enviarEn: now,
    proximoIntento: now,
  }));

  if (tipo !== "CANCELADA") {
    const { recordatoriosMin } = await getAjustes();
    for (const offset of recordatoriosMin) {
      const enviarEn = new Date(cita.inicio.getTime() - offset * 60_000);
      if (enviarEn <= now) continue;
      for (const canal of CANALES) {
        rows.push({ citaId, tipo: "RECORDATORIO", canal, clave: `RECORDATORIO:${offset}:v${version}`, enviarEn, proximoIntento: enviarEn });
      }
    }
  }

  await db.$transaction([
    // Los recordatorios de versiones anteriores de la cita ya no aplican.
    db.notificacion.deleteMany({
      where: { citaId, tipo: "RECORDATORIO", estado: "PENDIENTE", NOT: { clave: { endsWith: `:v${version}` } } },
    }),
    db.notificacion.createMany({ data: rows, skipDuplicates: true }),
  ]);
}

function senderFor(canal: CanalNotificacion): Sender {
  return canal === "EMAIL" ? getEmailSender() : getWhatsappSender();
}

async function deliver(notificacionId: string): Promise<void> {
  const n = await db.notificacion.findUniqueOrThrow({
    where: { id: notificacionId },
    include: { cita: { include: { cliente: true, servicio: true, barbero: true } } },
  });
  const { cita } = n;

  // Un recordatorio de una versión vieja o de una cita inactiva ya no se envía.
  const stale = n.tipo === "RECORDATORIO" &&
    (!n.clave.endsWith(`:v${cita.tokenVersion}`) || !["PENDIENTE", "CONFIRMADA"].includes(cita.estado));
  if (stale) {
    await db.notificacion.delete({ where: { id: n.id } });
    return;
  }

  const ajustes = await getAjustes();
  const message = renderMessage({
    tipo: n.tipo,
    clienteNombre: cita.cliente.nombre,
    servicio: cita.servicio.nombre,
    precio: cita.precio,
    barbero: cita.barbero.nombre,
    inicio: cita.inicio,
    zonaHoraria: ajustes.zonaHoraria,
    negocio: ajustes.nombreNegocio,
    direccion: ajustes.direccion,
    telefono: ajustes.telefono,
    enlace: await citaUrl(cita.id, cita.tokenVersion, cita.fin),
  });

  const intentos = n.intentos + 1;
  try {
    const result = await senderFor(n.canal).send(cita.cliente, message);
    await db.notificacion.update({
      where: { id: n.id },
      data: { estado: "ENVIADA", intentos, enviadaEn: new Date(), contenido: result.preview, ultimoError: null },
    });
  } catch (error) {
    const giveUp = shouldGiveUp(intentos);
    log.warn("Fallo al enviar notificación", { notificacionId: n.id, canal: n.canal, intentos, giveUp });
    await db.notificacion.update({
      where: { id: n.id },
      data: {
        intentos,
        estado: giveUp ? "FALLIDA" : "PENDIENTE",
        proximoIntento: nextRetryAt(intentos, new Date()),
        ultimoError: error instanceof Error ? error.message.slice(0, 500) : "Error desconocido",
      },
    });
  }
}

/** Envía las notificaciones vencidas. Seguro de ejecutar en paralelo: cada fila se reclama de forma atómica. */
export async function processDueNotifications(): Promise<{ procesadas: number }> {
  const now = new Date();
  const due = await db.notificacion.findMany({
    where: { estado: "PENDIENTE", proximoIntento: { lte: now } },
    orderBy: { proximoIntento: "asc" },
    take: BATCH_SIZE,
    select: { id: true, proximoIntento: true },
  });

  let procesadas = 0;
  for (const item of due) {
    // Reclamo optimista: aplaza el próximo intento para que otro proceso no la tome a la vez.
    const claimed = await db.notificacion.updateMany({
      where: { id: item.id, estado: "PENDIENTE", proximoIntento: item.proximoIntento },
      data: { proximoIntento: new Date(now.getTime() + 5 * 60_000) },
    });
    if (claimed.count === 0) continue;
    try {
      await deliver(item.id);
      procesadas += 1;
    } catch (error) {
      log.error("Error procesando notificación", error, { notificacionId: item.id });
    }
  }
  return { procesadas };
}
