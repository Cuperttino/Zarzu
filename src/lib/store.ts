/**
 * Estado del usuario. Funciona sin cuenta guardándolo en el dispositivo; con cuenta se sincroniza con Supabase
 * (primero se escribe aquí, luego se sube; al volver la conexión se reintenta lo pendiente).
 */
import { useSyncExternalStore } from 'react';
import { authAvailable, getSession, onAuth, rest } from './supabase.ts';
import { pruneCaches, store } from './local.ts';
import { today, type ISODate } from './dates.ts';
import { litDay } from './calendar.ts';
import { christmasThemeOn } from './advent.ts';
import { loadCatalog, pickVerse, type HistoryEntry, type Verse } from './verses.ts';

export interface Reminder { id: 'morning' | 'gospel' | 'evening'; time: string; enabled: boolean }
export interface Favorite { kind: 'verse' | 'prayer' | 'saint' | 'quote' | 'news' | 'place'; id: string; title: string; body?: string; link?: string; at: string }
export interface Activity { kind: 'reading' | 'gospel' | 'prayer' | 'rosary'; ref: string; label: string; day: ISODate }
export interface FavPlace { name: string; lat: number; lon: number }
/** La parroquia del usuario, tal como la identifica misas.org. */
export interface MyParish { id: number; name: string; town: string; lat: number; lon: number; url: string }
/** La misa a la que has dicho que vas: iglesia y hora local de España («AAAA-MM-DDTHH:MM»). */
export interface PlannedMass { church: MyParish & { address: string }; at: string }
export interface JournalEntry { text: string; updated: string }
/** Examen de conciencia guardado. Uno borrado queda con deleted para que no reaparezca desde otro dispositivo. */
export interface Examen { day: ISODate; items: string[]; note: string; confessed: boolean; updated: string; deleted?: boolean }

/** Temas de la app. Los ids antiguos (rosa, azul, lima, naranja, violeta) se conservan: quien ya eligió uno lo mantiene. Sus colores están en styles.css. */
export type Accent = 'rosa' | 'azul' | 'galilea' | 'violeta' | 'gaudete' | 'lima' | 'naranja' | 'pergamino' | 'vigilia';
export const ACCENTS: { id: Accent; label: string; detail: string }[] = [
  { id: 'rosa', label: 'Zarzu', detail: 'Granate y oro' }, { id: 'azul', label: 'Manto', detail: 'Azul de la Virgen' }, { id: 'galilea', label: 'Galilea', detail: 'Mar y arena' },
  { id: 'violeta', label: 'Nazareno', detail: 'Morado y oro' }, { id: 'gaudete', label: 'Gaudete', detail: 'Rosa de Adviento' }, { id: 'lima', label: 'Olivos', detail: 'Verde del huerto' },
  { id: 'naranja', label: 'Atardecer', detail: 'Naranja y tierra' }, { id: 'pergamino', label: 'Pergamino', detail: 'Papel antiguo' }, { id: 'vigilia', label: 'Vigilia', detail: 'Negro y candela' },
];

/** Pasaporte de iglesias: un sello por visita que el usuario declara (nunca automático). */
export interface Visit {
  id: string; date: ISODate; updated: string; removed?: boolean;
  church: { id: string; name: string; town: string; address?: string; lat: number; lon: number };
}
/** Un grupo de oración en el que estás: tu id de miembro y tu clave secreta (solo las conocen tus dispositivos y tu Puter).
 *  `at`: cuándo entraste (sirve para juntar los grupos de varios dispositivos). */
export interface GroupRef { code: string; name: string; member: string; secret: string; at?: number }
/** Plan para leer la Biblia entera: capítulos leídos («GEN.1») con el día en que se leyeron. */
export interface ReadingPlan { start: ISODate; end: ISODate; order: 'empezar' | 'biblia' | 'mixto'; mode: 'app' | 'papel'; read: Record<string, ISODate> }

