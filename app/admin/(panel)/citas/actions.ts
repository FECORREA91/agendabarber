"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { back, errorMessage } from "@/lib/admin/flash";
import { requireAdmin } from "@/lib/auth";
import { cancelCita, createCita, rescheduleCita, setEstado } from "@/lib/booking/booking";
import { clientDataSchema, slotSchema } from "@/lib/domain/schemas";

export interface AdminFormState {
  error?: string;
}

const notasSchema = z.string().trim().max(500).optional();

export async function adminCrearCitaAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const raw = Object.fromEntries(formData);
  // En el panel la barbería registra el consentimiento informado por el cliente.
  const slot = slotSchema.safeParse(raw);
  const cliente = clientDataSchema.safeParse(raw);
  if (!slot.success) return { error: "Selecciona servicio, barbero y horario." };
  if (!cliente.success) return { error: cliente.error.issues[0]?.message ?? "Datos del cliente inválidos." };

  let id: string;
  try {
    ({ id } = await createCita({
      servicioId: slot.data.servicioId,
      barberoId: slot.data.barberoId,
      inicio: new Date(slot.data.inicio),
      cliente: cliente.data,
      origen: "ADMIN",
      notas: notasSchema.parse(raw.notas) || undefined,
    }));
  } catch (error) {
    return { error: errorMessage(error, "Error creando cita desde el panel") };
  }
  revalidatePath("/admin");
  redirect(`/admin/citas/${id}?ok=${encodeURIComponent("Cita creada.")}`);
}

const rescheduleSchema = z.object({
  citaId: z.string().min(1).max(40),
  servicioId: z.string().min(1).max(40),
  barberoId: z.string().min(1).max(40),
  inicio: z.iso.datetime({ offset: true }),
});

export async function adminReagendarAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = rescheduleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Selecciona un nuevo horario." };
  const { citaId, ...rest } = parsed.data;
  try {
    await rescheduleCita(citaId, { ...rest, inicio: new Date(rest.inicio) }, true);
  } catch (error) {
    return { error: errorMessage(error, "Error reagendando cita desde el panel") };
  }
  revalidatePath("/admin");
  redirect(`/admin/citas/${citaId}?ok=${encodeURIComponent("Cita reagendada y cliente notificado.")}`);
}

const estadoSchema = z.object({
  citaId: z.string().min(1).max(40),
  estado: z.enum(["PENDIENTE", "CONFIRMADA", "COMPLETADA", "NO_ASISTIO", "CANCELADA"]),
});

export async function adminEstadoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = estadoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("/admin", "error", "Estado inválido.");
  const { citaId, estado } = parsed.data;
  const path = `/admin/citas/${citaId}`;
  let message: string;
  try {
    if (estado === "CANCELADA") {
      await cancelCita(citaId, true);
      message = "Cita cancelada y cliente notificado.";
    } else {
      await setEstado(citaId, estado);
      message = "Estado actualizado.";
    }
  } catch (error) {
    back(path, "error", errorMessage(error, "Error cambiando estado"));
  }
  revalidatePath("/admin");
  back(path, "ok", message);
}
