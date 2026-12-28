// Sincronización entre dispositivos con la cuenta de Puter del usuario (puter.js, sin servidor propio).
// Cada dispositivo guarda una copia completa y funciona sin conexión; la nube guarda:
//   zarzu:main       ajustes, versículos, «Dios te habla», insignias, índice del diario y del historial
//   zarzu:fav        favoritos y favoritos quitados
//   zarzu:a:<año>    historial de lectura y oración de ese año
//   zarzu:j:<día>    una entrada del diario
//   zarzu:x:<id>     un examen de conciencia guardado
//   zarzu:c          álbum de santos (aparte: una versión antigua de la app abierta en otro móvil no lo toca)
// Así ningún valor pasa del límite de 399 KB por valor de Puter.
import { useSyncExternalStore } from 'react';
import { activityByYear, mergeDocs, toDoc, type Doc } from './cloudMerge.ts';
import { applyRemote, getState, onLocalChange } from './store.ts';

interface PuterKV { get(k: string): Promise<unknown>; set(k: string, v: unknown, opt?: object): Promise<unknown>; del(k: string): Promise<unknown> }
interface PuterSDK { auth: { isSignedIn(): boolean; signIn(): Promise<unknown>; signOut(): Promise<void> | void; getUser(): Promise<{ username?: string; uuid?: string }> }; kv: PuterKV }
declare global { interface Window { puter?: PuterSDK } }

export type CloudStatus = 'off' | 'loading' | 'unavailable' | 'syncing' | 'ok' | 'error' | 'offline' | 'relogin';
interface Cloud { status: CloudStatus; user: string | null; last: number | null; err: string }
const ACC = 'zarzu.puter';
const saved = (): { user: string; last: number | null } | null => { try { return JSON.parse(localStorage.getItem(ACC) ?? 'null'); } catch { return null; } };
let cloud: Cloud = { status: 'off', user: saved()?.user ?? null, last: saved()?.last ?? null, err: '' };
const subs = new Set<() => void>();
const set = (p: Partial<Cloud>) => { cloud = { ...cloud, ...p }; subs.forEach((f) => f()); };
const remember = () => { try { if (cloud.user) localStorage.setItem(ACC, JSON.stringify({ user: cloud.user, last: cloud.last })); else localStorage.removeItem(ACC); } catch {} };
export const useCloud = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => cloud);

const OPT = { disableSharing: true };
let loading: Promise<PuterSDK | null> | null = null;
/** Carga puter.js una sola vez. Se llama al abrir Perfil para que el botón de entrar funcione al primer toque. */
export function loadPuter(): Promise<PuterSDK | null> {
  if (window.puter?.kv) return Promise.resolve(window.puter);
  return (loading ??= new Promise((resolve) => {
    if (cloud.status === 'off') set({ status: 'loading' });
    const el = document.createElement('script');
    el.src = 'https://js.puter.com/v2/'; el.async = true;
    el.onload = () => { const ok = !!window.puter?.auth && !!window.puter?.kv; if (cloud.status === 'loading') set({ status: ok ? (cloud.user ? 'ok' : 'off') : 'unavailable' }); resolve(ok ? window.puter! : null); };
    el.onerror = () => { loading = null; if (cloud.status === 'loading') set({ status: 'unavailable' }); resolve(null); };
    document.head.appendChild(el);
  }));
}
export const puterReady = () => !!window.puter?.kv;

const obj = <T,>(v: unknown): T | null => { if (typeof v !== 'string') return (v as T) ?? null; try { return JSON.parse(v) as T; } catch { return null; } };
type Main = Pick<Doc, 'rev' | 'name' | 'settings' | 'place' | 'lastRead' | 'rosary' | 'parish' | 'mySaint' | 'verses' | 'godSpeaks' | 'badgesSeen'> & { novena?: Doc['novena']; corona?: Doc['corona']; plan?: Doc['plan']; newsSeen?: Doc['newsSeen']; misa?: Doc['misa']; avatar?: Doc['avatar']; grupos?: Doc['grupos']; gruposGone?: Doc['gruposGone'] } & { schema: 1; jIdx: Record<string, string>; xIdx?: Record<string, string>; aYears: Record<string, number> };
type Fav = Pick<Doc, 'favorites' | 'favGone'>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

