// Grupos de oración (cliente): crear, unirse, leer el estado y compartir automáticamente lo que rezas.
import { b64ToBytes, store } from './local.ts';
import { config, configLoaded, configReady } from './supabase.ts';
import { addDays, streakOf, today } from './dates.ts';
import { activityHooks, repeatHooks, getState, setState, subscribe, type Activity, type GroupRef } from './store.ts';

export interface GMember { id: string; name: string; joined: string; lastAt: string | null; lastKind: string | null; lastLabel: string | null; reading: { ref: string; label: string; at: string } | null; shareReading: boolean; total: number; week: number; streak: number; avatar?: string; /** Su racha de Zarzu, la misma que ve en su app. */ racha?: number }
export interface GFeed { type: 'act' | 'cheer'; m: string; name: string; kind?: string; label?: string; to?: string; toName?: string; at: string }
/** Un cristal encendido de la vidriera de hoy: quién lo encendió y con qué. */
export interface GPane { m: string; name: string; kind: string; at: string }
export interface GIntention { id: string; m: string; name: string; text: string; at: string; /** Quiénes han rezado por ella. */ prays: string[]; /** Ya he rezado hoy por ella. */ mine: boolean }
/** Una Hora Zarzu que ya ha empezado: quién ha llegado (y a qué hora) y a quién se espera. */
export interface GHora1 { day: string; start: number; end: number; here: Record<string, string>; expected: string[]; gold: boolean }
export interface GHora { today: string; now: number; /** Hoy ya no habrá. */ no?: boolean; last: GHora1 | null; prev: GHora1 | null; st: Record<string, { last: string; s: number; n: number; b: number; /** Faltas seguidas, sin contar la última Hora Zarzu. No está en las copias guardadas por versiones anteriores. */ m?: number }>; sobres: { day: string; gold: boolean; start: number }[]; quiet: boolean; /** Diferencia entre el reloj del servidor y el de este móvil. */ skew?: number }
export interface GState { group: { code: string; name: string; created: string }; me: string; members: GMember[]; feed: GFeed[]; week: { start: string; count: number; goal: number }; total: number; /** Falta en las copias guardadas por versiones anteriores. */ today?: { day: string; panes: number; count: number; lit: GPane[] }; intentions?: GIntention[]; hora?: GHora }

/** ¿Hay grupos en este servidor? `null` mientras aún no se sabe (la configuración está llegando). */
export const groupsStatus = (): boolean | null => (config().groups ? true : configLoaded() ? false : null);
export const groupsAvailable = () => groupsStatus() === true;

