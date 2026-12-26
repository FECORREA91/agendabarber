import "server-only";
import { db } from "@/lib/db";

/** Servicios y barberos activos para los formularios del panel. */
export async function bookingOptions() {
  const [servicios, barberos] = await Promise.all([
    db.servicio.findMany({
      where: { activo: true },
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, duracionMin: true },
    }),
    db.barbero.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, servicios: { select: { servicioId: true } } },
    }),
  ]);
  return {
    servicios,
    barberos: barberos.map((b) => ({ id: b.id, nombre: b.nombre, servicioIds: b.servicios.map((s) => s.servicioId) })),
  };
}
