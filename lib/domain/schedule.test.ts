import { describe, expect, it } from "vitest";
import { formatRanges, parseRanges } from "./schedule";

describe("parseRanges", () => {
  it("convierte franjas separadas por coma", () => {
    expect(parseRanges("09:00-12:00, 13:00-19:00")).toEqual({
      ok: true,
      ranges: [
        { startMin: 540, endMin: 720 },
        { startMin: 780, endMin: 1140 },
      ],
    });
  });

  it("vacío significa que no trabaja ese día", () => {
    expect(parseRanges("  ")).toEqual({ ok: true, ranges: [] });
  });

  it("acepta horas de un dígito y ordena las franjas", () => {
    expect(parseRanges("14:00-18:00,8:30-12:00")).toEqual({
      ok: true,
      ranges: [
        { startMin: 510, endMin: 720 },
        { startMin: 840, endMin: 1080 },
      ],
    });
  });

  it("rechaza formato inválido", () => {
    expect(parseRanges("9 a 12").ok).toBe(false);
  });

  it("rechaza fin anterior al inicio", () => {
    expect(parseRanges("12:00-09:00").ok).toBe(false);
  });

  it("rechaza franjas solapadas", () => {
    expect(parseRanges("09:00-12:00, 11:00-14:00").ok).toBe(false);
  });

  it("rechaza horas fuera de rango", () => {
    expect(parseRanges("09:00-25:00").ok).toBe(false);
  });
});

describe("formatRanges", () => {
  it("es inverso de parseRanges", () => {
    expect(formatRanges([{ startMin: 540, endMin: 720 }, { startMin: 780, endMin: 1140 }])).toBe("09:00-12:00, 13:00-19:00");
  });
});
