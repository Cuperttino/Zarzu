/** Enrutado, peticiones a la API con respaldo, recordatorios, compartir imagen y utilidades. */
import { reduced } from './motion.ts';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { config } from './supabase.ts';
import { getState, saveProfile, type Reminder } from './store.ts';
import { remindersIcs } from './reminders.ts';
import { token, getSession } from './supabase.ts';
import { b64ToBytes, store } from './local.ts';
import { LOGO_CROSS, LOGO_FLAME, LOGO_WORD } from '../data/logo.ts';
import { beadCentre, petalPath } from '../components/Rose.tsx';

// ---------- rutas ----------
const PREVIEW = typeof __PREVIEW__ !== 'undefined' && __PREVIEW__;
let memPath = '/';
const memStack: string[] = [];
let depth = 0;
const subs = new Set<() => void>();
const current = () => (PREVIEW ? memPath : location.pathname + location.search);
// Dirección del cambio de pantalla, para animarlo: pestaña a izquierda o derecha, avanzar, volver o fundido.
const TAB_ORDER = ['', 'oracion', 'biblia', 'descubrir', 'perfil', 'todo'];
const tabOf = (p: string) => { const s = p.split('?')[0].split('/')[1] ?? ''; return s === 'liturgia' ? 0 : s === 'grupos' || s === 'adviento' ? 1 : s === 'privacidad' ? 4 : TAB_ORDER.indexOf(s); };
export type NavDir = 'left' | 'right' | 'forward' | 'back' | 'fade';
export let navDir: NavDir = 'fade';
/** iPhone y iPad (también el iPad que se presenta como Mac). */
export const isIOS = () => typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
if (typeof document !== 'undefined' && isIOS()) document.documentElement.classList.add('ios');
/** Obliga a Safari del iPhone a volver a pintar: a veces, tras un cambio sin que toques la pantalla,
 *  se queda del color del fondo hasta el siguiente toque. Un desplazamiento de 1 px lo despierta. */