export interface State {
  name: string; onboarded: boolean;
  settings: { theme: 'auto' | 'light' | 'dark'; readingScale: number; accent?: Accent; /** Decoración de Navidad: automática (8 dic – 6 ene) o desactivada. */ navidad?: 'auto' | 'off' };
  place: FavPlace | null;
  notifications: { enabled: boolean; reminders: Reminder[] };
  verses: HistoryEntry[]; favorites: Favorite[]; activity: Activity[];
  lastRead: { book: string; c: number } | null;
  rosary: Record<string, unknown> | null;
  /** Insignias que ya se han celebrado en este dispositivo; null hasta la primera vez. */
  badgesSeen: string[] | null;
  parish: MyParish | null;
  /** «Voy a esta misa»: la próxima que has elegido en el radar. */
  misa: PlannedMass | null;
  /** Tu santo: nombre y día (MM-DD). */
  mySaint: { name: string; date: string } | null;
  /** Diario espiritual: una entrada por día. Solo se guarda en este dispositivo. */
  journal: Record<ISODate, JournalEntry>;
  /** «Dios te habla»: la tarjeta sacada cada día (la más reciente primero). Solo en este dispositivo. */
  godSpeaks: { day: ISODate; id: string }[];
  /** Exámenes de conciencia que el usuario ha decidido guardar, por id. */
  examenes: Record<string, Examen>;
  /** Novena de Navidad: días rezados (1 a 9) por año. */
  novena: Record<string, number[]>;
  /** Corona de Adviento: semanas (1 a 4) cuya vela se ha encendido, por año. */
  corona: Record<string, number[]>;
  /** Pasaporte de iglesias: visitas por id. */
  pasaporte: Record<string, Visit>;
  /** Plan de lectura de la Biblia (o ninguno). */
  plan: ReadingPlan | null;
  /** Última versión de «Novedades de Zarzu» que ha visto el usuario (null: aún ninguna). */
  newsSeen: string | null;
  /** Tu avatar en los grupos: null si aún no has elegido, '' si prefieres la inicial. */
  avatar: string | null;
  /** Grupos de oración. */
  grupos: GroupRef[];
  /** Grupos de los que has salido, con la hora: así no vuelven al sincronizar con otro dispositivo. */
  gruposGone: Record<string, number>;
  /** Álbum de santos: qué cromo salió en cada sobre. Así se junta entre dispositivos sin perder ninguno. */
  album: Record<string, string>;
  /** El tour por la app está pendiente de mostrarse (usuario recién llegado). Solo en este dispositivo. */
  tourPending?: boolean;
  /** Cuándo cambió por última vez cada apartado sincronizable (para saber cuál gana entre dispositivos). */
  rev: Record<string, number>;
  /** Favoritos quitados y cuándo, para que no reaparezcan al sincronizar. */
  favGone: Record<string, number>;
}
const initial: State = {
  name: '', onboarded: false, settings: { theme: 'light', readingScale: 1 }, place: null,
  notifications: { enabled: false, reminders: [{ id: 'morning', time: '08:00', enabled: true }, { id: 'gospel', time: '08:30', enabled: false }, { id: 'evening', time: '22:00', enabled: false }] },
  verses: [], favorites: [], activity: [], lastRead: null, rosary: null, badgesSeen: null, parish: null, misa: null, mySaint: null, journal: {}, godSpeaks: [], examenes: {}, novena: {}, corona: {}, pasaporte: {}, plan: null, newsSeen: null, avatar: null, grupos: [], gruposGone: {}, album: {}, rev: {}, favGone: {},
};
const KEY = 'zarzu.v2';
const load = (): State => { try { return { ...initial, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return initial; } };
let state = load();
const subs = new Set<() => void>(), changes = new Set<() => void>();
const STAMPED = ['name', 'settings', 'place', 'lastRead', 'rosary', 'parish', 'misa', 'mySaint', 'novena', 'corona', 'plan', 'newsSeen', 'avatar'] as const;
function commit(next: Partial<State>, remote = false) {
  if (!remote) {
    let rev: State['rev'] | null = null;
    for (const k of STAMPED) if (k in next && JSON.stringify(next[k]) !== JSON.stringify(state[k])) (rev ??= { ...state.rev })[k] = Date.now();
    if (rev) next = { ...next, rev };
  }
  state = { ...state, ...next };
  store(KEY, JSON.stringify(state));
  applyTheme(); subs.forEach((f) => f());
  if (!remote) changes.forEach((f) => f());
}
/** Aviso de cualquier cambio, también los que llegan de la nube. */
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Aviso de cambios hechos en este dispositivo (para subirlos a la nube). */
export const onLocalChange = (f: () => void) => { changes.add(f); return () => { changes.delete(f); }; };
/** Aplica datos que llegan de la nube sin marcarlos como cambios nuevos. */
export const applyRemote = (next: Partial<State>) => commit(next, true);
export const getState = () => state;
export const setState = commit;
export function useStore<T>(sel: (s: State) => T): T { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state)); }

