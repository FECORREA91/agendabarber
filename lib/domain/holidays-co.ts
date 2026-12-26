/** Festivos de Colombia (Ley 51 de 1983, "Ley Emiliani"). Fechas locales YYYY-MM-DD. */

export interface Holiday {
  date: string;
  name: string;
}

const iso = (d: Date): string => d.toISOString().slice(0, 10);
const utcDate = (y: number, m: number, d: number): Date => new Date(Date.UTC(y, m - 1, d));
const addDays = (d: Date, days: number): Date => new Date(d.getTime() + days * 86_400_000);

/** Siguiente lunes (o el mismo día si ya es lunes). */
function nextMonday(d: Date): Date {
  const offset = (8 - d.getUTCDay()) % 7;
  return addDays(d, offset);
}

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher). */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(utcDate(year, month, day));
}

const FIXED: ReadonlyArray<readonly [number, number, string]> = [
  [1, 1, "Año Nuevo"],
  [5, 1, "Día del Trabajo"],
  [7, 20, "Día de la Independencia"],
  [8, 7, "Batalla de Boyacá"],
  [12, 8, "Inmaculada Concepción"],
  [12, 25, "Navidad"],
];

const MOVABLE: ReadonlyArray<readonly [number, number, string]> = [
  [1, 6, "Reyes Magos"],
  [3, 19, "San José"],
  [6, 29, "San Pedro y San Pablo"],
  [8, 15, "Asunción de la Virgen"],
  [10, 12, "Día de la Raza"],
  [11, 1, "Todos los Santos"],
  [11, 11, "Independencia de Cartagena"],
];

const cache = new Map<number, Holiday[]>();

export function colombianHolidays(year: number): Holiday[] {
  const cached = cache.get(year);
  if (cached) return cached;

  const easter = new Date(`${easterSunday(year)}T00:00:00Z`);
  const holidays: Holiday[] = [
    ...FIXED.map(([m, d, name]) => ({ date: iso(utcDate(year, m, d)), name })),
    ...MOVABLE.map(([m, d, name]) => ({ date: iso(nextMonday(utcDate(year, m, d))), name })),
    { date: iso(addDays(easter, -3)), name: "Jueves Santo" },
    { date: iso(addDays(easter, -2)), name: "Viernes Santo" },
    { date: iso(nextMonday(addDays(easter, 39))), name: "Ascensión del Señor" },
    { date: iso(nextMonday(addDays(easter, 60))), name: "Corpus Christi" },
    { date: iso(nextMonday(addDays(easter, 68))), name: "Sagrado Corazón" },
  ].sort((a, b) => a.date.localeCompare(b.date));

  cache.set(year, holidays);
  return holidays;
}

export function isColombianHoliday(date: string): boolean {
  return colombianHolidays(Number(date.slice(0, 4))).some((h) => h.date === date);
}