export function repaint() {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const y = window.scrollY; window.scrollTo(window.scrollX, y + 1); window.scrollTo(window.scrollX, y);
    // Opacidad y no transform: un transform en la página hace que la barra de abajo y lo fijo salten de sitio.
    const root = document.documentElement; root.style.opacity = '0.999';
    requestAnimationFrame(() => { root.style.opacity = ''; });
  }));
}
/** Color de la banda de arriba de la página que se deja, para fundirlo con el de la nueva. */
export let prevBand = '';
function render(dir: NavDir, update: () => void, after?: () => void) {
  navDir = dir;
  const band = document.querySelector('main .band-bar, main .hero'); prevBand = band ? getComputedStyle(band).backgroundColor : '';
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> } };
  document.documentElement.dataset.nav = dir;
  // En iPhone y iPad la transición del navegador a veces se atasca y deja la pantalla del color del fondo
  // hasta que la tocas: allí se usa la animación propia de la app (más suave) y se fuerza a pintar.
  // Todo en el mismo instante (cambio de pantalla y posición): así no se ve un momento la pantalla en otro sitio.
  if (isIOS()) { flushSync(update); after?.(); repaint(); return; }
  if (doc.startViewTransition && !reduced()) {
    document.documentElement.classList.add('vt');
    const vt = doc.startViewTransition(() => { flushSync(update); after?.(); }) as ReturnType<NonNullable<typeof doc.startViewTransition>> & { skipTransition?: () => void };
    [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p?.catch(() => {}));
    // Si en algún navegador se atasca, se corta a los 0,8 s y se ve la pantalla nueva tal cual.
    const t = setTimeout(() => vt.skipTransition?.(), 800); vt.finished.then(() => clearTimeout(t), () => clearTimeout(t));
  }
  else { flushSync(update); after?.(); }
}
const samePath = (x: string, y: string) => { try { return decodeURI(x).replace(/\/$/, '') === decodeURI(y).replace(/\/$/, ''); } catch { return x === y; } };
// Antes de cambiar de pantalla se espera (muy poco) a que esté descargada: así no se ve una pantalla vacía.
let prepare: (path: string) => Promise<unknown> | null = () => null;
export const setPrepare = (f: typeof prepare) => { prepare = f; };
let turn = 0;
function whenReady(path: string, go: () => void) {
  const p = prepare(path), mine = ++turn; if (!p) { go(); return; }
  const once = () => { if (mine === turn) { turn++; go(); } };
  p.then(once, once); setTimeout(once, 2500);
}
// Hay una versión nueva instalada: se estrena al cambiar de pantalla, nunca a mitad de una oración o mientras escribes.
let updateReady = false;
export const markUpdateReady = () => { updateReady = true; };
export function navigate(to: string, replace = false) {
  const from = current();
  // Si ya estás en esa pantalla (por ejemplo, tocas «Biblia» estando en la Biblia), no se hace nada.
  if (!replace && samePath(from || '/', to || '/')) return;
  if (updateReady && !PREVIEW) { if (replace) location.replace(to); else location.assign(to); return; }
  whenReady(to, () => go(from, to, replace));
}
function go(from: string, to: string, replace: boolean) {
  const a = tabOf(from), b = tabOf(to);
  const dir: NavDir = a !== b && a >= 0 && b >= 0 && from.split('/').length <= 2 && to.split('/').length <= 2 ? (b > a ? 'right' : 'left') : replace ? 'fade' : a !== b && to.split('?')[0].split('/').length <= 2 ? 'fade' : 'forward';
  render(dir, () => {
    if (PREVIEW) { if (!replace) memStack.push(memPath); memPath = to; }
    else { saveScroll(); key = newKey(); if (replace) history.replaceState({ k: key }, '', to); else { history.pushState({ k: key }, '', to); depth++; } }
    scrollTo(0, 0);
    subs.forEach((f) => f());
  });
}
// Al volver atrás, cada pantalla vuelve a donde la dejaste. Lo hace la app y no el navegador, y en el mismo
// instante en que aparece la pantalla: si lo hiciera el navegador, se vería un momento otra parte de la página.
const scrolls = new Map<string, number>();
const newKey = () => Math.random().toString(36).slice(2, 10);
let key = '';
const saveScroll = () => { if (key) scrolls.set(key, scrollY); };
if (!PREVIEW && typeof history !== 'undefined') {
  try { history.scrollRestoration = 'manual'; } catch {}
  key = (history.state as { k?: string } | null)?.k ?? newKey();
  try { history.replaceState({ ...(history.state ?? {}), k: key }, ''); } catch {}
  addEventListener('popstate', (e: PopStateEvent) => {
    depth = Math.max(0, depth - 1); saveScroll();
    key = (e.state as { k?: string } | null)?.k ?? newKey();
    if (updateReady) { location.reload(); return; }
    const y = scrolls.get(key) ?? 0;
    whenReady(current(), () => render('back', () => subs.forEach((f) => f()), () => scrollTo(0, y)));
  });
}
export const usePath = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, current);
export function goBack(fallback: string) {
  if (PREVIEW) { render('back', () => { memPath = memStack.pop() ?? fallback; scrollTo(0, 0); subs.forEach((f) => f()); }); return; }
  if (depth > 0) history.back(); else navigate(fallback, true);
}

