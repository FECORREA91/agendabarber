import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/lib/env";
import { verifyPassword } from "@/lib/password";

export const SESSION_COOKIE = "ab_session";
const SESSION_HOURS = 12;
const key = new TextEncoder().encode(env.APP_SECRET);
const AUDIENCE = "admin";

export async function checkCredentials(email: string, password: string): Promise<boolean> {
  const emailOk = email.trim().toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
  // Se compara siempre el hash para no revelar por tiempo si el correo existe.
  const passwordOk = verifyPassword(password, env.ADMIN_PASSWORD_HASH);
  return emailOk && passwordOk;
}

export async function createSession(): Promise<void> {
  const expires = new Date(Date.now() + SESSION_HOURS * 3_600_000);
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(env.ADMIN_EMAIL)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(key);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Verifica la sesión del administrador. Memoizado por petición. */
export const getSession = cache(async (): Promise<{ email: string } | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { audience: AUDIENCE, algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? { email: payload.sub } : null;
  } catch {
    return null;
  }
});

/** Usar al inicio de toda página y server action del panel. */
export async function requireAdmin(): Promise<{ email: string }> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}
