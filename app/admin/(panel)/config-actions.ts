"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { back, errorMessage } from "@/lib/admin/flash";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseRanges } from "@/lib/domain/schedule";
import { hhmmToMinutes, ISO_DATE_RE, localToUtc } from "@/lib/domain/time";
import { processDueNotifications } from "@/lib/notifications/outbox";
import { getAjustes } from "@/lib/settings";

const id = z.string().min(1).max(40);
const checkbox = z.literal("on").optional().transform((v) => v === "on");
const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida.");
const fecha = z.string().regex(ISO_DATE_RE, "Fecha inválida.");

function form(formData: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(formData);
}

// ── Servicios ───────────────────────────────────────────────────────────────

const servicioSchema = z.object({
  id: id.optional(),
  nombre: z.string().trim().min(2, "Nombre muy corto.").max(80),
  descripcion: z.string().trim().max(200).optional(),
  duracionMin: z.coerce.number().int().min(5, "Duración mínima 5 min.").max(480),
  precio: z.coerce.number().int().min(0, "Precio inválido.").max(10_000_000),
  orden: z.coerce.number().int().min(0).max(999).default(0),
  activo: checkbox,
});

export async function guardarServicioAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const path = "/admin/servicios";
  try {
    const { id: servicioId, descripcion, ...data } = servicioSchema.parse(form(formData));
    const values = { ...data, descripcion: descripcion || null };
    if (servicioId) await db.servicio.update({ where: { id: servicioId }, data: values });
    else await db.servicio.create({ data: { ...values, activo: true } });
  } catch (error) {
    back(path, "error", errorMessage(error, "Error guardando servicio"));
  }
  revalidatePath(path);
  back(path, "ok", "Servicio guardado.");
}

// ── Barberos ────────────────────────────────────────────────────────────────

const barberoSchema = z.object({
  id: id.optional(),
  nombre: z.string().trim().min(2, "Nombre muy corto.").max(80),
  googleCalendarId: z.string().trim().max(200).optional(),
  activo: checkbox,
});

export async function guardarBarberoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const raw = form(formData);
  let barberoId = typeof raw.id === "string" ? raw.id : "";
  const path = () => (barberoId ? `/admin/barberos/${barberoId}` : "/admin/barberos");

  try {
    const parsed = barberoSchema.parse(raw);
    const servicioIds = formData.getAll("servicios").map(String).filter((s) => id.safeParse(s).success);

    const horarios: { diaSemana: number; inicioMin: number; finMin: number }[] = [];
    for (let dia = 0; dia < 7; dia++) {
      const result = parseRanges(String(raw[`dia-${dia}`] ?? ""));
      if (!result.ok) back(path(), "error", result.error);
      horarios.push(...result.ranges.map((r) => ({ diaSemana: dia, inicioMin: r.startMin, finMin: r.endMin })));
    }

    const data = {
      nombre: parsed.nombre,
      googleCalendarId: parsed.googleCalendarId || null,
      activo: parsed.id ? parsed.activo : true,
    };
    await db.$transaction(async (tx) => {
      const barbero = parsed.id
        ? await tx.barbero.update({ where: { id: parsed.id }, data })
        : await tx.barbero.create({ data });
      barberoId = barbero.id;
      await tx.barberoServicio.deleteMany({ where: { barberoId } });
      await tx.barberoServicio.createMany({ data: servicioIds.map((servicioId) => ({ barberoId, servicioId })) });
      await tx.horarioLaboral.deleteMany({ where: { barberoId } });
      await tx.horarioLaboral.createMany({ data: horarios.map((h) => ({ ...h, barberoId })) });
    });
  } catch (error) {
    back(path(), "error", errorMessage(error, "Error guardando barbero"));
  }
  revalidatePath("/admin/barberos");
  back(path(), "ok", "Barbero guardado. Las citas ya agendadas no cambian.");
}

// ── Bloqueos ────────────────────────────────────────────────────────────────

const bloqueoSchema = z.object({
  barberoId: z.string().max(40).optional(),
  fechaInicio: fecha,
  horaInicio: hhmm,
  fechaFin: fecha,
  horaFin: hhmm,
  motivo: z.string().trim().min(2, "Escribe un motivo.").max(120),
});

