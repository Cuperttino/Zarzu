// Grupos de oración (cliente): crear, unirse, leer el estado y compartir automáticamente lo que rezas.
import { config, configReady } from './supabase.ts';
import { activityHooks, getState, setState, type Activity, type GroupRef } from './store.ts';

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
  const ref: GroupRef = { code: d.group.code, name: d.group.name, member: d.me, secret: d.secret };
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
export const cheer = (g: GroupRef, to: string) => call<{ ok: true }>({ action: 'cheer', ...auth(g), to });
export const groupSettings = (g: GroupRef, s: { shareReading?: boolean; memberName?: string }) => call<{ ok: true }>({ action: 'settings', ...auth(g), ...s });
export async function leaveGroup(g: GroupRef) {
  await call({ action: 'leave', ...auth(g) }).catch(() => {});
  setState({ grupos: getState().grupos.filter((x) => x.code !== g.code) });
  try { localStorage.removeItem(CK(g.code)); } catch {}
}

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