// ---------- API con copia de respaldo ----------
export interface Loaded<T> { data: T | null; error: string | null; loading: boolean; stale: boolean; savedAt: number | null; reload: () => void }
export class ApiError extends Error { constructor(msg: string, public code: string, public status: number) { super(msg); } }

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (PREVIEW) throw new ApiError('Esta función necesita el servidor de la app publicada.', 'preview', 0);
  let r: Response;
  try { r = await fetch(path, init); } catch { throw new ApiError('Sin conexión.', 'offline', 0); }
  const isJson = (r.headers.get('content-type') ?? '').includes('json');
  if (!isJson) throw new ApiError('El servidor no ha respondido correctamente.', 'bad_response', r.status);
  const j = await r.json();
  if (!r.ok) throw new ApiError(j.error ?? 'No se ha podido completar.', j.code ?? 'error', r.status);
  return j as T;
}
/** Carga con respaldo en el dispositivo: si falla la red, muestra la última copia indicando su antigüedad. */
export function useCached<T>(key: string | null, path: string | null): Loaded<T> {
  const read = () => { if (!key) return null; try { return JSON.parse(localStorage.getItem(`zarzu.c.${key}`) ?? 'null') as { at: number; v: T } | null; } catch { return null; } };
  const [nonce, setNonce] = useState(0);
  const [st, setSt] = useState<{ data: T | null; error: string | null; loading: boolean; stale: boolean; savedAt: number | null }>(() => { const c = read(); return { data: c?.v ?? null, error: null, loading: true, stale: false, savedAt: c?.at ?? null }; });
  const same = useRef(true); // al abrir la pantalla ya está leída: no hace falta leerla y pintarla dos veces
  useEffect(() => {
    if (!path) { same.current = false; setSt((s) => (s.loading ? { ...s, loading: false } : s)); return; }
    let live = true;
    if (same.current) same.current = false; else { const c = read(); setSt({ data: c?.v ?? null, error: null, loading: true, stale: false, savedAt: c?.at ?? null }); }
    api<T>(path).then((v) => {
      if (!live) return;
      store(`zarzu.c.${key}`, JSON.stringify({ at: Date.now(), v }));
      setSt({ data: v, error: null, loading: false, stale: false, savedAt: Date.now() });
    }).catch((e: Error) => { if (live) setSt((s) => ({ ...s, error: e.message, loading: false, stale: !!s.data })); });
    return () => { live = false; };
  }, [key, path, nonce]);
  return { ...st, reload: () => setNonce((n) => n + 1) };
}
/**
 * Carga asíncrona. Con `key`, el resultado se guarda en memoria y al volver a la pantalla se pinta al instante,
 * sin pasar por el estado de carga (evita el parpadeo al volver a Inicio).
 */
