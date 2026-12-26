/** Genera el hash para ADMIN_PASSWORD_HASH: npm run admin:hash -- "contraseña" */
import { hashPassword } from "../lib/password";

const password = process.argv[2];
if (!password || password.length < 8) {
  process.stderr.write("Uso: npm run admin:hash -- \"contraseña-de-8-o-mas-caracteres\"\n");
  process.exit(1);
}
process.stdout.write(`${hashPassword(password)}\n`);
