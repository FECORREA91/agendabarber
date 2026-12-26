import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

/**
 * Enlace seguro y único por cita: JWT firmado (HS256) con el id y la versión
 * del token. Al reagendar o cancelar se incrementa `tokenVersion` y los
 * enlaces anteriores dejan de servir. No se guarda el token en la base.
 */
const key = new TextEncoder().encode(env.APP_SECRET);
const AUDIENCE = "cita";
/** El enlace sigue sirviendo para consultar la cita hasta 7 días después. */
const GRACE_MS = 7 * 86_400_000;

export interface CitaTokenPayload {
  citaId: string;
  version: number;
}

export async function signCitaToken(citaId: string, version: number, citaFin: Date): Promise<string> {
  return new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(citaId)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(new Date(citaFin.getTime() + GRACE_MS))
    .sign(key);
}

export async function verifyCitaToken(token: string): Promise<CitaTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key, { audience: AUDIENCE, algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.v !== "number") return null;
    return { citaId: payload.sub, version: payload.v };
  } catch {
    return null;
  }
}

export async function citaUrl(citaId: string, version: number, citaFin: Date): Promise<string> {
  return `${env.APP_URL}/cita/${await signCitaToken(citaId, version, citaFin)}`;
}
