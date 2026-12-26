import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Flash } from "@/components/Flash";
import { ui } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateLong, formatTime } from "@/lib/domain/time";
import { env } from "@/lib/env";
import { getAjustes } from "@/lib/settings";
import { procesarMensajesAction, reintentarMensajeAction } from "../config-actions";

const ESTADO_CLASS = {
  PENDIENTE: "text-info",
  ENVIADA: "text-success",
  FALLIDA: "text-danger",
} as const;

async function Content({ searchParams }: PageProps<"/admin/mensajes">) {
  await connection();
  await requireAdmin();
  const { zonaHoraria: tz } = await getAjustes();
  const mensajes = await db.notificacion.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { cita: { select: { id: true, cliente: { select: { nombre: true } } } } },
  });
  const isMock = env.EMAIL_PROVIDER === "mock" || env.WHATSAPP_PROVIDER === "mock";

  return (
    <>
      <Flash searchParams={await searchParams} />
      {isMock && (
        <p className="mb-4 rounded-lg border border-brand/40 bg-brand-soft p-3 text-sm text-brand">
          Modo simulado: los mensajes no se envían de verdad; aquí puedes ver su contenido. Para probar fallos y
          reintentos, agenda con un correo que contenga &quot;falla&quot; o un WhatsApp terminado en 0000000.
        </p>
      )}
      <form action={procesarMensajesAction} className="mb-4">
        <button type="submit" className={ui.btnSecondary}>Procesar pendientes ahora</button>
      </form>
      <ul className="flex flex-col gap-2">
        {mensajes.length === 0 && <li className={ui.muted}>Aún no hay mensajes.</li>}
        {mensajes.map((m) => (
          <li key={m.id} className="rounded-xl border border-line bg-surface p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                {m.tipo} · {m.canal} ·{" "}
                <Link href={`/admin/citas/${m.cita.id}`} className="text-brand">{m.cita.cliente.nombre}</Link>
              </span>
              <span className={ESTADO_CLASS[m.estado]}>
                {m.estado}{m.intentos > 0 && ` · ${m.intentos} intento(s)`}
              </span>
            </div>
            <p className="mt-1 text-muted">
              Programado: {formatDateLong(m.enviarEn, tz)} {formatTime(m.enviarEn, tz)}
              {m.estado === "PENDIENTE" && m.intentos > 0 && ` · próximo intento ${formatTime(m.proximoIntento, tz)}`}
            </p>
            {m.ultimoError && <p className="mt-1 text-danger">Error: {m.ultimoError}</p>}
            {m.contenido && (
              <details className="mt-2">
                <summary className="cursor-pointer text-muted">Ver contenido</summary>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-ink-soft">{m.contenido}</pre>
              </details>
            )}
            {m.estado === "FALLIDA" && (
              <form action={reintentarMensajeAction} className="mt-2">
                <input type="hidden" name="id" value={m.id} />
                <button type="submit" className="text-brand hover:underline">Reintentar</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function MensajesPage(props: PageProps<"/admin/mensajes">) {
  return (
    <>
      <h1 className={`${ui.h1} mb-6`}>Mensajes</h1>
      <Suspense fallback={<p className={ui.muted}>Cargando…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
