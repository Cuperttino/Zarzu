// Lee horarios de apertura en formato OpenStreetMap ("Mo-Fr 10:00-13:00,17:00-20:00; Su off")
// o en castellano ("Lunes a viernes de 10:00 a 13:00 y de 17:00 a 20:00; Domingos cerrado").
// Igual que con las misas: si una parte no se entiende (temporadas, fechas, notas), devuelve null
// y la app enseña el texto tal cual. Nunca dice «abierto» a partir de un horario dudoso.
import { hhmm, parseDays } from './massTimes.ts';

/** Índice 0 = domingo. Cada tramo en minutos desde medianoche; el fin puede ser 1440. */
export type OpeningWeek = [number, number][][];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ALL = [0, 1, 2, 3, 4, 5, 6];

function parseRange(raw: string): [number, number] | null {
  const m = raw.replace(/^de\s+/, '').match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|–|\ba\b)\s*(\d{1,2})(?:[:.](\d{2}))?$/);
  if (!m) return null;
  const a = +m[1] * 60 + +(m[2] ?? 0), b = +m[3] * 60 + +(m[4] ?? 0);
  if (+m[1] > 24 || +m[3] > 24 || a > 1440 || b > 1440 || a === b) return null;
  return [a, b];
}

export function parseOpening(text: string | null | undefined): OpeningWeek | null {
  if (!text || text.length > 600) return null;
  const week: OpeningWeek = [[], [], [], [], [], [], []];
  if (/^\s*24\/7\s*$/.test(text)) return week.map(() => [[0, 1440]]);
  const rules = text.split(/\s*(?:;|\n|\|)\s*/).filter(Boolean);
  if (!rules.length) return null;
  const spill: [number, number][] = []; // tramos que pasan de medianoche: [día siguiente, minuto de cierre]
  let any = false;
  for (const rule of rules) {
    const r = norm(rule).replace(/\bh(oras)?\b/g, '').replace(/\s+/g, ' ').trim();
    if (/^ph off$/.test(r)) continue; // los festivos entre semana no se conocen
    const off = r.match(/^(.*?)\s*\b(off|closed|cerrad[oa]s?)$/);
    if (off) { const days = parseDays(off[1]); if (!days) return null; for (const d of days) week[d] = []; any = true; continue; }
    const allDay = r.match(/^(.*?)\s*\b(24\/7|00:00-24:00|todo el dia)$/);
    if (allDay) { const days = allDay[1] ? parseDays(allDay[1]) : ALL; if (!days) return null; for (const d of days) week[d] = [[0, 1440]]; any = true; continue; }
    const m = r.match(/^(.*?)((?:de )?\d{1,2}(?:[:.]\d{2})?\s*(?:-|–|\ba\b)\s*\d{1,2}.*)$/);
    if (!m) return null;
    const days = m[1].trim() ? parseDays(m[1].replace(/\s+de\s*$/, '')) : ALL;
    if (!days) return null;
    const ranges: [number, number][] = [];
    for (const part of m[2].split(/\s*(?:,|\by\b)\s*/).filter(Boolean)) {
      const x = parseRange(part.trim());
      if (!x) return null;
      ranges.push(x);
    }
    for (const d of days) {
      week[d] = ranges.map(([a, b]) => (b > a ? [a, b] : [a, 1440]) as [number, number]).sort((x, y) => x[0] - y[0]);
      for (const [a, b] of ranges) if (b < a && b > 0) spill.push([(d + 1) % 7, b]);
    }
    any = true;
  }
  for (const [d, b] of spill) week[d] = ([[0, b], ...week[d]] as [number, number][]).sort((x, y) => x[0] - y[0]);
  return any ? week : null;
}

export type OpeningStatus =
  | { state: 'always' }
  | { state: 'open'; until: Date }
  | { state: 'later'; at: Date }
  | { state: 'closed' };

const at = (now: Date, off: number, min: number) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off); d.setMinutes(min); return d; };

export function openingStatus(week: OpeningWeek, now = new Date()): OpeningStatus {
  if (week.every((d) => d.length === 1 && d[0][0] === 0 && d[0][1] === 1440)) return { state: 'always' };
  const nowMin = now.getHours() * 60 + now.getMinutes(), today = now.getDay();
  const open = week[today].find(([a, b]) => a <= nowMin && nowMin < b);
  if (open) {
    // Si cierra a medianoche y al día siguiente abre a las 0:00, sigue abierto.
    let off = 0, end = open[1];
    while (end === 1440 && off < 7) { const next = week[(today + off + 1) % 7].find(([a]) => a === 0); if (!next) break; off++; end = next[1]; }
    return { state: 'open', until: at(now, off, end) };
  }
  for (let off = 0; off <= 7; off++) {
    const next = week[(today + off) % 7].find(([a]) => off > 0 || a > nowMin);
    if (next) return { state: 'later', at: at(now, off, next[0]) };
  }
  return { state: 'closed' };
}

const DAY_NAME = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
/** Resumen para la ficha: "Lunes a viernes: 10:00–13:00, 17:00–20:00 · Domingo: Cerrado". */
export function openingRows(week: OpeningWeek): { days: string; times: string }[] {
  const rows: { from: number; to: number; key: string }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const key = week[d].map(([a, b]) => (a === 0 && b === 1440 ? 'Todo el día' : `${hhmm(a)}–${hhmm(b === 1440 ? 0 : b)}`)).join(', ') || 'Cerrado';
    const last = rows[rows.length - 1];
    if (last && last.key === key) last.to = d; else rows.push({ from: d, to: d, key });
  }
  return rows.map((r) => ({ days: r.from === r.to ? DAY_NAME[r.from] : `${DAY_NAME[r.from]} a ${DAY_NAME[r.to].toLowerCase()}`, times: r.key }));
}

/** Texto corto para la lista: "Cierra a las 13:00", "Abre a las 17:00", "Abre mañana a las 10:00". */
export function statusLabel(s: OpeningStatus, now = new Date()): string {
  if (s.state === 'always') return 'Abierto siempre';
  if (s.state === 'closed') return 'Cerrado esta semana';
  const d = s.state === 'open' ? s.until : s.at, t = hhmm(d.getHours() * 60 + d.getMinutes());
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);
  const when = days === 0 ? '' : days === 1 ? 'mañana ' : `el ${DAY_NAME[d.getDay()].toLowerCase()} `;
  return s.state === 'open' ? `Cierra ${when}a las ${t}` : `Abre ${when}a las ${t}`;
}

/** Ficha del templo en Google Maps, donde se ven sus horarios. No usa la API de Google: es un enlace. */
export const googleMapsUrl = (name: string, lat: number, lon: number) =>
  `https://www.google.com/maps/search/${encodeURIComponent(name)}/@${lat.toFixed(6)},${lon.toFixed(6)},18z`;
