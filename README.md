# AgendaBarber

**By FCS Tech**

Aplicación web para agendar citas en barberías y salones de belleza. El cliente reserva desde el celular, sin instalar nada ni crear una cuenta, y el negocio administra su agenda desde un panel.

### [Probar la demo](https://fecorrea91.github.io/agendabarber/)

La demo funciona sin servidor: guarda las citas solo en tu navegador, con datos inventados. No escribas datos reales.

![Página de inicio](docs/capturas/inicio.png)

| Reserva del cliente | Panel del negocio |
|---|---|
| <img src="docs/capturas/reserva.png" alt="Reserva en el celular" width="260"> | <img src="docs/capturas/panel.png" alt="Panel de administración" width="560"> |

> **Estado: en desarrollo.** La reserva y el panel funcionan. WhatsApp, correo y Google Calendar están simulados: no se envía ningún mensaje real.

## Funcionalidades

**Cliente**

- Elige servicio, barbero (o "cualquiera"), fecha y hora en cuatro pasos.
- Ve solo los horarios donde el servicio cabe completo.
- Debe aceptar la política de tratamiento de datos para agendar.
- Confirma, reagenda o cancela desde un enlace privado, respetando la antelación mínima.

**Negocio**

- Agenda diaria, con filtro por barbero.
- Gestión de citas, servicios, precios, barberos y horarios.
- Bloqueos de agenda y días festivos; los de Colombia se calculan automáticamente.
- Registro de asistencias e inasistencias.
- Bandeja para revisar los mensajes y reintentar los fallidos.

## Tecnología

| Capa | Herramientas |
|---|---|
| Aplicación | [Next.js 16](https://nextjs.org) (App Router y Server Actions), [React 19](https://react.dev), [TypeScript 5](https://www.typescriptlang.org) |
| Estilos | [Tailwind CSS 4](https://tailwindcss.com) |
| Base de datos | [PostgreSQL 18](https://www.postgresql.org) con [Prisma 7](https://www.prisma.io) |
| Validación | [Zod 4](https://zod.dev) |
| Sesiones y enlaces | JWT firmados con [jose](https://github.com/panva/jose); contraseñas con scrypt |
| Fechas | [date-fns 4](https://date-fns.org) y `@date-fns/tz` |
| Pruebas unitarias y de integración | [Vitest 5](https://vitest.dev) |
| Pruebas de extremo a extremo | [Playwright](https://playwright.dev) y [Allure 3](https://allurereport.org) |
| Demo | [Vite 8](https://vite.dev), publicada en GitHub Pages |
| Integración continua | GitHub Actions |

## Cómo funciona

```mermaid
flowchart LR
  C[Cliente] --> A[Next.js]
  N[Negocio] --> A
  A --> D[(PostgreSQL)]
  D --> Q[Cola de mensajes]
  Q -.-> W[WhatsApp y correo: simulados]
  A -.-> G[Google Calendar: simulado]
```

- **Sin citas cruzadas.** Una restricción de exclusión en PostgreSQL impide que un barbero tenga dos citas al mismo tiempo, aunque dos personas reserven a la vez. Una prueba lo verifica con cinco reservas simultáneas.
- **Disponibilidad calculada.** Los horarios libres se obtienen de la jornada del barbero, menos sus citas, los bloqueos y los festivos.
- **Enlaces que se renuevan.** Al reagendar o cancelar una cita, su enlace anterior deja de funcionar.
- **Mensajes con reintentos.** Cada mensaje se guarda en una cola y se reintenta si falla.
- **Zona horaria.** La base guarda las fechas en UTC y la aplicación las muestra en hora de Bogotá.

## Instalación

Requiere [Node.js 22](https://nodejs.org) o superior. No necesita Docker: PostgreSQL se instala con npm.

```bash
git clone https://github.com/FECORREA91/agendabarber.git
cd agendabarber
npm install
npm run setup       # crea .env con un secreto propio
npm run db:start    # inicia PostgreSQL; deja esta terminal abierta
```

En otra terminal:

```bash
npm run db:deploy   # crea las tablas
npm run db:seed     # carga datos de ejemplo
npm run dev
```

| Página | Dirección |
|---|---|
| Inicio | http://localhost:3000 |
| Reservar | http://localhost:3000/reservar |
| Panel | http://localhost:3000/admin |

`npm run setup` muestra el usuario y la contraseña iniciales del panel. **Son públicos y solo sirven para desarrollo local.** Para cambiar la contraseña, ejecuta el siguiente comando y pega el resultado en `ADMIN_PASSWORD_HASH`, dentro de `.env`:

```bash
npm run admin:hash -- "nueva-contraseña"
```

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia la aplicación en modo desarrollo |
| `npm run build` y `npm start` | Compila e inicia en modo producción |
| `npm test` | Pruebas unitarias y de integración; requiere `npm run db:start` |
| `npm run typecheck` y `npm run lint` | Revisión de tipos y de estilo |
| `npm run demo:dev` y `npm run demo:build` | Inicia o compila la demo, sin base de datos |
| `npm run db:migrate` | Crea una migración tras cambiar el esquema |
| `npm run db:studio` | Abre el explorador de la base de datos |
| `npm run db:reset` | **Borra todos los datos** y vuelve a crear la base |

Pruebas de extremo a extremo:

```bash
cd e2e
cp .env.example .env
npm ci
npx playwright install
npm run test:smoke
npm run report
```

## Estructura

```text
app/            Páginas: inicio, reservar, cita y admin
components/     Componentes compartidos
lib/
  booking/        Reservas y disponibilidad
  domain/         Reglas de negocio, sin acceso a datos
  notifications/  Cola, plantillas y envío de mensajes
  integrations/   Conexión con calendarios
prisma/         Esquema, migraciones y datos de ejemplo
scripts/        Base de datos local y configuración inicial
demo/           Versión para GitHub Pages, con las pantallas de la app
e2e/            Pruebas con Playwright
```

Los colores de la interfaz se definen en `app/globals.css`.

## Hoja de ruta

- [x] Reserva en línea y panel administrativo
- [ ] Envío automático de recordatorios
- [ ] WhatsApp y correo reales
- [ ] Sincronización con Google Calendar
- [ ] Varios negocios, con datos separados
- [ ] Acceso para cada barbero
- [ ] Recordatorios para volver a los 8 o 15 días
- [ ] Historial de clientes y reportes

## Autoría

Desarrollado por **FCS Tech**.