async function runSync(p: PuterSDK) {
  const kv = p.kv;
  const [main, fav, pas, alb] = await Promise.all([kv.get('zarzu:main').then((v) => obj<Main>(v)), kv.get('zarzu:fav').then((v) => obj<Fav>(v)), kv.get('zarzu:p').then((v) => obj<Doc['pasaporte']>(v)), kv.get('zarzu:c').then((v) => obj<Doc['album']>(v))]);
  const local = toDoc(getState());
  // Del historial y el diario solo se descarga lo que ha cambiado.
  const localYears = activityByYear(local.activity);
  const years = Object.entries(main?.aYears ?? {}).filter(([y, n]) => (localYears[y]?.length ?? 0) !== n).map(([y]) => y);
  const days = Object.entries(main?.jIdx ?? {}).filter(([d, u]) => !local.journal[d] || u > local.journal[d].updated).map(([d]) => d);
  const exIds = Object.entries(main?.xIdx ?? {}).filter(([id, u]) => !local.examenes?.[id] || u > local.examenes[id].updated).map(([id]) => id);
  const [acts, entries, exams] = await Promise.all([
    Promise.all(years.map((y) => kv.get(`zarzu:a:${y}`).then((v) => obj<Doc['activity']>(v) ?? []))),
    Promise.all(days.map((d) => kv.get(`zarzu:j:${d}`).then((v) => [d, obj<Doc['journal'][string]>(v)] as const))),
    Promise.all(exIds.map((id) => kv.get(`zarzu:x:${id}`).then((v) => [id, obj<Doc['examenes'][string]>(v)] as const))),
  ]);
  const remote: Partial<Doc> = main ? { ...main, ...(fav ?? {}), activity: acts.flat(), journal: Object.fromEntries(entries.filter(([, e]) => e)) as Doc['journal'], examenes: Object.fromEntries(exams.filter(([, e]) => e)) as Doc['examenes'], ...(pas ? { pasaporte: pas } : {}) } : { ...(fav ?? {}), ...(pas ? { pasaporte: pas } : {}) };
  if (alb) remote.album = alb;
  const merged = mergeDocs(local, remote);
  if (!same(merged, local)) applyRemote({ ...merged, ...(merged.name ? { onboarded: true } : {}) });

  // Subida: solo lo que la nube no tiene igual.
  const writes: Promise<unknown>[] = [];
  const mYears = activityByYear(merged.activity);
  for (const [y, list] of Object.entries(mYears)) if ((main?.aYears?.[y] ?? -1) !== list.length) writes.push(kv.set(`zarzu:a:${y}`, list, OPT));
  const jIdx: Record<string, string> = {};
  for (const [d, e] of Object.entries(merged.journal)) { jIdx[d] = e.updated; if (main?.jIdx?.[d] !== e.updated) writes.push(kv.set(`zarzu:j:${d}`, e, OPT)); }
  const xIdx: Record<string, string> = {};
  for (const [id, e] of Object.entries(merged.examenes ?? {})) { xIdx[id] = e.updated; if (main?.xIdx?.[id] !== e.updated) writes.push(kv.set(`zarzu:x:${id}`, e, OPT)); }
  if (!same(merged.pasaporte ?? {}, pas ?? {})) writes.push(kv.set('zarzu:p', merged.pasaporte ?? {}, OPT));
  if (!same(merged.album, alb ?? {})) writes.push(kv.set('zarzu:c', merged.album, OPT));
  const nextFav: Fav = { favorites: merged.favorites, favGone: merged.favGone };
  if (!same(nextFav, fav ?? {})) writes.push(kv.set('zarzu:fav', nextFav, OPT));
  await Promise.all(writes); // el índice se sube después, cuando ya están las piezas
  const nextMain: Main = { schema: 1, rev: merged.rev, name: merged.name, settings: merged.settings, place: merged.place, lastRead: merged.lastRead, rosary: merged.rosary, parish: merged.parish, misa: merged.misa, avatar: merged.avatar, mySaint: merged.mySaint, novena: merged.novena, corona: merged.corona, plan: merged.plan, newsSeen: merged.newsSeen, grupos: merged.grupos, gruposGone: merged.gruposGone, verses: merged.verses, godSpeaks: merged.godSpeaks, badgesSeen: merged.badgesSeen, jIdx, xIdx, aYears: Object.fromEntries(Object.entries(mYears).map(([y, l]) => [y, l.length])) };
  if (!same(nextMain, main)) await kv.set('zarzu:main', nextMain, OPT);
}

let running = false, again = false, timer: ReturnType<typeof setTimeout> | undefined;
export async function syncNow(): Promise<boolean> {
  clearTimeout(timer);
  if (!cloud.user) return false;
  const p = await loadPuter();
  if (!p) { set({ status: 'unavailable' }); return false; }
  if (!p.auth.isSignedIn()) { set({ status: 'relogin' }); return false; }
  if (running) { again = true; return false; }
  running = true; set({ status: 'syncing', err: '' });
  let ok = false;
  try { await runSync(p); ok = true; set({ status: 'ok', last: Date.now() }); remember(); }
  catch (e) { console.warn('Sincronización con Puter', e); set({ status: navigator.onLine === false ? 'offline' : 'error' }); }
  running = false;
  if (again) { again = false; schedule(300); }
  return ok;
}
const schedule = (ms = 2000) => { clearTimeout(timer); timer = setTimeout(() => void syncNow(), ms); };

/** Hay que llamarlo directamente desde el toque: el navegador solo deja abrir la ventana de Puter así. */
export async function connectPuter(): Promise<boolean> {
  const p = window.puter;
  if (!p) { set({ err: 'Puter todavía se está cargando. Espera un segundo y vuelve a probar.' }); return false; }
  set({ err: '' });
  try {
    await p.auth.signIn();
    if (!p.auth.isSignedIn()) throw new Error('sin sesión');
    const u = await p.auth.getUser();
    set({ user: u.username || 'Puter' }); remember();
  } catch { set({ err: 'No se ha podido entrar en Puter. Permite las ventanas emergentes y vuelve a probar.' }); return false; }
  const ok = await syncNow();
  if (!ok) set({ err: 'Has entrado, pero no se ha podido sincronizar. Lo intentaré de nuevo en cuanto haya conexión.' });
  return ok;
}

/** Desconecta la cuenta. Los datos se quedan en este dispositivo. */
export async function disconnectPuter() {
  await syncNow().catch(() => false);
  try { await window.puter?.auth.signOut(); } catch {}
  set({ user: null, last: null, status: puterReady() ? 'off' : cloud.status === 'loading' ? 'loading' : 'off', err: '' }); remember();
}

export function initPuterSync() {
  onLocalChange(() => { if (cloud.user) schedule(); });
  addEventListener('online', () => { if (cloud.user) void syncNow(); });
  document.addEventListener('visibilitychange', () => { if (cloud.user && document.visibilityState === 'visible') void syncNow(); });
  if (cloud.user) void syncNow();
}
