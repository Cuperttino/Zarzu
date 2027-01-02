// La Hora Zarzu: una vez al día, a una hora sorpresa entre las 11:00 y las 20:00, cada grupo tiene 60 minutos para rezar.
// Aquí están las reglas, sin base de datos (la guarda server/groups.ts en una sola clave por grupo, aparte de todo lo demás).
import { randomInt } from 'node:crypto';

export const DESDE = 11, HASTA = 20, DURA = 60 * 60 * 1000;
const DIA = 86400000;
/** Todo lo de la Hora Zarzu de un grupo, tal como está guardado: campo → texto. */
export type Mas = Record<string, string>;
/** Una Hora Zarzu que ya ha empezado. `s`: inicio. `p`: día de la anterior. `e`: a quiénes se espera. `x`: final, si no son 60 minutos (solo en la prueba). */
export interface Go { s: number; p: string | null; e: string[]; x?: number }
/** Fidelidad de una persona. `l`: última a la que llegó. `f`: primera de la racha. `s`: racha. `n`: total. `b`: mejor racha. */
export interface Fiel { l: string; f: string; s: number; n: number; b: number }

const obj = <T,>(v: string | undefined): T | null => { try { return v ? JSON.parse(v) as T : null; } catch { return null; } };
export const prevDay = (day: string, n = 1) => new Date(Date.parse(`${day}T12:00:00Z`) - n * DIA).toISOString().slice(0, 10);
/** Milisegundos de una hora de España en un día dado, también en los cambios de hora. */
export function madridMs(day: string, h: number): number {
  const guess = Date.parse(`${day}T${String(h).padStart(2, '0')}:00:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  return guess - (Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - guess);
}
/** Cuándo empezará hoy: un segundo cualquiera, para que acabe siempre antes de las 20:00. 0 si hoy ya no da tiempo. */
export function pick(day: string, now: number): number {
  const a = Math.max(madridMs(day, DESDE), now), b = madridMs(day, HASTA) - DURA;
  return a >= b ? 0 : a + randomInt(Math.floor((b - a) / 1000) + 1) * 1000;
}
export const goOf = (mas: Mas, day: string) => obj<Go>(mas[`go:${day}`]);
export const endOf = (g: Go) => g.x ?? g.s + DURA;
export const daysOf = (mas: Mas) => Object.keys(mas).filter((k) => k.startsWith('go:')).map((k) => k.slice(3)).sort().reverse();
/** Horas Zarzu a las que se puede faltar seguidas sin perder la aureola. A la siguiente, se apaga. */
export const AGUANTA = 1;
/** Días que no cuentan como falta: el 29 de diciembre las alarmas fallaron y el aviso llegó tarde. */
export const PERDON = new Set(['2026-12-29']);
/** Cuántas Horas Zarzu hubo entre dos días, sin contar ninguno de los dos. */
export const faltas = (mas: Mas, desde: string, hasta: string) => daysOf(mas).filter((d) => d > desde && d < hasta && !PERDON.has(d)).length;
/** La fidelidad de alguien. Mira hacia atrás en las asistencias guardadas (diez días): si la racha se cortó por una sola falta, o llegó tarde
 *  algo rezado sin conexión, se vuelve a unir. Así recuperan la suya quienes la perdieron cuando bastaba una falta. */
export function fielOf(mas: Mas, id: string): Fiel | null {
  const st = obj<Fiel>(mas[`st:${id}`]); if (!st) return null;
  let { f, s } = st;
  for (const d of daysOf(mas)) if (d < f && mas[`a:${d}:${id}`]) { if (faltas(mas, d, f) > AGUANTA) break; f = d; s++; }
  return { ...st, f, s, b: Math.max(st.b, s) };
}
export const hereOf = (mas: Mas, day: string): Record<string, string> => Object.fromEntries(Object.entries(mas).filter(([k]) => k.startsWith(`a:${day}:`)).map(([k, v]) => [k.slice(day.length + 3), v]));
/** Días en los que se ha pedido una hora concreta en vez de la sorpresa: [hora, minutos] de España. */
const FIJAS: Record<string, [number, number]> = { '2026-12-28': [12, 35], '2026-12-31': [11, 0], '2027-01-02': [14, 30] };
export const fija = (day: string) => (FIJAS[day] ? madridMs(day, FIJAS[day][0]) + FIJAS[day][1] * 60000 : 0);
/** ¿Toca empezar ya? Si el despertador llega tarde, empieza al llegar; a partir de las 19:00 cuenta como si hubiera sido a en punto. */
export function due(mas: Mas, day: string, now: number): number {
  const at = fija(day) || Number(mas[`at:${day}`] ?? 0), end = madridMs(day, HASTA);
  return !at || mas[`go:${day}`] || now < at || now >= end ? 0 : Math.min(now, end - DURA);
}
/** Se espera a quien ha rezado con el grupo en la última semana: así alguien que ya no entra no deja a los demás sin sobre dorado. */
export const expected = (members: { id: string; lastAt: string | null }[], now: number) => members.filter((m) => m.lastAt && Date.parse(m.lastAt) > now - 7 * DIA).map((m) => m.id);
export const golden = (mas: Mas, day: string, alive: (id: string) => boolean): boolean => {
  if (mas[`gold:${day}`]) return true;
  const g = goOf(mas, day), here = hereOf(mas, day), e = (g?.e ?? []).filter(alive);
  return e.length >= 2 && e.every((id) => here[id]);
};
/** Suma una asistencia. La racha cuenta Horas Zarzu, no días: si un día no hubo, no se pierde. Tampoco por faltar a una; por faltar a dos seguidas, sí. */
export function attend(st: Fiel | null, day: string, mas: Mas): Fiel {
  if (!st) return { l: day, f: day, s: 1, n: 1, b: 1 };
  if (st.l === day) return st;
  // Rezado sin conexión y enviado más tarde: si cae dentro de la racha, la alarga (y si cae justo antes, ya la ha unido fielOf).
  if (day < st.l) { const s = st.s + (day > st.f ? 1 : 0); return { ...st, s, n: st.n + 1, b: Math.max(st.b, s) }; }
  const sigue = faltas(mas, st.l, day) <= AGUANTA, s = sigue ? st.s + 1 : 1; return { l: day, f: sigue ? st.f : day, s, n: st.n + 1, b: Math.max(st.b, s) };
}
/** Lo que ya no hace falta guardar: detalles de hace más de diez días (las rachas y los totales no se tocan nunca). */
export function stale(mas: Mas, today: string): string[] {
  const old = prevDay(today, 10), last = daysOf(mas)[0];
  return Object.keys(mas).filter((k) => {
    const day = /^(?:at|go|gold|a):(\d{4}-\d{2}-\d{2})/.exec(k)?.[1]; return !!day && day < old && day !== last;
  });
}

/** Lo que ve `me`. La hora a la que va a empezar no sale nunca de aquí: es una sorpresa. */
export function view(mas: Mas, me: string, today: string, now: number, ids: string[]) {
  const alive = (id: string) => ids.includes(id), days = daysOf(mas).filter((d) => d <= today);
  const one = (d: string | undefined) => { const g = d ? goOf(mas, d) : null; return g ? { day: d!, start: g.s, end: endOf(g), here: Object.fromEntries(Object.entries(hereOf(mas, d!)).filter(([id]) => alive(id))), expected: g.e.filter(alive), gold: golden(mas, d!, alive) } : null; };
  return {
    // `no`: hoy ya no habrá. El margen de horas tampoco se cuenta.
    today, now, no: !mas[`go:${today}`] && (mas[`at:${today}`] === '0' || now >= madridMs(today, HASTA)), last: one(days[0]), prev: one(days[1]),
    // `m`: a cuántas ha faltado seguidas, sin contar la última de todas (que puede estar en marcha).
    st: Object.fromEntries(ids.map((id) => [id, fielOf(mas, id)]).filter((x): x is [string, Fiel] => !!x[1]).map(([id, s]) => [id, { last: s.l, s: s.s, n: s.n, b: s.b, m: days[0] ? faltas(mas, s.l, days[0]) : 0 }])),
    // Sobres que te corresponden: uno por cada Hora Zarzu a la que llegaste y otro dorado si llegasteis todos. Se pueden abrir durante una semana.
    sobres: days.filter((d) => d >= prevDay(today, 7) && mas[`a:${d}:${me}`]).map((d) => ({ day: d, start: goOf(mas, d)?.s ?? 0, gold: golden(mas, d, alive) })),
    quiet: mas[`nq:${me}`] === '1',
  };
}
export type HoraView = ReturnType<typeof view>;

// ---------- lo que dice el aviso ----------
/** El texto del aviso, distinto según cómo le vaya a cada uno. `m`: a cuántas ha faltado seguidas. `end`: «18:42». */
export function aviso(group: string, st: Fiel | null, m: number, end: string): { title: string; body: string } {
  const title = `🕯️ ¡Hora Zarzu en ${group}!`, up: Record<number, string> = { 2: 'tu aureola se llena de destellos', 6: 'a tu aureola le salen rayos', 29: 'tu aureola se ilumina entera' };
  if (!st) return { title, body: `Tu grupo tiene una hora para rezar. Basta un avemaría: enciendes tu aureola y abres un sobre con un santo. Hasta las ${end}.` };
  if (m > AGUANTA) return { title, body: `Hoy puedes volver a encender tu aureola. Reza lo que quieras, aunque sea un minuto, y abre tu sobre. Hasta las ${end}.` };
  if (m) return { title, body: `A la última no llegaste, y si faltas a esta tu aureola se apaga. Basta un avemaría antes de las ${end}.` };
  if (up[st.s]) return { title, body: `Si llegas hoy, ${up[st.s]}. Solo tienes que rezar un momento antes de las ${end}.` };
  return { title, body: `${st.s === 1 ? 'Tu aureola está encendida' : `Llevas ${st.s} seguidas`}. Reza un momento y que no se apague${st.s === 1 ? '' : ' tu aureola'}. Tu sobre te espera hasta las ${end}.` };
}

// ---------- la racha de Zarzu de cada persona ----------
/** `n` días seguidos hasta el día `d`. La calcula el móvil de cada uno, que es donde está su historial. */
export interface Racha { n: number; d: string }
/** Junta lo que ya se sabía con lo que manda un móvil. Un segundo móvil con menos historial nunca puede bajar la racha buena. */
export function mergeRacha(old: Racha | null, neu: Racha): Racha {
  if (!old || neu.d > old.d) return old && prevDay(neu.d) === old.d ? { d: neu.d, n: Math.max(neu.n, old.n + 1) } : neu;
  return neu.d === old.d ? { d: old.d, n: Math.max(old.n, neu.n) } : old;
}
export function readRacha(v: unknown, today: string): Racha | null {
  const r = v as { n?: unknown; d?: unknown } | null; if (!r || typeof r !== 'object') return null;
  const n = Math.floor(Number(r.n)), d = String(r.d); return n > 0 && n < 20000 && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= prevDay(today, -1) && d >= prevDay(today, 2) ? { n, d } : null;
}
/** La racha de hoy: sigue viva si el último día fue hoy o ayer. */
export const rachaNow = (v: string | undefined, today: string) => { const r = obj<Racha>(v); return r && r.d >= prevDay(today) ? r.n : 0; };
