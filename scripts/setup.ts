/**
 * Crea .env a partir de .env.example si no existe, generando APP_SECRET y el
 * hash de la contraseña inicial del panel ("admin12345", cámbiala luego).
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { hashPassword } from "../lib/password";

const INITIAL_ADMIN_PASSWORD = "admin12345";

if (existsSync(".env")) {
  process.stdout.write(".env ya existe; no se modifica.\n");
  process.exit(0);
}

const env = readFileSync(".env.example", "utf8")
  .replace(/^APP_SECRET=.*$/m, `APP_SECRET="${randomBytes(48).toString("base64url")}"`)
  .replace(
    /^ADMIN_PASSWORD_HASH=.*$/m,
    `ADMIN_PASSWORD_HASH="${hashPassword(INITIAL_ADMIN_PASSWORD)}"`,
  );
writeFileSync(".env", env);
process.stdout.write(`.env creado. Panel: admin@barberia.local / ${INITIAL_ADMIN_PASSWORD}\n`);
