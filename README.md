# AgendaBarber By FCS Tech

Aplicación web para agendar citas en una barbería: el cliente agenda, reagenda y cancela en línea; la barbería gestiona agenda, servicios, barberos, horarios, festivos y bloqueos.

**Todo corre en tu computador y es gratis**: PostgreSQL se instala como paquete npm (sin Docker) y las integraciones externas funcionan en modo simulado hasta que se configuren.

## Requisitos

- Node.js 22 o superior
- Windows, macOS o Linux

## Instalación y ejecución local

```bash
npm install            # instala dependencias y genera el cliente de Prisma
npm run setup          # crea .env con un secreto aleatorio y el usuario del panel
npm run db:start       # arranca PostgreSQL local (deja esta terminal abierta)
```

En otra terminal:

```bash
npm run db:deploy      # crea las tablas
npm run db:seed        # carga datos de ejemplo
npm run dev            # http://localhost:3000
```

| Dirección | Para qué |
|-----------|----------|
| http://localhost:3000/reservar | Reservar como cliente |
| http://localhost:3000/admin | Panel (usuario `admin@barberia.local`, contraseña `admin12345`) |

Cambia la contraseña del panel con `npm run admin:hash -- "nueva-contraseña"` y pega el resultado en `ADMIN_PASSWORD_HASH` del `.env`.

## Comandos

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | App en modo desarrollo |
| `npm run build && npm start` | App en modo producción |
| `npm test` | Tests unitarios y de integración (la integración requiere `db:start`) |
| `npm run typecheck` / `npm run lint` | Verificación estática |
| `npm run db:start` | PostgreSQL local (datos en `.data/postgres`) |
| `npm run db:migrate` | Nueva migración tras cambiar `prisma/schema.prisma` |
| `npm run db:reset` | Borra la base, re-aplica migraciones y seed |
| `npm run db:studio` | Explorador visual de la base |

## Cómo funciona

- **Disponibilidad**: horario laboral del barbero − citas activas − bloqueos − festivos (Colombia, automáticos) − cierres extra − eventos del calendario externo. Zona horaria `America/Bogota`; la base guarda UTC.
- **Sin cruces**: una restricción `EXCLUDE USING gist` en PostgreSQL impide que un barbero tenga dos citas activas solapadas, aunque dos personas reserven a la vez. Además, cada reserva se valida de nuevo en el servidor dentro de una transacción con bloqueo por barbero.
- **Enlace único por cita**: JWT firmado con versión; al reagendar o cancelar, los enlaces anteriores dejan de servir.
- **Notificaciones**: cada mensaje se guarda en una cola (outbox) y se envía con reintentos (backoff exponencial, máx. 6 intentos). En modo simulado se ven en *Panel → Mensajes*.

## Estado por fases

| Fase | Estado |
|------|--------|
| 1. Agendamiento + panel | ✅ |
| 2. Google Calendar | Pendiente (interfaz lista, simulado) |
| 3. Correo | Pendiente (simulado) |
| 4. WhatsApp | Pendiente (simulado) |
| 5. Recordatorios automáticos | Pendiente (la cola ya los programa; falta el proceso que los dispara) |

## Pruebas E2E

```bash
cd e2e
cp .env.example .env
npm ci
npx playwright install
npm run test:smoke
npm run report         # reporte Allure
```
