import { z } from "zod";
import { ISO_DATE_RE } from "./time";

const E164_RE = /^\+[1-9]\d{7,14}$/;

export function normalizeWhatsapp(indicativo: string, numero: string): string {
  const digits = numero.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  const code = indicativo.replace(/\D/g, "");
  return `+${code}${digits}`;
}

export const clientDataSchema = z
  .object({
    nombre: z.string().trim().min(3, "Escribe tu nombre completo.").max(120),
    indicativo: z.string().trim().regex(/^\+?\d{1,4}$/, "Indicativo inválido."),
    whatsapp: z.string().trim().min(1, "Escribe tu número de WhatsApp."),
    email: z.email("Correo electrónico inválido.").trim().toLowerCase().max(160),
    aceptaPolitica: z.literal("on", { error: "Debes aceptar la política de tratamiento de datos." }),
  })
  .transform((v) => ({
    nombre: v.nombre,
    email: v.email,
    whatsapp: normalizeWhatsapp(v.indicativo, v.whatsapp),
  }))
  .refine((v) => E164_RE.test(v.whatsapp), {
    message: "Número de WhatsApp inválido. Incluye el indicativo del país.",
    path: ["whatsapp"],
  });

export type ClientData = z.infer<typeof clientDataSchema>;

const id = z.string().min(1).max(40);

export const slotSchema = z.object({
  servicioId: id,
  /** "cualquiera" = el sistema asigna un barbero libre. */
  barberoId: id,
  inicio: z.iso.datetime({ offset: true }),
});

export const availabilityQuerySchema = z.object({
  servicioId: id,
  barberoId: id,
  fecha: z.string().regex(ISO_DATE_RE),
});

export const ANY_BARBER = "cualquiera";
