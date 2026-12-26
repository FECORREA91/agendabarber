"use client";

import { useActionState } from "react";
import { ui } from "@/components/ui";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, {});
  return (
    <form key={state.email ?? ""} action={formAction} className="mt-6 flex flex-col gap-4">
      <div>
        <label htmlFor="email" className={ui.label}>Correo</label>
        <input id="email" name="email" defaultValue={state.email} type="email" autoComplete="username" required className={ui.input} />
      </div>
      <div>
        <label htmlFor="password" className={ui.label}>Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={ui.input} />
      </div>
      {state.error && <p role="alert" className={ui.error}>{state.error}</p>}
      <button type="submit" className={ui.btnPrimary} disabled={isPending}>
        {isPending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
