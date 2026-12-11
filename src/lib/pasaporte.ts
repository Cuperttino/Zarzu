// Pasaporte de iglesias: el usuario sella una iglesia cuando dice que ha estado allí (nunca se sella solo).
import { getState, setState, type Visit } from './store.ts';
import { hash } from './verses.ts';
import { today, type ISODate } from './dates.ts';

export type StampShape = 'circle' | 'rect' | 'oval' | 'octagon';
export type StampIcon = 'cross' | 'church' | 'chalice' | 'star';
export interface StampLook { shape: StampShape; icon: StampIcon; ink: string; tilt: number; seed: number }

const INKS = ['#b3202a', '#1f3fa8', '#5b2a86', '#1d6b45', '#8a4b14', '#0e6f82'];
const SHAPES: StampShape[] = ['circle', 'rect', 'oval', 'octagon'];
const ICONS: StampIcon[] = ['cross', 'church', 'chalice', 'star'];

/** Cada iglesia tiene siempre el mismo sello (forma, tinta y dibujo); cada visita lo estampa con una inclinación distinta. */
export function stampLook(churchId: string, visitId = churchId): StampLook {
  const h = hash(churchId), v = hash(visitId);
  return { shape: SHAPES[h % 4], icon: ICONS[(h >>> 3) % 4], ink: INKS[(h >>> 6) % INKS.length], tilt: ((v % 23) - 11), seed: v % 997 };
}

/** Nombre corto para el sello: sin «Parroquia de» ni «Iglesia de» delante de la advocación. */
export function shortName(name: string): string {
  let n = name.trim().replace(/\s+/g, ' ');
  n = n.replace(/^(parroquia|iglesia parroquial|iglesia)\s+(de\s+(la\s+|los\s+|las\s+)?|del\s+)?(?=(san|santa|santo|santos|santas|santísimo|santísima|nuestra|ntra|el|la|los|las|sagrado|sagrada|inmaculada|cristo|maría|virgen|asunción|encarnación|natividad|purísima|divino|divina)\b)/iu, '');
  n = n.replace(/\bNuestra Señora\b/giu, 'N.ª S.ª').replace(/\bNtra\.? Sra\.?/giu, 'N.ª S.ª');
  return n;
}

/** Parte un texto en dos líneas equilibradas de como mucho `max` letras cada una. */
export function twoLines(text: string, max = 17): string[] {
  const words = text.split(' ');
  if (text.length <= max) return [text];
  let best: string[] = [text], score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), s = Math.max(a.length, b.length);
    if (s < score) { score = s; best = [a, b]; }
  }
  return best.map((l) => (l.length > max + 2 ? `${l.slice(0, max).trimEnd()}…` : l));
}

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
export const stampDate = (d: ISODate) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

/** Visitas vigentes, de la más antigua a la más reciente (el pasaporte se va llenando hacia delante). */
export const visitsOf = (p: Record<string, Visit>): Visit[] => Object.values(p).filter((v) => !v.removed).sort((a, b) => a.date.localeCompare(b.date) || a.updated.localeCompare(b.updated));

export const stampedOn = (churchId: string, date: ISODate, p = getState().pasaporte ?? {}) => Object.values(p).some((v) => !v.removed && v.church.id === churchId && v.date === date);

export function addVisit(church: Visit['church'], date: ISODate = today()): Visit | null {
  if (stampedOn(church.id, date)) return null;
  const v: Visit = { id: `${church.id}.${date}.${Math.random().toString(36).slice(2, 7)}`, church, date, updated: new Date().toISOString() };
  setState({ pasaporte: { ...(getState().pasaporte ?? {}), [v.id]: v } });
  return v;
}

export function removeVisit(id: string) {
  const p = getState().pasaporte ?? {}, v = p[id];
  if (v) setState({ pasaporte: { ...p, [id]: { ...v, removed: true, updated: new Date().toISOString() } } });
}

export const PER_PAGE = 4;
