import { describe, expect, it } from "vitest";
import { colombianHolidays, easterSunday, isColombianHoliday } from "./holidays-co";

describe("easterSunday", () => {
  it.each([
    [2024, "2024-03-31"],
    [2025, "2025-04-20"],
    [2026, "2026-04-05"],
    [2027, "2027-03-28"],
  ])("calcula el domingo de Pascua de %i", (year, expected) => {
    expect(easterSunday(year)).toBe(expected);
  });
});

describe("colombianHolidays", () => {
  it("lista los 18 festivos oficiales de 2026", () => {
    expect(colombianHolidays(2026).map((h) => h.date)).toEqual([
      "2026-01-01", "2026-01-12", "2026-03-23", "2026-04-02", "2026-04-03",
      "2026-05-01", "2026-05-18", "2026-06-08", "2026-06-15", "2026-06-29",
      "2026-07-20", "2026-08-07", "2026-08-17", "2026-10-12", "2026-11-02",
      "2026-11-16", "2026-12-08", "2026-12-25",
    ]);
  });

  it("traslada al lunes los festivos de la Ley Emiliani", () => {
    // 2025: 6 de enero es lunes (se queda), 15 de agosto es viernes → 18 de agosto.
    const dates = colombianHolidays(2025).map((h) => h.date);
    expect(dates).toContain("2025-01-06");
    expect(dates).toContain("2025-08-18");
    expect(dates).not.toContain("2025-08-15");
  });
});

describe("isColombianHoliday", () => {
  it("reconoce festivos y días laborales", () => {
    expect(isColombianHoliday("2026-12-25")).toBe(true);
    expect(isColombianHoliday("2026-10-20")).toBe(false);
  });
});
