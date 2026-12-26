import "server-only";
import { env } from "@/lib/env";
import type { RenderedMessage } from "./templates";

export interface Recipient {
  nombre: string;
  email: string;
  whatsapp: string;
}

export interface SendResult {
  /** Texto guardado en el outbox para inspección (solo en modo simulado). */
  preview: string | null;
}

export interface Sender {
  send(to: Recipient, message: RenderedMessage): Promise<SendResult>;
}

/**
 * Simulado: no envía nada; el mensaje queda visible en el panel (Mensajes).
 * Si el correo o número contiene "falla" se simula un error para probar reintentos.
 */
function mockSender(canal: "EMAIL" | "WHATSAPP"): Sender {
  return {
    async send(to, message) {
      const destino = canal === "EMAIL" ? to.email : to.whatsapp;
      if (destino.includes("falla") || destino.endsWith("0000000")) {
        throw new Error(`Fallo simulado del proveedor de ${canal}`);
      }
      return { preview: canal === "EMAIL" ? `${message.asunto}\n\n${message.texto}` : message.texto };
    },
  };
}

export function getEmailSender(): Sender {
  if (env.EMAIL_PROVIDER === "smtp") {
    throw new Error("TODO(fase 3): envío de correo por SMTP aún no implementado.");
  }
  return mockSender("EMAIL");
}

export function getWhatsappSender(): Sender {
  if (env.WHATSAPP_PROVIDER === "cloud-api") {
    throw new Error("TODO(fase 4): envío por WhatsApp aún no implementado.");
  }
  return mockSender("WHATSAPP");
}
