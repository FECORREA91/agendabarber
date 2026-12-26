import { describe, expect, it } from "vitest";
import { MAX_ATTEMPTS, nextRetryAt, shouldGiveUp } from "./retry";

const now = new Date("2026-10-20T12:00:00Z");
const minutesAfter = (d: Date): number => (d.getTime() - now.getTime()) / 60_000;

describe("nextRetryAt", () => {
  it("duplica la espera en cada intento", () => {
    expect(minutesAfter(nextRetryAt(1, now))).toBe(1);
    expect(minutesAfter(nextRetryAt(2, now))).toBe(2);
    expect(minutesAfter(nextRetryAt(4, now))).toBe(8);
  });
  it("limita la espera a 60 minutos", () => {
    expect(minutesAfter(nextRetryAt(20, now))).toBe(60);
  });
});

describe("shouldGiveUp", () => {
  it("abandona al llegar al máximo de intentos", () => {
    expect(shouldGiveUp(MAX_ATTEMPTS - 1)).toBe(false);
    expect(shouldGiveUp(MAX_ATTEMPTS)).toBe(true);
  });
});