// A medianoche se vuelve a mirar el tema (así el navideño se quita solo el 7 de enero a las 00:00).
let midnight: ReturnType<typeof setTimeout> | undefined, visHooked = false;
function scheduleMidnight() {
  if (midnight !== undefined || typeof window === 'undefined') return;
  const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1);
  if (!visHooked) { visHooked = true; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { applyTheme(); subs.forEach((f) => f()); } }); }
  midnight = setTimeout(() => { midnight = undefined; applyTheme(); subs.forEach((f) => f()); }, next.getTime() - n.getTime());
}
/** La barra de estado del móvil toma el color de la banda de la pantalla en la que estás. */
let painted = '';
export function paintStatusBar() {
  const r = document.documentElement, k = [r.className.includes('dark'), r.dataset.accent, r.dataset.area, r.hasAttribute('data-navidad')].join();
  if (k === painted) return; painted = k;
  const c = document.createElement('i'); c.style.cssText = 'position:absolute;visibility:hidden;color:var(--band)'; document.documentElement.append(c);
  const color = getComputedStyle(c).color; c.remove(); if (color) document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
}
export function applyTheme() {
  const t = state.settings.theme;
  const host = document.documentElement.dataset.theme;
  const dark = t === 'dark' || (t === 'auto' && (host ? host === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches));
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.setProperty('--reading-scale', String(state.settings.readingScale));
  document.documentElement.dataset.accent = ACCENTS.some((a) => a.id === state.settings.accent) ? state.settings.accent! : 'rosa';
  const xmas = state.settings.navidad !== 'off' && christmasThemeOn();
  document.documentElement.toggleAttribute('data-navidad', xmas);
  scheduleMidnight();
  paintStatusBar();
}

// ---------- cola de operaciones pendientes con Supabase ----------
type Op = { path: string; method: string; body?: unknown; prefer?: string };
const QKEY = 'zarzu.queue';
const readQ = (): Op[] => { try { return JSON.parse(localStorage.getItem(QKEY) ?? '[]'); } catch { return []; } };
const writeQ = (q: Op[]) => { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch {} };
const signed = () => authAvailable() && !!getSession();
let flushing = false;
export async function flush() {
  if (flushing || !signed() || !navigator.onLine) return;
  flushing = true;
  try {
    // Se relee la cola en cada vuelta: mientras se envía pueden llegar operaciones nuevas.
    for (let q = readQ(); q.length; q = readQ()) { await rest(q[0].path, { method: q[0].method, body: q[0].body, prefer: q[0].prefer }); writeQ(readQ().slice(1)); }
  } catch (e) { console.warn('Sincronización pendiente', e); } finally { flushing = false; }
}
function enqueue(op: Op) { if (!signed()) return; writeQ([...readQ(), op]); void flush(); }
const UPSERT = 'resolution=merge-duplicates,return=minimal';
const uid = () => getSession()!.user.id;

