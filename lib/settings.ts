import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Ajustes } from "@/lib/generated/prisma/client";
import { isColombianHoliday } from "@/lib/domain/holidays-co";

/** Ajustes del negocio (fila única). Memoizado por petición. */
export const getAjustes = cache(async (): Promise<Ajustes> => {
  const ajustes = await db.ajustes.findUnique({ where: { id: 1 } });
  if (!ajustes) throw new Error('Faltan los ajustes del negocio. Ejecuta "npm run db:seed".');
  return ajustes;
});

/** ¿La barbería cierra esta fecha local por festivo? */
export async function isClosedDay(fecha: string, ajustes: Ajustes): Promise<boolean> {
  if (ajustes.usarFestivosColombia && isColombianHoliday(fecha)) return true;
  const extra = await db.festivo.findUnique({ where: { fecha: new Date(`${fecha}T00:00:00Z`) } });
  return extra !== null;
}
