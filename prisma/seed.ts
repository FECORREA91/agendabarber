/**
 * Datos de ejemplo (TODO: reemplazar por los reales de la barbería).
 * Idempotente: se puede ejecutar varias veces con `npm run db:seed`.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

const h = (hhmm: string): number => {
  const [hh, mm] = hhmm.split(":").map(Number) as [number, number];
  return hh * 60 + mm;
};

const SERVICIOS = [
  { id: "srv-corte", nombre: "Corte de cabello", descripcion: "Corte clásico o moderno, incluye lavado.", duracionMin: 30, precio: 25000, orden: 1 },
  { id: "srv-barba", nombre: "Arreglo de barba", descripcion: "Perfilado con navaja y toalla caliente.", duracionMin: 30, precio: 18000, orden: 2 },
  { id: "srv-combo", nombre: "Corte + barba", descripcion: "El combo completo.", duracionMin: 60, precio: 38000, orden: 3 },
  { id: "srv-cejas", nombre: "Cejas", descripcion: "Perfilado de cejas.", duracionMin: 15, precio: 8000, orden: 4 },
] as const;

// Lunes a sábado; almuerzo de 12:00 a 13:00 salvo el sábado.
const SEMANA = [1, 2, 3, 4, 5];
const BARBEROS = [
  {
    id: "bar-andres",
    nombre: "Andrés",
    servicios: ["srv-corte", "srv-barba", "srv-combo", "srv-cejas"],
    horarios: [
      ...SEMANA.flatMap((d) => [
        { diaSemana: d, inicioMin: h("09:00"), finMin: h("12:00") },
        { diaSemana: d, inicioMin: h("13:00"), finMin: h("19:00") },
      ]),
      { diaSemana: 6, inicioMin: h("08:00"), finMin: h("14:00") },
    ],
  },
  {
    id: "bar-camilo",
    nombre: "Camilo",
    servicios: ["srv-corte", "srv-combo"],
    horarios: [
      ...[2, 3, 4, 5].flatMap((d) => [
        { diaSemana: d, inicioMin: h("10:00"), finMin: h("13:00") },
        { diaSemana: d, inicioMin: h("14:00"), finMin: h("20:00") },
      ]),
      { diaSemana: 6, inicioMin: h("09:00"), finMin: h("17:00") },
    ],
  },
  {
    id: "bar-julian",
    nombre: "Julián",
    servicios: ["srv-barba", "srv-cejas", "srv-corte"],
    horarios: [1, 3, 5, 6].map((d) => ({ diaSemana: d, inicioMin: h("09:00"), finMin: h("17:00") })),
  },
];

async function main(): Promise<void> {
  await db.ajustes.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nombreNegocio: "Barbería Fecorreas", // TODO: nombre real
      direccion: "Calle 123 # 45-67, Bogotá", // TODO: dirección real
      telefono: "+57 300 000 0000", // TODO: teléfono real
    },
  });

  for (const s of SERVICIOS) {
    await db.servicio.upsert({ where: { id: s.id }, update: {}, create: s });
  }

  for (const b of BARBEROS) {
    await db.barbero.upsert({ where: { id: b.id }, update: {}, create: { id: b.id, nombre: b.nombre } });
    await db.barberoServicio.createMany({
      data: b.servicios.map((servicioId) => ({ barberoId: b.id, servicioId })),
      skipDuplicates: true,
    });
    const tieneHorario = await db.horarioLaboral.count({ where: { barberoId: b.id } });
    if (tieneHorario === 0) {
      await db.horarioLaboral.createMany({ data: b.horarios.map((x) => ({ ...x, barberoId: b.id })) });
    }
  }

  process.stdout.write(`Seed listo: ${SERVICIOS.length} servicios, ${BARBEROS.length} barberos.\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Seed falló: ${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