/** Fallo al hablar con el servidor. `retry`: es pasajero (sin conexión o servidor caído) y merece la pena reintentarlo. */
class GroupError extends Error { constructor(msg: string, public retry: boolean) { super(msg); } }
async function call<T>(body: object): Promise<T> {
  let r: Response;
  try { r = await fetch('/api/groups', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new GroupError('Sin conexión. Inténtalo de nuevo cuando tengas internet.', true); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new GroupError(r.status >= 500 ? 'Los grupos no responden ahora mismo. Inténtalo dentro de un momento.' : (d as { error?: string }).error || 'No se ha podido completar. Inténtalo de nuevo.', r.status >= 500);
  return d as T;
}
const auth = (g: GroupRef) => ({ code: g.code, member: g.member, secret: g.secret });
const remember = (d: GState & { secret: string }) => {
  const ref: GroupRef = { code: d.group.code, name: d.group.name, member: d.me, secret: d.secret, at: Date.now() };
  setState({ grupos: [...getState().grupos.filter((g) => g.code !== ref.code), ref] });
  cache(d); return ref;
};
/** Última copia del estado de cada grupo, para enseñar algo al instante (y en el Inicio) mientras llega el nuevo. */
const CK = (c: string) => `zarzu.grp.${c}`;
export const cached = (c: string): GState | null => { try { return JSON.parse(localStorage.getItem(CK(c)) ?? 'null'); } catch { return null; } };
const cacheSubs = new Set<() => void>(), freshAt = new Map<string, number>();
const cache = (d: GState) => {
  if (d.hora) d.hora.skew = d.hora.now - Date.now(); // la cuenta atrás va con el reloj del servidor, aunque el del móvil esté mal puesto
  try { const { secret: _, ...rest } = d as GState & { secret?: string }; store(CK(d.group.code), JSON.stringify(rest)); } catch {}
  freshAt.set(d.group.code, Date.now()); cacheSubs.forEach((f) => f());
};
/** Avisa cuando llega un estado nuevo de cualquier grupo (para la tarjeta del Inicio). */
export const onGroups = (f: () => void) => { cacheSubs.add(f); return () => { cacheSubs.delete(f); }; };
/** Pide el estado de un grupo si el que hay guardado tiene más de `ms`. */
export const refreshGroup = (g: GroupRef, ms = 120_000) => { if (Date.now() - (freshAt.get(g.code) ?? 0) > ms) { freshAt.set(g.code, Date.now()); void groupState(g).catch(() => {}); } };
/** La vidriera de hoy; si lo guardado es de otro día, empieza apagada. */
export function todayWindow(d: GState): { panes: number; count: number; lit: GPane[] } {
  return d.today?.day === today() ? d.today : { panes: d.today?.panes ?? 8, count: 0, lit: [] };
}
/** Intenciones de los demás por las que hoy aún no has rezado. */
export const waiting = (d: GState | null) => (d?.intentions ?? []).filter((x) => x.m !== d!.me && !x.mine);

export async function createGroup(name: string, memberName: string) { return remember(await call<GState & { secret: string }>({ action: 'create', name, memberName, avatar: getState().avatar ?? undefined })); }
export async function joinGroup(code: string, memberName: string) {
  const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const mine = getState().grupos.find((g) => g.code === c); if (mine) return mine;
  return remember(await call<GState & { secret: string }>({ action: 'join', code: c, memberName, avatar: getState().avatar ?? undefined }));
}
/** Tu racha de Zarzu, para que la vean en tus grupos. Solo se lee tu historial: aquí no se cambia nada. */
function myRacha() { const days = new Set(getState().activity.map((a) => a.day)), n = streakOf(days), t = today(); return n ? { n, d: days.has(t) ? t : addDays(t, -1) } : undefined; }
export async function groupState(g: GroupRef): Promise<GState> { const d = await call<GState>({ action: 'state', ...auth(g), racha: myRacha() }); cache(d); return d; }
/** Lo demás de la Hora Zarzu: cada acción devuelve el grupo ya actualizado. */
export const groupDo = async (g: GroupRef, action: 'horaPush' | 'horaTest', b: object) => keep(await call<GState>({ ...b, action, ...auth(g) }));
export const cheer = (g: GroupRef, to: string) => call<{ ok: true; notified?: boolean }>({ action: 'cheer', ...auth(g), to });
const keep = <T extends GState>(d: T) => { cache(d); return d; };
export const askPrayer = async (g: GroupRef, text: string) => keep(await call<GState>({ action: 'ask', ...auth(g), text }));
export const removeAsk = async (g: GroupRef, id: string) => keep(await call<GState>({ action: 'unask', ...auth(g), id }));
export async function prayFor(g: GroupRef, id: string) { const { notified, ...d } = await call<GState & { notified: boolean }>({ action: 'pray', ...auth(g), id }); return { st: keep(d as GState), notified }; }
export const groupSettings = (g: GroupRef, s: { shareReading?: boolean; memberName?: string; avatar?: string }) => call<{ ok: true }>({ action: 'settings', ...auth(g), ...s });
export async function leaveGroup(g: GroupRef) {
  await call({ action: 'leave', ...auth(g) }).catch(() => {});
  setState({ grupos: getState().grupos.filter((x) => x.code !== g.code), gruposGone: { ...getState().gruposGone, [g.code]: Date.now() } });
  try { localStorage.removeItem(CK(g.code)); } catch {}
}

// El avatar es el mismo en todos tus grupos. Si al elegirlo no hay conexión, se envía en cuanto vuelva.
const AK = 'zarzu.grp.avatar';
/** Avatar de alguien del grupo; el tuyo, el que acabas de elegir. */
export const avatarOf = (st: Pick<GState, 'me' | 'members'>, id: string) => (id === st.me ? getState().avatar : null) ?? st.members.find((m) => m.id === id)?.avatar;
export function chooseAvatar(id: string) { setState({ avatar: id }); try { localStorage.setItem(AK, '1'); } catch {} void sendAvatar(); }
async function sendAvatar() {
  try { if (localStorage.getItem(AK) !== '1' || !(await configReady()).groups) return; } catch { return; }
  const avatar = getState().avatar ?? ''; let left = false;
  for (const g of getState().grupos) try { await groupSettings(g, { avatar }); } catch (e) { left ||= (e as GroupError).retry; }
  if ((getState().avatar ?? '') !== avatar) return sendAvatar(); // se ha cambiado mientras se enviaba
  if (!left) try { localStorage.removeItem(AK); } catch {}
}

/** Si al sincronizar resulta que entraste al mismo grupo desde otro dispositivo, este deja su entrada repetida
 *  (sin tocar la lista, que ya trae la buena) para que en el grupo aparezcas una sola vez. */
let prev = getState().grupos;
subscribe(() => {
  const now = getState().grupos; if (now === prev) return;
  for (const p of prev) {
    const n = now.find((g) => g.code === p.code);
    if (n && n.member !== p.member) { void call({ action: 'leave', ...auth(p) }).catch(() => {}); try { localStorage.removeItem(CK(p.code)); } catch {} }
  }
  prev = now;
});

// Lo que rezas o lees se apunta primero en este dispositivo y se envía a tus grupos de uno en uno.
// Sin conexión se queda esperando, con su hora, y se envía al volver internet: no se pierde ninguna oración.
interface Pending { code: string; member: string; kind: string; label: string; ref: string; at: string; /** Ya estaba contado hoy: solo apunta que has llegado a la Hora Zarzu. */ solo?: true }
const QK = 'zarzu.grp.q';
const readQ = (): Pending[] => { try { return JSON.parse(localStorage.getItem(QK) ?? '[]'); } catch { return []; } };
const writeQ = (q: Pending[]) => { q.length ? store(QK, JSON.stringify(q.slice(-200))) : localStorage.removeItem(QK); };
let sending = false;
async function sendPending() {
  if (sending || !(await configReady()).groups) return;
  sending = true; const sent = new Set<string>();
  try {
    for (let q = readQ(); q.length; q = readQ()) {
      const { code, member, solo, ...act } = q[0], g = getState().grupos.find((x) => x.code === code && x.member === member);
      if (g) try { await call({ action: solo ? 'presente' : 'log', ...auth(g), ...act }); sent.add(code); } catch (e) { if ((e as GroupError).retry) return; }
      writeQ(readQ().slice(1));
    }
  } finally {
    sending = false;
    // Lo recién rezado enciende ya su cristal en el Inicio, sin esperar a la siguiente consulta.
    for (const g of getState().grupos) if (sent.has(g.code)) void groupState(g).catch(() => {});
  }
}
/** Cada cosa nueva que rezas o lees se cuenta en tus grupos (una vez al día por cada cosa, como el resto de la app). */
const KINDS = new Set(['gospel', 'prayer', 'rosary', 'reading']);
activityHooks.add((a: Activity) => {
  const gs = getState().grupos; if (!gs.length || !KINDS.has(a.kind) || a.ref.startsWith('dia-')) return;
  const at = new Date().toISOString();
  writeQ([...readQ(), ...gs.map((g) => ({ code: g.code, member: g.member, kind: a.kind, label: a.label, ref: a.ref, at }))]);
  void sendPending();
});
// Volver a rezar algo que ya habías rezado hoy no suma otra vez, pero sí cuenta para llegar a la Hora Zarzu.
repeatHooks.add((a: Activity) => {
  if (!KINDS.has(a.kind)) return; const now = Date.now(), at = new Date().toISOString();
  const gs = getState().grupos.filter((g) => { const d = cached(g.code), h = d?.hora, t = now + (h?.skew ?? 0); return !!h && h.today === today() && !(h.last && h.last.day === today() && (h.last.here[d.me] || t > h.last.end)); }); if (!gs.length) return;
  writeQ([...readQ(), ...gs.map((g) => ({ code: g.code, member: g.member, kind: a.kind, label: a.label, ref: a.ref, at, solo: true as const }))]); void sendPending();
});
if (typeof window !== 'undefined') {
  addEventListener('online', () => { void sendPending(); void sendAvatar(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { void sendPending(); void sendAvatar(); } });
  void sendPending(); void sendAvatar();
}

/** «ha rezado el rosario», «ha leído Juan 3»… y «has rezado…» si eres tú. */
export function feedText(f: GFeed, me?: string): string {
  const t = did(f, me); return f.m !== me ? t : t.replace(/^se ha /, 'te has ').replace(/^ha /, 'has ').replace(/^anima a /, 'animas a ');
}
function did(f: GFeed, me?: string): string {
  if (f.type === 'cheer') return f.to === me ? 'te anima a seguir rezando' : `anima a ${f.toName} a seguir rezando`;
  switch (f.kind) {
    case 'created': return 'ha creado el grupo';
    case 'joined': return 'se ha unido al grupo';
    case 'reading': return `ha leído ${f.label}`;
    case 'gospel': return 'ha leído el evangelio del día';
    case 'rosary': return `ha rezado ${/^el /i.test(f.label ?? '') ? f.label!.charAt(0).toLowerCase() + f.label!.slice(1) : `el rosario`}`;
    default: return `ha rezado: ${f.label}`;
  }
}
export function ago(iso: string | null): string {
  if (!iso) return 'todavía nada';
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'ahora mismo'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400); return d === 1 ? 'ayer' : `hace ${d} días`;
}

// ---------- avisos cuando te animan ----------
// Es cosa de cada dispositivo (cada uno tiene su propia suscripción), así que no se sincroniza con Puter:
// se guarda aquí si los avisos están activados y en qué grupos se ha apuntado ya este dispositivo.
const PK = 'zarzu.grp.push', PD0 = 'zarzu.grp.pushed';
/** En la rama de prueba se vuelve a apuntar el dispositivo: los avisos de la prueba solo van a los que la tienen abierta. */
const pd = () => (config().prueba ? `${PD0}.pv` : PD0);
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
export const cheerPushOn = () => ls.get(PK) === '1';
const pushSubs = new Set<() => void>(), pushChanged = () => pushSubs.forEach((f) => f());
export const onCheerPush = (f: () => void) => { pushSubs.add(f); return () => { pushSubs.delete(f); }; };
export const cheerPushSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushed = (): string[] => { try { return JSON.parse(ls.get(pd()) ?? '[]'); } catch { return []; } };

async function subscription(): Promise<PushSubscription> {
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await call<{ publicKey: string }>({ action: 'vapid' }), key = b64ToBytes(publicKey);
  let sub = await reg.pushManager.getSubscription();
  // Si ya había una suscripción hecha con otra clave, se rehace con la de los grupos.
  const old = sub?.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  if (sub && old && old.join() !== key.join()) { await sub.unsubscribe().catch(() => {}); sub = null; }
  return sub ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}
/** Apunta este dispositivo en los grupos que aún no lo tienen. */
async function registerAll() {
  if (!cheerPushOn() || !cheerPushSupported() || Notification.permission !== 'granted') return;
  const done = new Set(pushed()), todo = getState().grupos.filter((g) => !done.has(g.code + g.member)); if (!todo.length) return;
  const sub = (await subscription()).toJSON();
  for (const g of todo) { try { await call({ action: 'push', ...auth(g), sub }); done.add(g.code + g.member); } catch {} }
  ls.set(pd(), JSON.stringify([...done]));
}
/** Devuelve un mensaje si no se ha podido activar. */
export async function enableCheerPush(): Promise<string | null> {
  if (!cheerPushSupported()) return /iPhone|iPad/.test(navigator.userAgent) ? 'En iPhone y iPad los avisos solo funcionan con Zarzu en la pantalla de inicio: en Safari, pulsa Compartir › «Añadir a pantalla de inicio» y ábrela desde ahí.' : 'Este navegador no admite avisos.';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'Has rechazado los avisos. Puedes permitirlos en los ajustes de notificaciones del móvil.';
  ls.set(PK, '1'); ls.set(pd(), null);
  try { await registerAll(); } catch { ls.set(PK, null); return 'No se han podido activar los avisos. Inténtalo de nuevo.'; }
  pushChanged(); return null;
}
export async function disableCheerPush() {
  ls.set(PK, null); pushChanged();
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) for (const g of getState().grupos) void call({ action: 'unpush', ...auth(g), endpoint: sub.endpoint }).catch(() => {});
  } catch {}
  ls.set(pd(), null);
}
// Al entrar en un grupo nuevo (también desde otro dispositivo, por Puter) se apunta este dispositivo solo.
subscribe(() => { if (cheerPushOn()) void configReady().then((c) => (c.groups ? registerAll() : undefined)).catch(() => {}); });
if (typeof window !== 'undefined') void configReady().then((c) => (c.groups ? registerAll() : undefined)).catch(() => {});
