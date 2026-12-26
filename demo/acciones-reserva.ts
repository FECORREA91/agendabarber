import type { BookingFormState } from "@/app/reservar/actions";
import { clientDataSchema, slotSchema } from "@/lib/domain/schemas";
import { crearCita } from "./almacen";

/** Misma validación que la app. Solo se guarda el nombre: el celular y el correo se descartan. */
export async function reservarAction(_prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const raw = Object.fromEntries(formData);
  const texto = (k: string): string => (typeof raw[k] === "string" ? raw[k].slice(0, 200) : "");
  const values = { nombre: texto("nombre"), indicativo: texto("indicativo"), whatsapp: texto("whatsapp"), email: texto("email") };

  const slot = slotSchema.safeParse(raw);
  if (!slot.success) return { error: "Selecciona servicio, barbero y horario.", values };

  const cliente = clientDataSchema.safeParse(raw);
  if (!cliente.success) {
    const fieldErrors: NonNullable<BookingFormState["fieldErrors"]> = {};
    for (const issue of cliente.error.issues) {
      const campo = issue.path[0] as keyof typeof fieldErrors;
      fieldErrors[campo] ??= issue.message;
    }
    return { fieldErrors, values };
  }

  const cita = crearCita({
    servicioId: slot.data.servicioId,
    barberoId: slot.data.barberoId,
    inicio: new Date(slot.data.inicio),
    cliente: cliente.data.nombre,
  });
  if (!cita) return { error: "Ese horario acaba de ser tomado. Elige otro, por favor.", values };
  window.location.hash = `/cita/${cita.id}?nueva=1`;
  return {};
}
