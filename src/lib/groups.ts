// Grupos de oración (cliente): crear, unirse, leer el estado y compartir automáticamente lo que rezas.
import { config, configReady } from './supabase.ts';
import { activityHooks, getState, setState, subscribe, type Activity, type GroupRef } from './store.ts';

export interface GMember { id: string; name: string; joined: string; lastAt: string | null; lastKind: string | null; lastLabel: string | null; reading: { ref: string; label: string; at: string } | null; shareReading: boolean; total: number; week: number; streak: number }
export interface GFeed { type: 'act' | 'cheer'; m: string; name: string; kind?: string; label?: string; to?: string; toName?: string; at: string }
export interface GState { group: { code: string; name: string; created: string }; me: string; members: GMember[]; feed: GFeed[]; week: { start: string; count: number; goal: number }; total: number }

export const groupsAvailable = () => !!config().groups;

async function call<T>(body: object): Promise<T> {
  const r = await fetch('/api/groups', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error || 'No se ha podido conectar. Inténtalo de nuevo.');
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
const cache = (d: GState) => { try { const { secret: _, ...rest } = d as GState & { secret?: string }; localStorage.setItem(CK(d.group.code), JSON.stringify(rest)); } catch {} };

export async function createGroup(name: string, memberName: string) { return remember(await call<GState & { secret: string }>({ action: 'create', name, memberName })); }
export async function joinGroup(code: string, memberName: string) {
  const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const mine = getState().grupos.find((g) => g.code === c); if (mine) return mine;
  return remember(await call<GState & { secret: string }>({ action: 'join', code: c, memberName }));
}
export async function groupState(g: GroupRef): Promise<GState> { const d = await call<GState>({ action: 'state', ...auth(g) }); cache(d); return d; }
export const cheer = (g: GroupRef, to: string) => call<{ ok: true; notified?: boolean }>({ action: 'cheer', ...auth(g), to });
export const groupSettings = (g: GroupRef, s: { shareReading?: boolean; memberName?: string }) => call<{ ok: true }>({ action: 'settings', ...auth(g), ...s });
export async function leaveGroup(g: GroupRef) {
  await call({ action: 'leave', ...auth(g) }).catch(() => {});
  setState({ grupos: getState().grupos.filter((x) => x.code !== g.code), gruposGone: { ...getState().gruposGone, [g.code]: Date.now() } });
  try { localStorage.removeItem(CK(g.code)); } catch {}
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

/** Cada cosa nueva que rezas o lees se cuenta en tus grupos (una vez al día por cada cosa, como el resto de la app). */
const KIND: Record<string, string> = { gospel: 'gospel', prayer: 'prayer', rosary: 'rosary', reading: 'reading' };
activityHooks.add((a: Activity) => {
  const gs = getState().grupos; if (!gs.length || !KIND[a.kind] || a.ref.startsWith('dia-')) return;
  // Al abrir una oración se registra enseguida, a veces antes de que llegue la configuración: se espera a ella.
  void configReady().then((c) => { if (c.groups) for (const g of gs) void call({ action: 'log', ...auth(g), kind: KIND[a.kind], label: a.label, ref: a.ref }).catch(() => {}); });
});

/** «ha rezado el rosario», «ha leído Juan 3»… */
export function feedText(f: GFeed, me?: string): string {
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
const PK = 'zarzu.grp.push', PD = 'zarzu.grp.pushed';
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
export const cheerPushOn = () => ls.get(PK) === '1';
export const cheerPushSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64ToBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(s.length + (4 - s.length % 4) % 4, '=')), (c) => c.charCodeAt(0));
const pushed = (): string[] => { try { return JSON.parse(ls.get(PD) ?? '[]'); } catch { return []; } };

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
  ls.set(PD, JSON.stringify([...done]));
}
/** Devuelve un mensaje si no se ha podido activar. */
export async function enableCheerPush(): Promise<string | null> {
  if (!cheerPushSupported()) return /iPhone|iPad/.test(navigator.userAgent) ? 'En iPhone y iPad los avisos solo funcionan con Zarzu en la pantalla de inicio: en Safari, pulsa Compartir › «Añadir a pantalla de inicio» y ábrela desde ahí.' : 'Este navegador no admite avisos.';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'Has rechazado los avisos. Puedes permitirlos en los ajustes de notificaciones del móvil.';
  ls.set(PK, '1'); ls.set(PD, null);
  try { await registerAll(); } catch { ls.set(PK, null); return 'No se han podido activar los avisos. Inténtalo de nuevo.'; }
  return null;
}
export async function disableCheerPush() {
  ls.set(PK, null);
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) for (const g of getState().grupos) void call({ action: 'unpush', ...auth(g), endpoint: sub.endpoint }).catch(() => {});
  } catch {}
  ls.set(PD, null);
}
// Al entrar en un grupo nuevo (también desde otro dispositivo, por Puter) se apunta este dispositivo solo.
subscribe(() => { if (cheerPushOn()) void configReady().then((c) => (c.groups ? registerAll() : undefined)).catch(() => {}); });
if (typeof window !== 'undefined') void configReady().then((c) => (c.groups ? registerAll() : undefined)).catch(() => {});
