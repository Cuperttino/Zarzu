// La Hora Zarzu en el móvil: en qué momento está, quién lleva aureola y cuánto queda. Las reglas están en server/hora.ts.
import { useEffect, useState } from 'react';
import { cached, groupState, type GHora1, type GState } from './groups.ts';
import { getState, type GroupRef, type State } from './store.ts';
import { config } from './supabase.ts';

type St = Pick<GState, 'hora'> | null | undefined;
/** La hora que es de verdad, según el servidor. */
export const horaNow = (st: St) => Date.now() + (st?.hora?.skew ?? 0);
/** La Hora Zarzu que está en marcha en este grupo, o null. */
export function running(st: St, now = horaNow(st)): GHora1 | null { const h = st?.hora?.last; return h && now >= h.start - 1000 && now < h.end ? h : null; }
/** Horas Zarzu seguidas que hacen falta para cada fase de la aureola. */
export const METAS = [1, 3, 7, 30];
export const faseDe = (s: number) => METAS.filter((m) => s >= m).length;
/** A cuántas Horas Zarzu seguidas ha faltado. La que está en marcha no cuenta como falta hasta que acaba. */
export function faltasDe(st: St, id: string): number {
  const h = st?.hora, f = h?.st[id]; if (!h?.last || (!f && !h.last.here[id])) return 9;
  return h.last.here[id] ? 0 : (f!.m ?? (h.prev?.here[id] ? 0 : 9)) + (running(st) ? 0 : 1);
}
/** La aureola aguanta una falta; con dos seguidas se apaga. 0: apagada. 1: aro. 2: tres seguidas. 3: siete. 4: treinta. */
export const haloOf = (st: St, id: string): number => (faltasDe(st, id) <= 1 ? faseDe(st!.hora!.st[id]?.s ?? 1) : 0);
/** Ha faltado a una: si falta a la siguiente, la pierde. */
export const enPeligro = (st: St, id: string) => faltasDe(st, id) === 1;
/** Horas Zarzu de la racha. Con la aureola apagada, cero. */
export const seguidas = (st: St, id: string) => (haloOf(st, id) ? st!.hora!.st[id]?.s ?? 1 : 0);
export const parts = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')) as [string, string, string]; };
export const reloj = (ms: number) => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
/** Vuelve a pintar justo al cambiar cada segundo mientras `on`. */
export function useTick(on: boolean, skew = 0) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!on) return; let t: ReturnType<typeof setTimeout>;
    const go = () => { t = setTimeout(() => { if (!document.hidden) set((n) => n + 1); go(); }, 1000 - ((Date.now() + skew) % 1000) + 15); };
    const back = () => { if (!document.hidden) set((n) => n + 1); };
    go(); document.addEventListener('visibilitychange', back); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [on, skew]);
}

// ---------- sobres ----------
/** En la rama de prueba los sobres se marcan, para que los cromos de las pruebas no aparezcan luego en la app de verdad. */
export const PV = 'pv:', mark = () => (config().prueba ? PV : '');
export interface Sobre { key: string; code: string; group: string; day: string; gold: boolean }
/** Sobres ganados y todavía cerrados, el más antiguo primero. En la prueba, `start` distingue las horas que se empiezan a mano el mismo día. */
export function pendientes(states: (GState | null)[], a: State['album'] | undefined, pre = mark()): Sobre[] {
  return states.flatMap((st) => (st?.hora?.sobres ?? []).flatMap((s) => [false, ...(s.gold ? [true] : [])].map((gold) => ({ key: `${pre}${st!.group.code}:${s.day}${pre ? `:${s.start}` : ''}${gold ? ':o' : ''}`, code: st!.group.code, group: st!.group.name, day: s.day, gold }))))
    .filter((s) => !a?.[s.key]).sort((x, y) => x.day.localeCompare(y.day) || Number(x.gold) - Number(y.gold));
}
/** Cuántos cromos tiene el álbum. Con todos, ya no hay sobres que abrir. */
export const TOTAL = 60;
const lleno = (a: State['album'] | undefined) => new Set(Object.entries(a ?? {}).filter(([k]) => !k.startsWith(PV) || config().prueba).map(([, id]) => id)).size >= TOTAL;
export const misSobres = () => (lleno(getState().album) ? [] : pendientes(getState().grupos.map((g) => cached(g.code)), getState().album));

/** Estado de un grupo: lo guardado al instante y lo nuevo cada 30 segundos mientras la pantalla está abierta (cada 12 durante la Hora Zarzu). */
export function useGroup(g: GroupRef | undefined) {
  const [st, setSt] = useState<GState | null>(() => (g ? cached(g.code) : null)), [err, setErr] = useState(''), fast = !!running(st);
  useEffect(() => {
    if (!g) return; let live = true;
    const load = () => groupState(g).then((d) => { if (live) { setSt(d); setErr(''); } }).catch((e: Error) => live && setErr(e.message));
    const visible = () => { if (document.visibilityState === 'visible') void load(); };
    void load(); const t = setInterval(visible, fast ? 12000 : 30000); document.addEventListener('visibilitychange', visible);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', visible); };
  }, [g?.code, g?.member, fast]); // eslint-disable-line
  return { st, err, apply: setSt, reload: () => g && groupState(g).then(setSt).catch(() => {}) };
}
