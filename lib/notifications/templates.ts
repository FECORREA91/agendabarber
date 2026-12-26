import { formatDateLong, formatPrice, formatTime } from "@/lib/domain/time";

/**
 * Textos de los mensajes. TODO: revisar el tono con la barbería.
 * Para WhatsApp (fase 4) estos textos se convertirán en plantillas aprobadas por Meta.
 */
export type TipoMensaje = "CONFIRMACION" | "RECORDATORIO" | "REAGENDADA" | "CANCELADA";

export interface MessageData {
  tipo: TipoMensaje;
  clienteNombre: string;
  servicio: string;
  precio: number;
  barbero: string;
  inicio: Date;
  zonaHoraria: string;
  negocio: string;
  direccion: string;
  telefono: string;
  /** Enlace seguro para ver, confirmar, reagendar o cancelar. */
  enlace: string;
}

export interface RenderedMessage {
  asunto: string;
  texto: string;
}

export function renderMessage(d: MessageData): RenderedMessage {
  const fecha = formatDateLong(d.inicio, d.zonaHoraria);
  const hora = formatTime(d.inicio, d.zonaHoraria);
  const nombre = d.clienteNombre.split(" ")[0] ?? d.clienteNombre;
  const detalle = [
    `📅 ${fecha}`,
    `🕐 ${hora}`,
    `💈 ${d.servicio} con ${d.barbero} (${formatPrice(d.precio)})`,
    `📍 ${d.direccion}`,
  ].join("\n");

  switch (d.tipo) {
    case "CONFIRMACION":
      return {
        asunto: `Cita agendada en ${d.negocio}`,
        texto: `Hola ${nombre}, tu cita en ${d.negocio} quedó agendada.\n\n${detalle}\n\nSi necesitas reagendar o cancelar: ${d.enlace}`,
      };
    case "RECORDATORIO":
      return {
        asunto: `Recordatorio: tu cita en ${d.negocio}`,
        texto: `Hola ${nombre}, te recordamos tu cita en ${d.negocio}.\n\n${detalle}\n\nConfirma, reagenda o cancela aquí: ${d.enlace}`,
      };
    case "REAGENDADA":
      return {
        asunto: `Tu cita en ${d.negocio} fue reagendada`,
        texto: `Hola ${nombre}, tu cita fue reagendada. Estos son los nuevos datos:\n\n${detalle}\n\nGestiona tu cita: ${d.enlace}`,
      };
    case "CANCELADA":
      return {
        asunto: `Tu cita en ${d.negocio} fue cancelada`,
        texto: `Hola ${nombre}, tu cita del ${fecha} a las ${hora} (${d.servicio}) fue cancelada.\n\nCuando quieras, agenda de nuevo. Dudas: ${d.telefono}`,
      };
  }
}
