"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ui } from "@/components/ui";
import { cancelarAction, confirmarAction, type CitaActionState } from "./actions";

type Props = {
  token: string;
  canConfirm: boolean;
};

export function CitaActions({ token, canConfirm }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const run = (action: (token: string) => Promise<CitaActionState>) => {
    setError(null);
    startTransition(async () => {
      const result = await action(token);
      if (result?.error) setError(result.error);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {error && <p role="alert" className={ui.error}>{error}</p>}
      {canConfirm && (
        <button type="button" className={ui.btnPrimary} disabled={isPending} onClick={() => run(confirmarAction)}>
          Confirmar asistencia
        </button>
      )}
      <Link href={`/cita/${token}/reagendar`} className={ui.btnSecondary}>
        Reagendar
      </Link>
      {isConfirmingCancel ? (
        <div className="flex flex-col gap-2 rounded-xl border border-red-500/40 p-4">
          <p className="text-sm text-ink">¿Seguro que quieres cancelar tu cita?</p>
          <div className="flex gap-2">
            <button type="button" className={ui.btnDanger} disabled={isPending} onClick={() => run(cancelarAction)}>
              Sí, cancelar
            </button>
            <button type="button" className={ui.btnSecondary} onClick={() => setIsConfirmingCancel(false)}>
              No
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={ui.btnDanger} onClick={() => setIsConfirmingCancel(true)}>
          Cancelar cita
        </button>
      )}
    </div>
  );
}
