// Une los datos de este dispositivo con los de la nube sin perder nada de ninguno.
// - Ajustes y datos sueltos: gana el cambio más reciente (marca de tiempo por apartado).
// - Listas (favoritos, historial, versículos, «Dios te habla»): se juntan; los favoritos quitados
//   dejan una marca para que no reaparezcan.
// - Diario: por día gana la versión editada más tarde; una entrada borrada queda con texto vacío.
import type { State } from './store.ts';

export const SCALARS = ['name', 'settings', 'place', 'lastRead', 'rosary', 'parish', 'misa', 'mySaint', 'novena', 'corona', 'plan', 'newsSeen', 'avatar'] as const;
export type Scalar = (typeof SCALARS)[number];
export type Doc = Pick<State, Scalar | 'favorites' | 'favGone' | 'verses' | 'godSpeaks' | 'badgesSeen' | 'activity' | 'journal' | 'examenes' | 'pasaporte' | 'grupos' | 'gruposGone' | 'album' | 'rev'>;

export const favKey = (f: { kind: string; id: string }) => `${f.kind}:${f.id}`;
const actKey = (a: { kind: string; ref: string; day: string }) => `${a.kind}:${a.ref}:${a.day}`;
const byDayDesc = (a: { day: string }, b: { day: string }) => b.day.localeCompare(a.day);

export function toDoc(s: State): Doc {
  const d = {} as Doc;
  for (const k of [...SCALARS, 'favorites', 'favGone', 'verses', 'godSpeaks', 'badgesSeen', 'activity', 'journal', 'examenes', 'pasaporte', 'grupos', 'gruposGone', 'album', 'rev'] as const) (d as Record<string, unknown>)[k] = s[k];
  return d;
}

export function mergeDocs(local: Doc, remote: Partial<Doc>): Doc {
  const out: Doc = { ...local, rev: { ...(local.rev ?? {}) } };
  const rRev = remote.rev ?? {};
  for (const k of SCALARS) {
    if (!(k in remote)) continue;
    if ((rRev[k] ?? 0) > (out.rev[k] ?? 0)) { (out as Record<string, unknown>)[k] = remote[k]; out.rev[k] = rRev[k]; }
  }
  const gone: Record<string, number> = { ...(local.favGone ?? {}) };
  for (const [k, t] of Object.entries(remote.favGone ?? {})) gone[k] = Math.max(gone[k] ?? 0, t);
  out.favGone = gone;
  const favs = new Map<string, State['favorites'][number]>();
  for (const f of [...(remote.favorites ?? []), ...(local.favorites ?? [])]) { const k = favKey(f), had = favs.get(k); if (!had || f.at > had.at) favs.set(k, f); }
  out.favorites = [...favs.values()].filter((f) => !(gone[favKey(f)] >= Date.parse(f.at))).sort((a, b) => b.at.localeCompare(a.at));
  // Versículo y tarjeta del día: si la nube ya tiene uno para ese día, se queda el de la nube (el mismo en todos los dispositivos).
  const days = <T extends { day: string }>(l: T[] = [], r: T[] = []) => { const m = new Map<string, T>(); for (const x of l) m.set(x.day, x); for (const x of r) m.set(x.day, x); return [...m.values()].sort(byDayDesc); };
  out.verses = days(local.verses, remote.verses);
  out.godSpeaks = days(local.godSpeaks, remote.godSpeaks).slice(0, 120);
  const acts = new Map<string, State['activity'][number]>();
  for (const a of [...(local.activity ?? []), ...(remote.activity ?? [])]) if (!acts.has(actKey(a))) acts.set(actKey(a), a);
  out.activity = [...acts.values()].sort(byDayDesc).slice(0, 3000);
  const j = { ...(local.journal ?? {}) };
  for (const [day, e] of Object.entries(remote.journal ?? {})) if (!j[day] || e.updated > j[day].updated) j[day] = e;
  out.journal = j;
  const x = { ...(local.examenes ?? {}) };
  for (const [id, e] of Object.entries(remote.examenes ?? {})) if (!x[id] || e.updated > x[id].updated) x[id] = e;
  out.examenes = x;
  // Pasaporte: por visita gana el cambio más reciente (un sello quitado queda marcado para que no vuelva).
  const ps = { ...(local.pasaporte ?? {}) };
  for (const [id, v] of Object.entries(remote.pasaporte ?? {})) if (!ps[id] || v.updated > ps[id].updated) ps[id] = v;
  out.pasaporte = ps;
  // Plan de lectura: si es el mismo plan en los dos lados, se juntan los capítulos leídos.
  const lp = local.plan, rp = remote.plan;
  if (lp && rp && lp.start === rp.start && out.plan) out.plan = { ...out.plan, read: { ...rp.read, ...lp.read } };
  const g = mergeGroups(local, remote); out.grupos = g.grupos; out.gruposGone = g.gruposGone;
  // Álbum de santos: se juntan los sobres abiertos en todos los dispositivos. Si uno se abrió en dos a la vez, vale el mismo cromo en todos.
  const alb = { ...(local.album ?? {}) }; for (const [k, v] of Object.entries(remote.album ?? {})) if (!alb[k] || v < alb[k]) alb[k] = v;
  out.album = Object.fromEntries(Object.entries(alb).sort(([a], [b]) => a.localeCompare(b)));
  out.badgesSeen = local.badgesSeen || remote.badgesSeen ? [...new Set([...(local.badgesSeen ?? []), ...(remote.badgesSeen ?? [])])] : null;
  return out;
}

/** Grupos de oración: se juntan los de todos los dispositivos, grupo a grupo.
 *  Si saliste de uno en otro dispositivo, no vuelve (salvo que hayas vuelto a entrar después).
 *  Si entraste al mismo grupo desde dos dispositivos antes de sincronizar, se queda la primera entrada
 *  (la misma en todos), para que no aparezcas dos veces. */
export function mergeGroups(local: Partial<Doc>, remote: Partial<Doc>): Pick<Doc, 'grupos' | 'gruposGone'> {
  const gone: Record<string, number> = { ...(local.gruposGone ?? {}) };
  for (const [c, t] of Object.entries(remote.gruposGone ?? {})) gone[c] = Math.max(gone[c] ?? 0, t);
  const first = (a: State['grupos'][number], b: State['grupos'][number]) => ((a.at ?? 0) - (b.at ?? 0)) || a.member.localeCompare(b.member);
  const by = new Map<string, State['grupos'][number]>();
  for (const g of [...(local.grupos ?? []), ...(remote.grupos ?? [])]) { const had = by.get(g.code); if (!had || first(g, had) < 0) by.set(g.code, g); }
  const grupos = [...by.values()].filter((g) => !((gone[g.code] ?? 0) >= (g.at ?? 0))).sort(first);
  return { grupos, gruposGone: gone };
}

/** Historial agrupado por año, para que ningún valor guardado en la nube pase del límite de Puter. */
export function activityByYear(a: State['activity']): Record<string, State['activity']> {
  const out: Record<string, State['activity']> = {};
  for (const x of a) (out[x.day.slice(0, 4)] ??= []).push(x);
  return out;
}
