import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Hash de contraseñas con scrypt (nativo de Node). Formato sin "$" para que
 * sobreviva a la expansión de variables de los cargadores de .env:
 *   scrypt.<salt-base64url>.<hash-base64url>
 */
const PREFIX = "scrypt";
const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return [PREFIX, salt.toString("base64url"), hash.toString("base64url")].join(".");
}

export function verifyPassword(password: string, stored: string): boolean {
  const [prefix, saltB64, hashB64] = stored.split(".");
  if (prefix !== PREFIX || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64url");
  const actual = scryptSync(password, Buffer.from(saltB64, "base64url"), expected.length);
  return expected.length === KEY_LENGTH && timingSafeEqual(actual, expected);
}
