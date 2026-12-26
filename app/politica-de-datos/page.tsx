import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ui } from "@/components/ui";

export const metadata: Metadata = { title: "Política de tratamiento de datos · AgendaBarber" };

/** TODO: reemplazar por el texto legal real de la barbería (Ley 1581 de 2012). */
export default function PoliticaPage() {
  return (
    <PublicShell>
      <article className={`${ui.page} flex flex-col gap-4 text-ink-soft`}>
        <h1 className={`${ui.h1} text-ink`}>Política de tratamiento de datos personales</h1>
        <p className="rounded-lg border border-brand/40 bg-brand-soft p-3 text-sm text-brand">
          Texto de ejemplo pendiente de revisión legal.
        </p>
        <p>
          En cumplimiento de la Ley 1581 de 2012 y el Decreto 1377 de 2013, la barbería, como responsable del
          tratamiento, recolecta tu nombre, número de WhatsApp y correo electrónico con la única finalidad de
          gestionar tus citas: confirmarlas, enviarte recordatorios y avisarte de cambios.
        </p>
        <p>
          Tus datos no se venden ni se comparten con terceros, salvo los proveedores tecnológicos necesarios para
          enviar los mensajes (correo y WhatsApp) y sincronizar la agenda.
        </p>
        <p>
          Como titular puedes conocer, actualizar, rectificar y solicitar la supresión de tus datos, o revocar esta
          autorización, escribiendo a los canales de contacto de la barbería.
        </p>
      </article>
    </PublicShell>
  );
}
