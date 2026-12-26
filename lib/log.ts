import "server-only";

/**
 * Logger mínimo del servidor. Nunca registrar datos personales
 * (teléfono, correo, nombre): usar IDs de cita o de cliente.
 */
type Context = Record<string, string | number | boolean | null | undefined>;

function write(level: "info" | "warn" | "error", message: string, context?: Context): void {
  const line = JSON.stringify({ level, message, ...context, at: new Date().toISOString() });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const log = {
  info: (message: string, context?: Context) => write("info", message, context),
  warn: (message: string, context?: Context) => write("warn", message, context),
  error: (message: string, error: unknown, context?: Context) =>
    write("error", message, { ...context, error: error instanceof Error ? error.message : String(error) }),
};
