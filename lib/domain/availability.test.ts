import { describe, expect, it } from "vitest";
import { computeSlots, overlaps, type AvailabilityInput } from "./availability";

const TZ = "America/Bogota"; // UTC-5, sin horario de verano
const utc = (iso: string): Date => new Date(iso);
const bogota = (local: string): Date => new Date(`${local}-05:00`);

function baseInput(overrides: Partial<AvailabilityInput> = {}): AvailabilityInput {
  return {
    date: "2026-10-20", // martes
    timeZone: TZ,
    durationMin: 30,
    stepMin: 30,
    workingRanges: [{ startMin: 9 * 60, endMin: 12 * 60 }],
    busy: [],
    now: utc("2026-10-19T12:00:00Z"),
    minLeadMin: 0,
    ...overrides,
  };
}

describe("overlaps", () => {
  const a = { start: utc("2026-10-20T14:00:00Z"), end: utc("2026-10-20T15:00:00Z") };

  it("detecta solapamiento parcial", () => {
    expect(overlaps(a, { start: utc("2026-10-20T14:30:00Z"), end: utc("2026-10-20T15:30:00Z") })).toBe(true);
  });
  it("detecta intervalo contenido", () => {
    expect(overlaps(a, { start: utc("2026-10-20T14:10:00Z"), end: utc("2026-10-20T14:20:00Z") })).toBe(true);
  });
  it("detecta intervalo que contiene", () => {
    expect(overlaps(a, { start: utc("2026-10-20T13:00:00Z"), end: utc("2026-10-20T16:00:00Z") })).toBe(true);
  });
  it("intervalos contiguos no se solapan (semiabiertos)", () => {
    expect(overlaps(a, { start: utc("2026-10-20T15:00:00Z"), end: utc("2026-10-20T16:00:00Z") })).toBe(false);
    expect(overlaps(a, { start: utc("2026-10-20T13:00:00Z"), end: utc("2026-10-20T14:00:00Z") })).toBe(false);
  });
  it("intervalos separados no se solapan", () => {
    expect(overlaps(a, { start: utc("2026-10-20T16:00:00Z"), end: utc("2026-10-20T17:00:00Z") })).toBe(false);
  });
  it("es simétrico", () => {
    const b = { start: utc("2026-10-20T14:30:00Z"), end: utc("2026-10-20T15:30:00Z") };
    expect(overlaps(b, a)).toBe(overlaps(a, b));
  });
});

describe("computeSlots", () => {
  it("genera franjas dentro del horario laboral en la zona de la barbería", () => {
    const slots = computeSlots(baseInput());
    expect(slots.map((s) => s.toISOString())).toEqual([
      bogota("2026-10-20T09:00:00").toISOString(),
      bogota("2026-10-20T09:30:00").toISOString(),
      bogota("2026-10-20T10:00:00").toISOString(),
      bogota("2026-10-20T10:30:00").toISOString(),
      bogota("2026-10-20T11:00:00").toISOString(),
      bogota("2026-10-20T11:30:00").toISOString(),
    ]);
  });

  it("no ofrece franjas cuya duración excede el fin del horario", () => {
    const slots = computeSlots(baseInput({ durationMin: 60 }));
    expect(slots.at(-1)?.toISOString()).toBe(bogota("2026-10-20T11:00:00").toISOString());
  });

  it("excluye franjas que se cruzan con citas o bloqueos", () => {
    const slots = computeSlots(
      baseInput({
        durationMin: 60,
        busy: [{ start: bogota("2026-10-20T10:00:00"), end: bogota("2026-10-20T10:30:00") }],
      }),
    );
    expect(slots.map((s) => s.toISOString())).toEqual([
      bogota("2026-10-20T09:00:00").toISOString(),
      bogota("2026-10-20T10:30:00").toISOString(),
      bogota("2026-10-20T11:00:00").toISOString(),
    ]);
  });

  it("respeta la antelación mínima respecto a 'now'", () => {
    const slots = computeSlots(
      baseInput({ now: bogota("2026-10-20T09:10:00"), minLeadMin: 60 }),
    );
    expect(slots[0]?.toISOString()).toBe(bogota("2026-10-20T10:30:00").toISOString());
  });

  it("une varias franjas laborales (p. ej. antes y después del almuerzo)", () => {
    const slots = computeSlots(
      baseInput({
        workingRanges: [
          { startMin: 9 * 60, endMin: 10 * 60 },
          { startMin: 14 * 60, endMin: 15 * 60 },
        ],
      }),
    );
    expect(slots).toHaveLength(4);
    expect(slots[2]?.toISOString()).toBe(bogota("2026-10-20T14:00:00").toISOString());
  });

  it("devuelve vacío si no hay horario ese día", () => {
    expect(computeSlots(baseInput({ workingRanges: [] }))).toEqual([]);
  });

  it("alinea las franjas al intervalo desde el inicio del horario", () => {
    const slots = computeSlots(
      baseInput({ stepMin: 15, durationMin: 45, workingRanges: [{ startMin: 9 * 60 + 10, endMin: 10 * 60 + 10 }] }),
    );
    expect(slots.map((s) => s.toISOString())).toEqual([
      bogota("2026-10-20T09:10:00").toISOString(),
      bogota("2026-10-20T09:25:00").toISOString(),
    ]);
  });
});
