-- Requerido para combinar igualdad (barberoId) y rangos en un índice GiST.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- CreateEnum
CREATE TYPE "EstadoCita" AS ENUM ('PENDIENTE', 'CONFIRMADA', 'CANCELADA', 'COMPLETADA', 'NO_ASISTIO');

-- CreateEnum
CREATE TYPE "OrigenCita" AS ENUM ('CLIENTE', 'ADMIN');

-- CreateEnum
CREATE TYPE "CanalNotificacion" AS ENUM ('EMAIL', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "TipoNotificacion" AS ENUM ('CONFIRMACION', 'RECORDATORIO', 'REAGENDADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "EstadoNotificacion" AS ENUM ('PENDIENTE', 'ENVIADA', 'FALLIDA');

-- CreateTable
CREATE TABLE "Ajustes" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nombreNegocio" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "zonaHoraria" TEXT NOT NULL DEFAULT 'America/Bogota',
    "intervaloMin" INTEGER NOT NULL DEFAULT 30,
    "antelacionMinReservaMin" INTEGER NOT NULL DEFAULT 60,
    "antelacionCancelarMin" INTEGER NOT NULL DEFAULT 120,
    "diasMaxReserva" INTEGER NOT NULL DEFAULT 30,
    "recordatoriosMin" INTEGER[] DEFAULT ARRAY[1440, 120]::INTEGER[],
    "usarFestivosColombia" BOOLEAN NOT NULL DEFAULT true,
    "politicaDatosUrl" TEXT NOT NULL DEFAULT '/politica-de-datos',
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Ajustes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Servicio" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "duracionMin" INTEGER NOT NULL,
    "precio" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Servicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Barbero" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "googleCalendarId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Barbero_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarberoServicio" (
    "barberoId" TEXT NOT NULL,
    "servicioId" TEXT NOT NULL,

    CONSTRAINT "BarberoServicio_pkey" PRIMARY KEY ("barberoId","servicioId")
);

-- CreateTable
CREATE TABLE "HorarioLaboral" (
    "id" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "inicioMin" INTEGER NOT NULL,
    "finMin" INTEGER NOT NULL,

    CONSTRAINT "HorarioLaboral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bloqueo" (
    "id" TEXT NOT NULL,
    "barberoId" TEXT,
    "inicio" TIMESTAMPTZ(3) NOT NULL,
    "fin" TIMESTAMPTZ(3) NOT NULL,
    "motivo" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bloqueo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Festivo" (
    "id" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Festivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "aceptoPoliticaEn" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cita" (
    "id" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "servicioId" TEXT NOT NULL,
    "inicio" TIMESTAMPTZ(3) NOT NULL,
    "fin" TIMESTAMPTZ(3) NOT NULL,
    "estado" "EstadoCita" NOT NULL DEFAULT 'CONFIRMADA',
    "origen" "OrigenCita" NOT NULL DEFAULT 'CLIENTE',
    "precio" INTEGER NOT NULL,
    "notas" TEXT,
    "tokenVersion" INTEGER NOT NULL DEFAULT 1,
    "googleEventId" TEXT,
    "canceladaEn" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Cita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notificacion" (
    "id" TEXT NOT NULL,
    "citaId" TEXT NOT NULL,
    "tipo" "TipoNotificacion" NOT NULL,
    "canal" "CanalNotificacion" NOT NULL,
    "estado" "EstadoNotificacion" NOT NULL DEFAULT 'PENDIENTE',
    "clave" TEXT NOT NULL,
    "enviarEn" TIMESTAMPTZ(3) NOT NULL,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "proximoIntento" TIMESTAMPTZ(3) NOT NULL,
    "ultimoError" TEXT,
    "contenido" TEXT,
    "enviadaEn" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notificacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BarberoServicio_servicioId_idx" ON "BarberoServicio"("servicioId");

-- CreateIndex
CREATE INDEX "HorarioLaboral_barberoId_diaSemana_idx" ON "HorarioLaboral"("barberoId", "diaSemana");

-- CreateIndex
CREATE INDEX "Bloqueo_barberoId_inicio_idx" ON "Bloqueo"("barberoId", "inicio");

-- CreateIndex
CREATE UNIQUE INDEX "Festivo_fecha_key" ON "Festivo"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_whatsapp_key" ON "Cliente"("whatsapp");

-- CreateIndex
CREATE INDEX "Cita_barberoId_inicio_idx" ON "Cita"("barberoId", "inicio");

-- CreateIndex
CREATE INDEX "Cita_inicio_idx" ON "Cita"("inicio");

-- CreateIndex
CREATE INDEX "Cita_clienteId_idx" ON "Cita"("clienteId");

-- CreateIndex
CREATE INDEX "Notificacion_estado_proximoIntento_idx" ON "Notificacion"("estado", "proximoIntento");

-- CreateIndex
CREATE UNIQUE INDEX "Notificacion_citaId_canal_clave_key" ON "Notificacion"("citaId", "canal", "clave");

-- AddForeignKey
ALTER TABLE "BarberoServicio" ADD CONSTRAINT "BarberoServicio_barberoId_fkey" FOREIGN KEY ("barberoId") REFERENCES "Barbero"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberoServicio" ADD CONSTRAINT "BarberoServicio_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "Servicio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioLaboral" ADD CONSTRAINT "HorarioLaboral_barberoId_fkey" FOREIGN KEY ("barberoId") REFERENCES "Barbero"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bloqueo" ADD CONSTRAINT "Bloqueo_barberoId_fkey" FOREIGN KEY ("barberoId") REFERENCES "Barbero"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_barberoId_fkey" FOREIGN KEY ("barberoId") REFERENCES "Barbero"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "Servicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notificacion" ADD CONSTRAINT "Notificacion_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ── Reglas de integridad que Prisma no puede expresar ────────────────────
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_rango_valido" CHECK ("fin" > "inicio");
ALTER TABLE "Bloqueo" ADD CONSTRAINT "Bloqueo_rango_valido" CHECK ("fin" > "inicio");
ALTER TABLE "HorarioLaboral" ADD CONSTRAINT "HorarioLaboral_valido"
  CHECK ("diaSemana" BETWEEN 0 AND 6 AND "inicioMin" >= 0 AND "finMin" <= 1440 AND "finMin" > "inicioMin");
ALTER TABLE "Servicio" ADD CONSTRAINT "Servicio_valores_validos"
  CHECK ("duracionMin" > 0 AND "precio" >= 0);
ALTER TABLE "Ajustes" ADD CONSTRAINT "Ajustes_fila_unica" CHECK ("id" = 1);

-- Un barbero no puede tener dos citas activas que se solapen.
-- Rango semiabierto [inicio, fin): una cita que termina a las 10:00 no choca con otra que empieza a las 10:00.
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_sin_solapamiento"
  EXCLUDE USING gist (
    "barberoId" WITH =,
    tstzrange("inicio", "fin", '[)') WITH &&
  ) WHERE ("estado" IN ('PENDIENTE', 'CONFIRMADA'));
