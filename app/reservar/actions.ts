"use server";

import { redirect } from "next/navigation";
import { BookingError, createCita } from "@/lib/booking/booking";
import { db } from "@/lib/db";
import { clientDataSchema, slotSchema } from "@/lib/domain/schemas";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { signCitaToken } from "@/lib/tokens";

export interface BookingFormState {
  error?: string;
  fieldErrors?: Partial<Record<"nombre" | "whatsapp" | "email" | "aceptaPolitica" | "indicativo", string>>;
  /** Valores enviados, para no perderlos cuando React reinicia el formulario. */
  values?: Partial<Record<"nombre" | "indicativo" | "whatsapp" | "email", string>>;
}

function submittedValues(raw: Record<string, FormDataEntryValue>): BookingFormState["values"] {
  const pick = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).slice(0, 200) : "");
  return { nombre: pick("nombre"), indicativo: pick("indicativo"), whatsapp: pick("whatsapp"), email: pick("email") };
}

export async function reservarAction(_prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  if (!(await rateLimit("reservar", 10, 10 * 60_000))) {
    return { error: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." };
  }

  const raw = Object.fromEntries(formData);
  const values = submittedValues(raw);
  const slot = slotSchema.safeParse(raw);
  if (!slot.success) return { error: "Selecciona servicio, barbero y horario.", values };

  const cliente = clientDataSchema.safeParse(raw);
  if (!cliente.success) {
    const fieldErrors: BookingFormState["fieldErrors"] = {};
    for (const issue of cliente.error.issues) {
      const field = issue.path[0] as keyof NonNullable<BookingFormState["fieldErrors"]>;
      fieldErrors[field] ??= issue.message;
    }
    return { fieldErrors, values };
  }

  let token: string;
  try {
    const { id } = await createCita({
      servicioId: slot.data.servicioId,
      barberoId: slot.data.barberoId,
      inicio: new Date(slot.data.inicio),
      cliente: cliente.data,
      origen: "CLIENTE",
    });
    const cita = await db.cita.findUniqueOrThrow({ where: { id }, select: { tokenVersion: true, fin: true } });
    token = await signCitaToken(id, cita.tokenVersion, cita.fin);
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message, values };
    log.error("Error al reservar", error);
    return { error: "No pudimos agendar tu cita. Intenta de nuevo.", values };
  }
  redirect(`/cita/${token}?nueva=1`);
}
