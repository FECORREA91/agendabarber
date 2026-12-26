import { describe, expect, it } from "vitest";
import { canClientModify, isActiveStatus } from "./policy";

const now = new Date("2026-10-20T12:00:00Z");

describe("canClientModify", () => {
  const cita = (startIso: string, estado: "CONFIRMADA" | "CANCELADA" = "CONFIRMADA") => ({
    inicio: new Date(startIso),
    estado,
  });

  it("permite cambios con antelación suficiente", () => {
    expect(canClientModify(cita("2026-10-20T15:00:00Z"), now, 120)).toEqual({ ok: true });
  });

  it("rechaza cambios dentro de la antelación mínima", () => {
    const result = canClientModify(cita("2026-10-20T13:30:00Z"), now, 120);
    expect(result.ok).toBe(false);
  });

  it("el límite exacto todavía se permite", () => {
    expect(canClientModify(cita("2026-10-20T14:00:00Z"), now, 120).ok).toBe(true);
  });

  it("rechaza citas ya canceladas", () => {
    const result = canClientModify(cita("2026-10-25T15:00:00Z", "CANCELADA"), now, 120);
    expect(result).toEqual({ ok: false, reason: "La cita ya no está activa." });
  });
});

describe("isActiveStatus", () => {
  it("solo PENDIENTE y CONFIRMADA ocupan agenda", () => {
    expect(isActiveStatus("PENDIENTE")).toBe(true);
    expect(isActiveStatus("CONFIRMADA")).toBe(true);
    expect(isActiveStatus("CANCELADA")).toBe(false);
    expect(isActiveStatus("COMPLETADA")).toBe(false);
    expect(isActiveStatus("NO_ASISTIO")).toBe(false);
  });
});