export async function crearBloqueoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const path = "/admin/bloqueos";
  let aviso = "";
  try {
    const b = bloqueoSchema.parse(form(formData));
    const { zonaHoraria: tz } = await getAjustes();
    const inicio = localToUtc(b.fechaInicio, hhmmToMinutes(b.horaInicio), tz);
    const fin = localToUtc(b.fechaFin, hhmmToMinutes(b.horaFin), tz);
    if (fin <= inicio) back(path, "error", "El fin debe ser posterior al inicio.");
    const barberoId = b.barberoId || null;
    await db.bloqueo.create({ data: { barberoId, inicio, fin, motivo: b.motivo } });

    const afectadas = await db.cita.count({
      where: {
        estado: { in: ["PENDIENTE", "CONFIRMADA"] },
        inicio: { lt: fin },
        fin: { gt: inicio },
        ...(barberoId ? { barberoId } : {}),
      },
    });
    if (afectadas > 0) aviso = ` Atención: ${afectadas} cita(s) existentes caen en este bloqueo; reagéndalas o cancélalas desde la agenda.`;
  } catch (error) {
    back(path, "error", errorMessage(error, "Error creando bloqueo"));
  }
  revalidatePath(path);
  back(path, "ok", `Bloqueo creado.${aviso}`);
}

export async function eliminarBloqueoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const bloqueoId = id.parse(formData.get("id"));
  await db.bloqueo.delete({ where: { id: bloqueoId } });
  revalidatePath("/admin/bloqueos");
  back("/admin/bloqueos", "ok", "Bloqueo eliminado.");
}

// ── Festivos ────────────────────────────────────────────────────────────────

const festivoSchema = z.object({ fecha, nombre: z.string().trim().min(2).max(80) });

export async function crearFestivoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const path = "/admin/festivos";
  try {
    const f = festivoSchema.parse(form(formData));
    await db.festivo.upsert({
      where: { fecha: new Date(`${f.fecha}T00:00:00Z`) },
      update: { nombre: f.nombre },
      create: { fecha: new Date(`${f.fecha}T00:00:00Z`), nombre: f.nombre },
    });
  } catch (error) {
    back(path, "error", errorMessage(error, "Error creando festivo"));
  }
  revalidatePath(path);
  back(path, "ok", "Día de cierre agregado.");
}

export async function eliminarFestivoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await db.festivo.delete({ where: { id: id.parse(formData.get("id")) } });
  revalidatePath("/admin/festivos");
  back("/admin/festivos", "ok", "Día de cierre eliminado.");
}

// ── Ajustes ─────────────────────────────────────────────────────────────────

const ajustesSchema = z.object({
  nombreNegocio: z.string().trim().min(2).max(80),
  direccion: z.string().trim().min(5).max(160),
  telefono: z.string().trim().min(7).max(30),
  intervaloMin: z.coerce.number().int().refine((v) => [10, 15, 20, 30, 60].includes(v), "Intervalo inválido."),
  antelacionMinReservaMin: z.coerce.number().int().min(0).max(10_080),
  antelacionCancelarMin: z.coerce.number().int().min(0).max(10_080),
  diasMaxReserva: z.coerce.number().int().min(1).max(180),
  recordatorios: z.string().trim().max(100),
  usarFestivosColombia: checkbox,
  politicaDatosUrl: z.string().trim().min(1).max(300).refine((v) => v.startsWith("/") || v.startsWith("https://"), "Usa una ruta (/...) o un enlace https://"),
});

/** "24, 2" (horas) → [1440, 120] (minutos), sin duplicados, de mayor a menor. */
function parseRecordatorios(text: string): number[] {
  const horas = text.split(",").map((s) => s.trim()).filter(Boolean).map(Number);
  if (horas.some((h) => !Number.isFinite(h) || h <= 0 || h > 168)) {
    throw new z.ZodError([{ code: "custom", path: ["recordatorios"], message: "Recordatorios: horas entre 0 y 168 separadas por coma.", input: text }]);
  }
  return [...new Set(horas.map((h) => Math.round(h * 60)))].sort((a, b) => b - a);
}

export async function guardarAjustesAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const path = "/admin/ajustes";
  try {
    const { recordatorios, ...data } = ajustesSchema.parse(form(formData));
    await db.ajustes.update({ where: { id: 1 }, data: { ...data, recordatoriosMin: parseRecordatorios(recordatorios) } });
  } catch (error) {
    back(path, "error", errorMessage(error, "Error guardando ajustes"));
  }
  revalidatePath(path);
  back(path, "ok", "Ajustes guardados. Los recordatorios nuevos aplican a citas que se agenden o reagenden desde ahora.");
}

// ── Mensajes (outbox) ───────────────────────────────────────────────────────

export async function procesarMensajesAction(): Promise<void> {
  await requireAdmin();
  const { procesadas } = await processDueNotifications();
  revalidatePath("/admin/mensajes");
  back("/admin/mensajes", "ok", `Procesados ${procesadas} mensaje(s) pendientes.`);
}

export async function reintentarMensajeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await db.notificacion.updateMany({
    where: { id: id.parse(formData.get("id")), estado: "FALLIDA" },
    data: { estado: "PENDIENTE", intentos: 0, proximoIntento: new Date() },
  });
  await processDueNotifications();
  revalidatePath("/admin/mensajes");
  back("/admin/mensajes", "ok", "Reintento ejecutado.");
}
