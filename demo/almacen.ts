import { computeSlots, overlaps, type MinuteRange } from "@/lib/domain/availability";
import { isColombianHoliday } from "@/lib/domain/holidays-co";
import { isActiveStatus, type Estado } from "@/lib/domain/policy";
import { ANY_BARBER } from "@/lib/domain/schemas";
import { addDaysLocal, localToUtc, toLocalDate, weekdayOf } from "@/lib/domain/time";

/** Datos de la demo: viven solo en el navegador de quien la visita. */
export const NEGOCIO = {
  direccion: "Dirección de ejemplo",
  telefono: "Teléfono de ejemplo",
  zonaHoraria: "America/Bogota",
  intervaloMin: 30,
  antelacionMinReservaMin: 60,
  antelacionCancelarMin: 120,
  diasMaxReserva: 30,
} as const;

export const SERVICIOS = [
  { id: "srv-corte", nombre: "Corte de cabello", descripcion: "Corte clásico o moderno, incluye lavado.", duracionMin: 30, precio: 25000 },
  { id: "srv-barba", nombre: "Arreglo de barba", descripcion: "Perfilado con navaja y toalla caliente.", duracionMin: 30, precio: 18000 },
  { id: "srv-combo", nombre: "Corte + barba", descripcion: "El combo completo.", duracionMin: 60, precio: 38000 },
  { id: "srv-cejas", nombre: "Cejas", descripcion: "Perfilado de cejas.", duracionMin: 15, precio: 8000 },
];

interface Barbero {
  id: string;
  nombre: string;
  servicioIds: string[];
  jornada: (dia: number) => MinuteRange[];
}

const r = (desde: number, hasta: number): MinuteRange => ({ startMin: desde * 60, endMin: hasta * 60 });

export const BARBEROS: Barbero[] = [
  {
    id: "bar-andres",
    nombre: "Andrés",
    servicioIds: ["srv-corte", "srv-barba", "srv-combo", "srv-cejas"],
    jornada: (d) => (d === 0 ? [] : d === 6 ? [r(8, 14)] : [r(9, 12), r(13, 19)]),
  },
  {
    id: "bar-camilo",
    nombre: "Camilo",
    servicioIds: ["srv-corte", "srv-combo"],
    jornada: (d) => (d === 0 || d === 1 ? [] : d === 6 ? [r(9, 17)] : [r(10, 13), r(14, 20)]),
  },
  {
    id: "bar-julian",
    nombre: "Julián",
    servicioIds: ["srv-barba", "srv-cejas", "srv-corte"],
    jornada: (d) => ([1, 3, 5, 6].includes(d) ? [r(9, 17)] : []),
  },
];

export interface Cita {
  id: string;
  servicioId: string;
  barberoId: string;
  /** ISO UTC. */
  inicio: string;
  fin: string;
  estado: Estado;
  cliente: string;
}

interface Datos {
  citas: Cita[];
  /** Fechas a las que ya se les agregaron citas de ejemplo. */
  dias: string[];
}

const CLAVE = "agendabarber-demo-v1";
const DIAS_CON_EJEMPLOS = 7;
const NOMBRES = ["Laura M.", "Carlos R.", "Diana P.", "Felipe G.", "Sofía T.", "Mateo L.", "Valeria C."];
const TZ = NEGOCIO.zonaHoraria;

/** Respaldo en memoria, por si el navegador bloquea localStorage. */
let memoria: Datos | null = null;

function leer(): Datos {
  if (memoria) return memoria;
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as Datos | null;
    if (datos && Array.isArray(datos.citas) && Array.isArray(datos.dias)) return datos;
  } catch {
    // Datos dañados o almacenamiento bloqueado: se empieza de nuevo.
  }
  return { citas: [], dias: [] };
}

function guardar(datos: Datos): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
    memoria = null;
  } catch {
    memoria = datos;
  }
}

export const hoy = (): string => toLocalDate(new Date(), TZ);

function ejemplosDe(fecha: string): Cita[] {
  if (isColombianHoliday(fecha)) return [];
  const semilla = Number(fecha.slice(8));
  return BARBEROS.flatMap((b, bi) =>
    b.jornada(weekdayOf(fecha)).flatMap((rango, ri) => {
      const citas: Cita[] = [];
      for (let min = rango.startMin; min + 60 <= rango.endMin; min += 60) {
        const n = semilla + bi * 5 + ri + min / 60;
        if (n % 3 !== 0) continue;
        const servicioId = b.servicioIds[n % b.servicioIds.length]!;
        const duracion = SERVICIOS.find((s) => s.id === servicioId)!.duracionMin;
        const inicio = localToUtc(fecha, min, TZ);
        citas.push({
          id: `ejemplo-${fecha}-${b.id}-${min}`,
          servicioId,
          barberoId: b.id,
          inicio: inicio.toISOString(),
          fin: new Date(inicio.getTime() + duracion * 60_000).toISOString(),
          estado: n % 2 === 0 ? "CONFIRMADA" : "PENDIENTE",
          cliente: NOMBRES[n % NOMBRES.length]!,
        });
      }
      return citas;
    }),
  );
}