const memo = new Map<string, unknown>();
/** Deja un dato listo en memoria antes de que se abra la pantalla que lo usa. */
export const prime = <T,>(key: string, fn: () => Promise<T>) => (memo.has(key) ? Promise.resolve() : fn().then((v) => { memo.set(key, v); }, () => {}));
export function usePromise<T>(fn: () => Promise<T>, deps: unknown[], key?: string) {
  const hit = key !== undefined && memo.has(key);
  const [st, setSt] = useState<{ data: T | null; error: string | null; loading: boolean }>(() => hit ? { data: memo.get(key!) as T, error: null, loading: false } : { data: null, error: null, loading: true });
  useEffect(() => {
    if (key !== undefined && memo.has(key)) { const data = memo.get(key) as T; setSt((s) => (s.data === data && !s.loading ? s : { data, error: null, loading: false })); return; }
    let live = true; setSt((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => { if (key !== undefined) memo.set(key, data); if (live) setSt({ data, error: null, loading: false }); }).catch((e: Error) => live && setSt({ data: null, error: e.message, loading: false }));
    return () => { live = false; };
    // eslint-disable-next-line
  }, deps);
  return st;
}

// ---------- geografía ----------
export const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const R = 6371, r = Math.PI / 180, x = (b.lat - a.lat) * r, y = (b.lon - a.lon) * r;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(y / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
export const fmtKm = (d: number) => (d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(d < 10 ? 1 : 0).replace('.', ',')} km`);
export const directionsUrl = (lat: number, lon: number, name: string) => /iPhone|iPad|Mac/.test(navigator.userAgent)
  ? `https://maps.apple.com/?daddr=${lat},${lon}&q=${encodeURIComponent(name)}`
  : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

// ---------- imagen para compartir ----------
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
export async function shareImage(opts: { text: string; reference: string; kicker?: string; filename?: string }): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  await Promise.all([document.fonts.load('500 48px Literata'), document.fonts.load('800 44px Unbounded'), document.fonts.load('600 30px Onest')]).catch(() => {});
  // Fondo de vidriera: el rosetón encendido asoma por la esquina de abajo.
  x.fillStyle = '#5f1221'; x.fillRect(0, 0, W, H);
  const glass = ['#f5cf62', '#f7b7c2', '#f79a80', '#dcbdec', '#edd3a6', '#f79a80', '#edd3a6', '#dcbdec'];
  x.save(); x.translate(W - 560, H - 520); x.scale(2.55, 2.55);
  glass.forEach((c, i) => { x.fillStyle = c; x.fill(new Path2D(petalPath(i))); const b = beadCentre(i); x.fillStyle = '#7c2435'; x.beginPath(); x.arc(b.x, b.y, 9, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = '#fff'; x.beginPath(); x.arc(170, 170, 43, 0, Math.PI * 2); x.fill();
  x.translate(170 - 50 * 72 / 149.6, 134); x.scale(72 / 149.6, 72 / 149.6); x.fillStyle = '#d1a935'; x.fill(new Path2D(LOGO_CROSS)); x.fillStyle = '#6b1423'; x.fill(new Path2D(LOGO_FLAME)); x.restore();
  x.textAlign = 'left';
  let size = 88, lines: string[] = [];
  for (; size >= 38; size -= 2) { x.font = `500 ${size}px Literata, Georgia, serif`; lines = wrap(x, opts.text, W - 168); if (lines.length * size * 1.3 < 640) break; }
  let y = 96;
  if (opts.kicker) { x.font = '600 34px Onest, Arial, sans-serif'; x.fillStyle = '#e3b9b6'; x.fillText(opts.kicker, 84, y + 26); y += 70; }
  y += size;
  x.font = `500 ${size}px Literata, Georgia, serif`; x.fillStyle = '#ffffff'; for (const l of lines) { x.fillText(l, 84, y); y += size * 1.3; }
  x.font = '800 40px Unbounded, Arial, sans-serif'; x.fillStyle = '#f5cf62'; for (const l of wrap(x, opts.reference, W - 168).slice(0, 2)) { x.fillText(l, 84, y + 20); y += 52; }
  x.save(); x.translate(84, H - 150); x.scale(2.3, 2.3); x.fillStyle = '#ffffff'; x.fill(new Path2D(LOGO_WORD)); x.restore();
  const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
  const file = new File([blob], opts.filename ?? 'zarzu.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `${opts.reference}` }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  if (PREVIEW) {
    const d = await (window as unknown as { claude?: { use(n: string): Promise<{ save(o: { filename: string; data: Blob }): Promise<unknown> } | null> } }).claude?.use('downloads');
    if (!d) throw new Error('sin descargas');
    await d.save({ filename: file.name, data: blob });
    return 'downloaded';
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return 'downloaded';
}

// ---------- recordatorios ----------
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export async function enablePush(): Promise<string | null> {
  if (!pushSupported()) return /iPhone|iPad/.test(navigator.userAgent) ? 'En iPhone, primero añade Zarzu a la pantalla de inicio desde Safari.' : 'Este navegador no admite notificaciones.';
  if (!config().pushPublicKey) return 'Los recordatorios todavía no están configurados en este servidor.';
  if (!getSession()) return 'Inicia sesión para recibir recordatorios.';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'Has rechazado el permiso. Puedes cambiarlo en los ajustes del navegador.';
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(config().pushPublicKey!) });
  const k = sub.toJSON().keys!;
  const { rest } = await import('./supabase.ts');
  await rest('push_subscriptions', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { endpoint: sub.endpoint, user_id: getSession()!.user.id, p256dh: k.p256dh, auth: k.auth } });
  saveProfile({ notifications: { ...getState().notifications, enabled: true } });
  return null;
}
export async function disablePush() {
  saveProfile({ notifications: { ...getState().notifications, enabled: false } });
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { const { rest } = await import('./supabase.ts'); await rest(`push_subscriptions?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' }); await sub.unsubscribe(); } } catch {}
}
export const authHeader = async (): Promise<Record<string, string>> => { const t = await token(); return t ? { authorization: `Bearer ${t}` } : {}; };

export function downloadReminders(reminders: Reminder[], name: string) {
  const blob = new Blob([remindersIcs(reminders, name)], { type: 'text/calendar' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'recordatorios-zarzu.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- calendario .ics ----------
export function downloadIcs(name: string, events: { date: string; title: string; note?: string }[]) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1');
  const body = events.map((e, i) => { const d = e.date.replaceAll('-', ''); const dt = new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6) + 1); const n = `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`; return `BEGIN:VEVENT\r\nUID:${d}-${i}@zarzu\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${n}\r\nSUMMARY:${esc(e.title)}${e.note ? `\r\nDESCRIPTION:${esc(e.note)}` : ''}\r\nTRANSP:TRANSPARENT\r\nEND:VEVENT`; }).join('\r\n');
  const blob = new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zarzu//ES\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:Calendario litúrgico\r\n${body}\r\nEND:VCALENDAR\r\n`], { type: 'text/calendar' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
