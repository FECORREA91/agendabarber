import { describe, expect, it } from "vitest";
import { clientDataSchema, normalizeWhatsapp } from "./schemas";

describe("normalizeWhatsapp", () => {
  it("combina indicativo y número quitando espacios y guiones", () => {
    expect(normalizeWhatsapp("+57", "300 123-4567")).toBe("+573001234567");
  });
  it("acepta indicativo sin '+'", () => {
    expect(normalizeWhatsapp("57", "3001234567")).toBe("+573001234567");
  });
  it("no duplica el indicativo si el número ya lo trae", () => {
    expect(normalizeWhatsapp("+57", "+573001234567")).toBe("+573001234567");
  });
});

describe("clientDataSchema", () => {
  const valid = {
    nombre: "Juan Pérez",
    indicativo: "+57",
    whatsapp: "3001234567",
    email: "juan@example.com",
    aceptaPolitica: "on",
  };

  it("acepta datos válidos y normaliza", () => {
    const parsed = clientDataSchema.parse(valid);
    expect(parsed.whatsapp).toBe("+573001234567");
    expect(parsed.email).toBe("juan@example.com");
  });

  it("exige aceptar la política de datos", () => {
    const result = clientDataSchema.safeParse({ ...valid, aceptaPolitica: undefined });
    expect(result.success).toBe(false);
  });

  it("rechaza números de WhatsApp demasiado cortos", () => {
    expect(clientDataSchema.safeParse({ ...valid, whatsapp: "123" }).success).toBe(false);
  });

  it("rechaza correos inválidos", () => {
    expect(clientDataSchema.safeParse({ ...valid, email: "no-es-correo" }).success).toBe(false);
  });

  it("exige nombre completo (mínimo 3 caracteres)", () => {
    expect(clientDataSchema.safeParse({ ...valid, nombre: "J" }).success).toBe(false);
  });
});
