import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  const stored = hashPassword("admin12345");

  it("verifica la contraseña correcta", () => {
    expect(verifyPassword("admin12345", stored)).toBe(true);
  });
  it("rechaza una contraseña incorrecta", () => {
    expect(verifyPassword("otra-clave", stored)).toBe(false);
  });
  it("no contiene '$' (sobrevive a la expansión de .env)", () => {
    expect(stored).not.toContain("$");
  });
  it("usa sal aleatoria", () => {
    expect(hashPassword("admin12345")).not.toBe(stored);
  });
  it("rechaza formatos desconocidos", () => {
    expect(verifyPassword("x", "$2a$12$abc")).toBe(false);
  });
});
