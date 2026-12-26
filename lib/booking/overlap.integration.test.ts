/**
 * Integración contra PostgreSQL real: la restricción EXCLUDE "Cita_sin_solapamiento"
 * debe impedir cruces aunque dos reservas lleguen al mismo tiempo.
 * Requiere `npm run db:start` y la migración aplicada. Se omite si no hay DATABASE_URL.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.DATABASE_URL;
const pool = url ? new pg.Pool({ connectionString: url, max: 5 }) : null;
const suffix = randomUUID().slice(0, 8);
const ids = { barbero: `it-bar-${suffix}`, servicio: `it-srv-${suffix}`, cliente: `it-cli-${suffix}` };

async function insertCita(inicio: string, fin: string, estado = "PENDIENTE"): Promise<void> {
  await pool!.query(
    `INSERT INTO "Cita" (id, "clienteId", "barberoId", "servicioId", inicio, fin, estado, precio, "updatedAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7::"EstadoCita", 0, now())`,
    [`it-cita-${randomUUID()}`, ids.cliente, ids.barbero, ids.servicio, inicio, fin, estado],
  );
}

describe.skipIf(!pool)("Cita_sin_solapamiento (PostgreSQL)", () => {
  beforeAll(async () => {
    await pool!.query(`INSERT INTO "Barbero" (id, nombre, "updatedAt") VALUES ($1, 'IT', now())`, [ids.barbero]);
    await pool!.query(`INSERT INTO "Servicio" (id, nombre, "duracionMin", precio, "updatedAt") VALUES ($1, 'IT', 30, 0, now())`, [ids.servicio]);
    await pool!.query(
      `INSERT INTO "Cliente" (id, nombre, whatsapp, email, "aceptoPoliticaEn", "updatedAt") VALUES ($1, 'IT', $2, 'it@example.com', now(), now())`,
      [ids.cliente, `+5799${suffix.replace(/\D/g, "0").padEnd(8, "0")}`],
    );
  });

  afterAll(async () => {
    await pool!.query(`DELETE FROM "Cita" WHERE "barberoId" = $1`, [ids.barbero]);
    await pool!.query(`DELETE FROM "Cliente" WHERE id = $1`, [ids.cliente]);
    await pool!.query(`DELETE FROM "Servicio" WHERE id = $1`, [ids.servicio]);
    await pool!.query(`DELETE FROM "Barbero" WHERE id = $1`, [ids.barbero]);
    await pool!.end();
  });

  it("rechaza una cita que se solapa con otra activa del mismo barbero", async () => {
    await insertCita("2030-01-07T14:00:00Z", "2030-01-07T15:00:00Z");
    await expect(insertCita("2030-01-07T14:30:00Z", "2030-01-07T15:30:00Z")).rejects.toMatchObject({ code: "23P01" });
  });

  it("permite citas contiguas", async () => {
    await expect(insertCita("2030-01-07T15:00:00Z", "2030-01-07T15:30:00Z")).resolves.toBeUndefined();
  });

  it("ignora citas canceladas al verificar solapamiento", async () => {
    await insertCita("2030-01-08T14:00:00Z", "2030-01-08T15:00:00Z", "CANCELADA");
    await expect(insertCita("2030-01-08T14:00:00Z", "2030-01-08T15:00:00Z")).resolves.toBeUndefined();
  });

  it("de 5 reservas simultáneas del mismo horario solo una tiene éxito", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => insertCita("2030-01-09T14:00:00Z", "2030-01-09T14:30:00Z")),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(4);
  });

  it("rechaza citas con fin anterior al inicio", async () => {
    await expect(insertCita("2030-01-10T15:00:00Z", "2030-01-10T14:00:00Z")).rejects.toMatchObject({ code: "23514" });
  });
});
