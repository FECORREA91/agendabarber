import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1, "Falta DATABASE_URL (ver .env.example)"),
  APP_URL: z.url().default("http://localhost:3000"),
  APP_SECRET: z.string().min(32, "APP_SECRET debe tener al menos 32 caracteres"),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD_HASH: z.string().startsWith("scrypt.", "ADMIN_PASSWORD_HASH inválido: genéralo con npm run admin:hash"),
  CALENDAR_PROVIDER: z.enum(["mock", "google"]).default("mock"),
  EMAIL_PROVIDER: z.enum(["mock", "smtp"]).default("mock"),
  WHATSAPP_PROVIDER: z.enum(["mock", "cloud-api"]).default("mock"),
});

export type Env = z.infer<typeof schema>;

function load(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Configuración inválida en .env:\n${issues}\nEjecuta "npm run setup".`);
  }
  return parsed.data;
}

export const env: Env = load();
