export type Estado = "PENDIENTE" | "CONFIRMADA" | "CANCELADA" | "COMPLETADA" | "NO_ASISTIO";

export const ACTIVE_STATUSES = ["PENDIENTE", "CONFIRMADA"] as const satisfies readonly Estado[];

export function isActiveStatus(estado: Estado): boolean {
  return (ACTIVE_STATUSES as readonly Estado[]).includes(estado);
}

export type PolicyResult = { ok: true } | { ok: false; reason: string };

/** ¿Puede el cliente cancelar o reagendar? Requiere cita activa y antelación mínima. */
export function canClientModify(
  cita: { inicio: Date; estado: Estado },
  now: Date,
  minNoticeMin: number,
): PolicyResult {
  if (!isActiveStatus(cita.estado)) return { ok: false, reason: "La cita ya no está activa." };
  const limit = cita.inicio.getTime() - minNoticeMin * 60_000;
  if (now.getTime() > limit) {
    const hours = Math.round((minNoticeMin / 60) * 10) / 10;
    return {
      ok: false,
      reason: `Los cambios deben hacerse con al menos ${hours} h de antelación. Comunícate con la barbería.`,
    };
  }
  return { ok: true };
}
