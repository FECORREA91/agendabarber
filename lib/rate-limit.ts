import "server-only";
import { headers } from "next/headers";

/**
 * Límite de peticiones en memoria (ventana fija por IP). Suficiente para una
 * instancia local; con varias instancias habría que moverlo a la base de datos.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(scope: string, limit: number, windowMs: number): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  buckets.set(key, { count: bucket.count + 1, resetAt: bucket.resetAt });
  return true;
}
