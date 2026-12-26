import type { EstadoCita } from "@/lib/generated/prisma/enums";

export const ESTADO_BADGE: Record<EstadoCita, { label: string; className: string }> = {
  PENDIENTE: { label: "Agendada", className: "bg-sky-500/15 text-info" },
  CONFIRMADA: { label: "Confirmada", className: "bg-emerald-500/15 text-success" },
  CANCELADA: { label: "Cancelada", className: "bg-line text-muted line-through" },
  COMPLETADA: { label: "Completada", className: "bg-brand-soft text-brand" },
  NO_ASISTIO: { label: "No asistió", className: "bg-red-500/15 text-danger" },
};
