// Fechas del Adviento, la Navidad y la novena.
import { firstAdvent } from './calendar.ts';
import { diffDays, today, type ISODate } from './dates.ts';

export type Season = { mode: 'adviento'; week: 1 | 2 | 3 | 4; year: number } | { mode: 'navidad'; year: number } | null;
/** Adviento: del primer domingo al 24 de diciembre. Navidad: del 25 de diciembre a la Epifanía (6 de enero). */
export function adventSeason(d: ISODate = today()): Season {
  const y = +d.slice(0, 4), md = d.slice(5);
  if (md <= '01-06') return { mode: 'navidad', year: y - 1 };
  if (md >= '12-25') return { mode: 'navidad', year: y };
  const first = firstAdvent(y);
  if (d < first) return null;
  return { mode: 'adviento', week: Math.min(4, Math.floor(diffDays(d, first) / 7) + 1) as 1 | 2 | 3 | 4, year: y };
}
/** Día de la novena de Navidad (1 a 9) entre el 16 y el 24 de diciembre. */
export function novenaDay(d: ISODate = today()): number | null {
  const md = d.slice(5);
  return md >= '12-16' && md <= '12-24' ? +md.slice(3) - 15 : null;
}


/** Tema navideño automático: del 8 de diciembre (cuando se monta el belén) hasta el 6 de enero incluido.
 *  El 7 de enero a las 00:00 se quita solo. */
export function christmasThemeOn(now: Date = new Date()): boolean {
  const m = now.getMonth() + 1, d = now.getDate();
  return (m === 12 && d >= 8) || (m === 1 && d <= 6);
}
/** Cuánto avanzan los Reyes Magos hacia el portal: 0 el 8 de diciembre, 1 el 6 de enero. */
export function magiProgress(now: Date = new Date()): number {
  if (!christmasThemeOn(now)) return 0;
  const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const start = new Date(y, 11, 8).getTime(), end = new Date(y + 1, 0, 6).getTime();
  return Math.max(0, Math.min(1, (now.getTime() - start) / (end - start)));
}
/** Días que faltan para el 6 de enero (0 el mismo día). */
export function daysToEpiphany(now: Date = new Date()): number {
  const y = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((new Date(y, 0, 6).getTime() - a) / 86400000);
}
/** Rótulo del tema navideño sobre el título de cada apartado, según el día. */
export function christmasKicker(now: Date = new Date()): string {
  const m = now.getMonth() + 1, d = now.getDate();
  if (m === 12 && d < 24) { const n = 25 - d; return `Adviento · faltan ${n} días para Navidad`; }
  if (m === 12 && d === 24) return 'Nochebuena';
  if (m === 12 && d === 25) return 'Feliz Navidad';
  if (m === 1 && d === 1) return 'Santa María, Madre de Dios';
  if (m === 1 && d === 5) return 'Mañana es la Epifanía del Señor';
  if (m === 1 && d === 6) return 'Epifanía del Señor';
  return 'Tiempo de Navidad';
}
/** El Niño Jesús se pone en el pesebre en Nochebuena: del 25 de diciembre en adelante. */
export const babyInManger = (now: Date = new Date()) => (now.getMonth() === 11 && now.getDate() >= 25) || now.getMonth() === 0;