/** Llena la próxima semana con citas inventadas, para que la agenda no se vea vacía. */
export function prepararEjemplos(): void {
  const datos = leer();
  const nuevas = Array.from({ length: DIAS_CON_EJEMPLOS }, (_, i) => addDaysLocal(hoy(), i)).filter(
    (f) => !datos.dias.includes(f),
  );
  if (nuevas.length === 0) return;
  const ejemplos = nuevas.flatMap(ejemplosDe).filter((e) => !datos.citas.some((c) => chocan(c, e)));
  guardar({ citas: [...datos.citas, ...ejemplos], dias: [...datos.dias, ...nuevas] });
}

export function reiniciar(): void {
  guardar({ citas: [], dias: [] });
  prepararEjemplos();
}

const intervalo = (c: Pick<Cita, "inicio" | "fin">) => ({ start: new Date(c.inicio), end: new Date(c.fin) });
const chocan = (a: Cita, b: Cita): boolean =>
  a.barberoId === b.barberoId && isActiveStatus(a.estado) && overlaps(intervalo(a), intervalo(b));

export const buscarCita = (id: string): Cita | undefined => leer().citas.find((c) => c.id === id);

export function citasDelDia(fecha: string): Cita[] {
  return leer()
    .citas.filter((c) => toLocalDate(new Date(c.inicio), TZ) === fecha)
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export function horarios(servicioId: string, barberoId: string, fecha: string): { inicio: string; barberoIds: string[] }[] {
  const servicio = SERVICIOS.find((s) => s.id === servicioId);
  if (!servicio || isColombianHoliday(fecha)) return [];
  const { citas } = leer();
  const porInicio = new Map<string, string[]>();
  for (const b of BARBEROS) {
    if (!b.servicioIds.includes(servicioId) || (barberoId !== ANY_BARBER && b.id !== barberoId)) continue;
    const libres = computeSlots({
      date: fecha,
      timeZone: TZ,
      durationMin: servicio.duracionMin,
      stepMin: NEGOCIO.intervaloMin,
      workingRanges: b.jornada(weekdayOf(fecha)),
      busy: citas.filter((c) => c.barberoId === b.id && isActiveStatus(c.estado)).map(intervalo),
      now: new Date(),
      minLeadMin: NEGOCIO.antelacionMinReservaMin,
    });
    for (const s of libres) porInicio.set(s.toISOString(), [...(porInicio.get(s.toISOString()) ?? []), b.id]);
  }
  return [...porInicio].sort(([a], [b]) => a.localeCompare(b)).map(([inicio, barberoIds]) => ({ inicio, barberoIds }));
}

/** Vuelve a comprobar que el horario siga libre. Devuelve el barbero y la hora final, o null. */
function ubicar(servicioId: string, barberoId: string, inicio: Date): Pick<Cita, "barberoId" | "inicio" | "fin"> | null {
  const servicio = SERVICIOS.find((s) => s.id === servicioId);
  const libre = horarios(servicioId, barberoId, toLocalDate(inicio, TZ)).find((h) => h.inicio === inicio.toISOString());
  if (!servicio || !libre) return null;
  return {
    barberoId: libre.barberoIds[0]!,
    inicio: inicio.toISOString(),
    fin: new Date(inicio.getTime() + servicio.duracionMin * 60_000).toISOString(),
  };
}

export function crearCita(d: { servicioId: string; barberoId: string; inicio: Date; cliente: string }): Cita | null {
  const lugar = ubicar(d.servicioId, d.barberoId, d.inicio);
  if (!lugar) return null;
  const azar = crypto.getRandomValues(new Uint32Array(2));
  const cita: Cita = { id: `c${azar[0]}${azar[1]}`, servicioId: d.servicioId, estado: "PENDIENTE", cliente: d.cliente, ...lugar };
  const datos = leer();
  guardar({ ...datos, citas: [...datos.citas, cita] });
  return cita;
}

function actualizar(id: string, cambios: Partial<Cita>): void {
  const datos = leer();
  guardar({ ...datos, citas: datos.citas.map((c) => (c.id === id ? { ...c, ...cambios } : c)) });
}

export const cambiarEstado = (id: string, estado: Estado): void => actualizar(id, { estado });

export function moverCita(cita: Cita, barberoId: string, inicio: Date): boolean {
  const lugar = ubicar(cita.servicioId, barberoId, inicio);
  if (!lugar) return false;
  actualizar(cita.id, { ...lugar, estado: "PENDIENTE" });
  return true;
}
