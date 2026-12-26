import "server-only";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { BookingError } from "@/lib/booking/booking";
import { log } from "@/lib/log";

/** Redirige con un mensaje para <Flash />. */
export function back(path: string, kind: "ok" | "error", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

/** Traduce un error a mensaje legible para el panel. */
export function errorMessage(error: unknown, context: string): string {
  // redirect()/notFound() lanzan errores internos que Next debe recibir intactos.
  unstable_rethrow(error);
  if (error instanceof BookingError) return error.message;
  if (error instanceof z.ZodError) return error.issues[0]?.message ?? "Datos inválidos.";
  log.error(context, error);
  return "Ocurrió un error inesperado.";
}