// ---------- acciones ----------
export function toggleFavorite(f: Omit<Favorite, 'at'>) {
  const exists = state.favorites.some((x) => x.kind === f.kind && x.id === f.id);
  if (exists) {
    commit({ favorites: state.favorites.filter((x) => !(x.kind === f.kind && x.id === f.id)), favGone: { ...state.favGone, [`${f.kind}:${f.id}`]: Date.now() } });
    enqueue({ path: `favorites?kind=eq.${f.kind}&item_id=eq.${encodeURIComponent(f.id)}`, method: 'DELETE' });
  } else {
    const fav = { ...f, at: new Date().toISOString() };
    commit({ favorites: [fav, ...state.favorites] });
    if (signed()) enqueue({ path: 'favorites', method: 'POST', prefer: UPSERT, body: { user_id: uid(), kind: f.kind, item_id: f.id, payload: { title: f.title, body: f.body, link: f.link } } });
  }
}
/** Avisos cuando se registra algo nuevo (los grupos de oración lo comparten con tus amigos). */
export const activityHooks = new Set<(a: Activity) => void>();
/** Avisos cuando se repite algo ya registrado hoy: no suma otra vez, pero cuenta para llegar a la Hora Zarzu. */
export const repeatHooks = new Set<(a: Activity) => void>();
export function logActivity(a: Omit<Activity, 'day'>) {
  const day = today();
  if (state.activity.some((x) => x.kind === a.kind && x.ref === a.ref && x.day === day)) { repeatHooks.forEach((f) => { try { f({ ...a, day }); } catch {} }); return; }
  const entry = { ...a, ref: a.ref.slice(0, 120), label: a.label.slice(0, 160), day };
  commit({ activity: [entry, ...state.activity].slice(0, 3000) });
  activityHooks.forEach((f) => { try { f(entry); } catch {} });
  if (signed()) enqueue({ path: 'activity_log', method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', body: { user_id: uid(), kind: entry.kind, ref: entry.ref, label: entry.label, day } });
}
export function saveProfile(patch: Partial<Pick<State, 'name' | 'place' | 'settings' | 'notifications'>>) {
  commit(patch);
  if (signed()) enqueue({ path: 'profiles', method: 'POST', prefer: UPSERT, body: profileRow() });
}
const profileRow = () => ({ id: uid(), display_name: state.name.slice(0, 80), favorite_place: state.place, appearance: state.settings, notifications: state.notifications, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, updated_at: new Date().toISOString() });

// ---------- sincronización completa al entrar o al abrir la app ----------
export async function pull() {
  if (!signed()) return;
  await flush();
  const id = uid();
  const [profile, vh, favs, act] = await Promise.all([
    rest<{ display_name: string | null; favorite_place: FavPlace | null; appearance: Partial<State['settings']>; notifications: Partial<State['notifications']> }[]>(`profiles?id=eq.${id}&select=*`),
    rest<{ shown_on: string; verse_id: string }[]>('verse_history?select=shown_on,verse_id&order=shown_on.desc&limit=5000'),
    rest<{ kind: Favorite['kind']; item_id: string; payload: { title?: string; body?: string; link?: string }; created_at: string }[]>('favorites?select=*&order=created_at.desc&limit=2000'),
    rest<{ kind: Activity['kind']; ref: string; label: string | null; day: string }[]>('activity_log?select=kind,ref,label,day&order=day.desc&limit=3000'),
  ]);
  const p = profile[0];
  // Unión de lo local (por ejemplo, lo hecho antes de crear la cuenta) con lo remoto.
  const remoteDays = new Set(vh.map((h) => h.shown_on));
  const localOnly = state.verses.filter((h) => !remoteDays.has(h.day));
  if (localOnly.length) await rest('verse_history', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', body: localOnly.map((h) => ({ user_id: id, shown_on: h.day, verse_id: h.id })) }).catch(() => {});
  const remoteFav = new Set(favs.map((f) => `${f.kind}:${f.item_id}`));
  const localFav = state.favorites.filter((f) => !remoteFav.has(`${f.kind}:${f.id}`));
  if (localFav.length) await rest('favorites', { method: 'POST', prefer: UPSERT, body: localFav.map((f) => ({ user_id: id, kind: f.kind, item_id: f.id, payload: { title: f.title, body: f.body, link: f.link } })) }).catch(() => {});
  const remoteAct = new Set(act.map((a) => `${a.kind}:${a.ref}:${a.day}`));
  const localAct = state.activity.filter((a) => !remoteAct.has(`${a.kind}:${a.ref}:${a.day}`));
  if (localAct.length) await rest('activity_log', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', body: localAct.slice(0, 500).map((a) => ({ user_id: id, kind: a.kind, ref: a.ref, label: a.label, day: a.day })) }).catch(() => {});
  commit({
    name: p?.display_name || state.name,
    place: p?.favorite_place ?? state.place,
    settings: { ...state.settings, ...(p?.appearance ?? {}) },
    notifications: p?.notifications?.reminders ? (p.notifications as State['notifications']) : state.notifications,
    verses: [...vh.map((h) => ({ day: h.shown_on, id: h.verse_id })), ...localOnly].sort((a, b) => b.day.localeCompare(a.day)),
    favorites: [...favs.map((f) => ({ kind: f.kind, id: f.item_id, title: f.payload?.title ?? '', body: f.payload?.body, link: f.payload?.link, at: f.created_at })), ...localFav],
    activity: [...act.map((a) => ({ kind: a.kind, ref: a.ref, label: a.label ?? a.ref, day: a.day })), ...localAct],
  });
  if (!p) await rest('profiles', { method: 'POST', prefer: UPSERT, body: profileRow() }).catch(() => {});
}

// ---------- versículo diario ----------
let claiming: Promise<Verse> | null = null;
/** Devuelve el versículo del día. Lo elige una sola vez por usuario y día, también entre dispositivos. */
export function dailyVerse(day: ISODate = today()): Promise<Verse> { return (claiming ??= resolveVerse(day).finally(() => { claiming = null; })); }

async function resolveVerse(day: ISODate): Promise<Verse> {
  const catalog = await loadCatalog();
  const byId = new Map(catalog.map((v) => [v.id, v]));
  const local = state.verses.find((h) => h.day === day);
  if (signed() && navigator.onLine) {
    try {
      const rows = await rest<{ shown_on: string; verse_id: string }[]>('verse_history?select=shown_on,verse_id&order=shown_on.desc&limit=5000');
      const remote = rows.map((r) => ({ day: r.shown_on, id: r.verse_id }));
      const has = new Set(remote.map((h) => h.day));
      const merged = [...remote, ...state.verses.filter((h) => !has.has(h.day))].sort((a, b) => b.day.localeCompare(a.day));
      const existing = remote.find((h) => h.day === day);
      if (existing) { commit({ verses: merged }); return byId.get(existing.id) ?? catalog[0]; }
      const chosen = local ? byId.get(local.id)! : pickVerse(catalog, merged.filter((h) => h.day !== day), day, uid(), litDay(day).season);
      // La clave única (usuario, día) resuelve la carrera: si otro dispositivo se adelantó, se adopta el suyo.
      await rest('verse_history', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', body: { user_id: uid(), shown_on: day, verse_id: chosen.id } });
      const final = await rest<{ verse_id: string }[]>(`verse_history?select=verse_id&shown_on=eq.${day}`);
      const id = final[0]?.verse_id ?? chosen.id;
      commit({ verses: [{ day, id }, ...merged.filter((h) => h.day !== day)] });
      return byId.get(id) ?? chosen;
    } catch (e) { console.warn('Versículo sin sincronizar', e); }
  }
  if (local && byId.has(local.id)) return byId.get(local.id)!;
  const seed = getSession()?.user.id ?? deviceSeed();
  const v = pickVerse(catalog, state.verses, day, seed, litDay(day).season);
  commit({ verses: [{ day, id: v.id }, ...state.verses] });
  return v;
}
function deviceSeed() {
  try { let s = localStorage.getItem('zarzu.seed'); if (!s) { s = crypto.randomUUID(); localStorage.setItem('zarzu.seed', s); } return s; } catch { return 'zarzu'; }
}

export function initSync() {
  pruneCaches();
  addEventListener('online', () => { void flush(); });
  addEventListener('focus', () => { void flush(); });
  onAuth(() => { void pull().catch((e) => console.warn(e)); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  applyTheme();
}

/** ¿Está puesto el tema navideño ahora mismo? Cambia solo a medianoche. */
export const useChristmas = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-navidad'));
