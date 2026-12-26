"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkCredentials, createSession, destroySession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().max(160),
  password: z.string().min(1).max(200),
});

export interface LoginState {
  error?: string;
  email?: string;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").slice(0, 160);
  if (!(await rateLimit("login", 5, 15 * 60_000))) {
    return { error: "Demasiados intentos. Espera 15 minutos.", email };
  }
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || !(await checkCredentials(parsed.data.email, parsed.data.password))) {
    return { error: "Correo o contraseña incorrectos.", email };
  }
  await createSession();
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
