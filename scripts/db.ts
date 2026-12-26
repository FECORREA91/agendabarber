/**
 * PostgreSQL local y gratuito sin Docker: descarga binarios vía npm
 * (embedded-postgres) y guarda los datos en .data/postgres.
 *
 *   npm run db:start   → arranca y queda corriendo (Ctrl+C para detener)
 *
 * Usa las variables PG_PORT, PG_USER, PG_PASSWORD y PG_DATABASE de .env
 * (ver .env.example). DATABASE_URL debe apuntar a la misma instancia.
 */
import "dotenv/config";
import { existsSync } from "node:fs";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const dataDir = path.resolve(".data/postgres");
const port = Number(process.env.PG_PORT ?? 5433);
const user = process.env.PG_USER ?? "agendabarber";
const password = process.env.PG_PASSWORD ?? "agendabarber";
const database = process.env.PG_DATABASE ?? "agendabarber";

async function main(): Promise<void> {
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user,
    password,
    port,
    persistent: true,
    // En Windows initdb usaría WIN1252 por defecto; forzamos UTF-8 para tildes y emojis.
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => undefined,
  });

  const isNew = !existsSync(path.join(dataDir, "PG_VERSION"));
  if (isNew) {
    process.stdout.write("Inicializando cluster PostgreSQL en .data/postgres…\n");
    await pg.initialise();
  }
  await pg.start();

  if (isNew) {
    await pg.createDatabase(database);
  }

  process.stdout.write(
    `PostgreSQL listo en postgresql://${user}:***@localhost:${port}/${database}\n` +
      "Deja esta terminal abierta. Ctrl+C para detener.\n",
  );

  const shutdown = async (): Promise<void> => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

main().catch((error: unknown) => {
  process.stderr.write(`No se pudo iniciar PostgreSQL: ${String(error)}\n`);
  process.exit(1);
});
