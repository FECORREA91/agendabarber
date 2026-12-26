import { connection } from "next/server";
import { Suspense } from "react";
import { HomeView, ServiciosList } from "@/components/HomeView";
import { ui } from "@/components/ui";
import { db } from "@/lib/db";

async function Servicios() {
  await connection();
  const servicios = await db.servicio.findMany({
    where: { activo: true, barberos: { some: { barbero: { activo: true } } } },
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    select: { id: true, nombre: true, duracionMin: true, precio: true },
  });
  return <ServiciosList servicios={servicios} />;
}

export default function Home() {
  return (
    <HomeView>
      <Suspense fallback={<p className={`${ui.muted} py-4`}>Cargando servicios…</p>}>
        <Servicios />
      </Suspense>
    </HomeView>
  );
}
