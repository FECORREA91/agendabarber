import type { Metadata } from "next";
import { ui } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Panel · AgendaBarber", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 text-ink">
      <div className={`${ui.card} w-full max-w-sm`}>
        <h1 className={ui.h1}>Panel de la barbería</h1>
        <p className={`${ui.muted} mt-1`}>Ingresa con tu cuenta de administrador.</p>
        <LoginForm />
      </div>
    </main>
  );
}
