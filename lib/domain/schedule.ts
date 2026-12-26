import type { MinuteRange } from "./availability";
import { minutesToHhmm } from "./time";

const RANGE_RE = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/;

export type ParseResult = { ok: true; ranges: MinuteRange[] } | { ok: false; error: string };

/** "09:00-12:00, 13:00-19:00" → franjas en minutos. Vacío = no trabaja. */
export function parseRanges(text: string): ParseResult {
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  const ranges: MinuteRange[] = [];

  for (const part of parts) {
    const m = RANGE_RE.exec(part);
    if (!m) return { ok: false, error: `Formato inválido: "${part}". Usa HH:MM-HH:MM.` };
    const [h1, m1, h2, m2] = m.slice(1).map(Number) as [number, number, number, number];
    if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59) return { ok: false, error: `Hora inválida: "${part}".` };
    const startMin = h1 * 60 + m1;
    const endMin = h2 * 60 + m2;
    if (endMin > 1440 || endMin <= startMin) return { ok: false, error: `La hora final debe ser posterior a la inicial: "${part}".` };
    ranges.push({ startMin, endMin });
  }

  const sorted = [...ranges].sort((a, b) => a.startMin - b.startMin);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i]!.startMin < sorted[i - 1]!.endMin) return { ok: false, error: "Las franjas no pueden solaparse." };
  }
  return { ok: true, ranges: sorted };
}

export function formatRanges(ranges: readonly MinuteRange[]): string {
  return [...ranges]
    .sort((a, b) => a.startMin - b.startMin)
    .map((r) => `${minutesToHhmm(r.startMin)}-${minutesToHhmm(r.endMin)}`)
    .join(", ");
}

export const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;
