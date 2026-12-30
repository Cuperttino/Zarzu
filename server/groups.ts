// Grupos de oración: amigos que se unen con un código y ven lo que reza cada uno, para animarse.
// Se guarda en Redis (Upstash, desde Vercel › Storage). Sin cuentas: cada miembro tiene un id y una clave secreta
// que solo conoce su dispositivo (y su copia en Puter). Si no hay Redis configurado, se usa memoria (solo para pruebas).
import { createHash, randomBytes } from 'node:crypto';
import { HttpError, clientIp, env, fetchWithTimeout, json } from './http.js';
import { generateVapid, sendPush, type PushSub, type Vapid } from './push.js';
import { DURA, HASTA, PERDON, attend, aviso, due, endOf, expected, faltas, fielOf, fija, goOf, golden, madridMs, mergeRacha, pick, prevDay, rachaNow, readRacha, stale, view, type Go, type Mas, type Racha } from './hora.js';

// ---------- almacenamiento ----------
interface Store {
  get(k: string): Promise<string | null>;
  set(k: string, v: string): Promise<void>;
  /** Guarda solo si no existe; devuelve si lo ha guardado. */
  setnx(k: string, v: string): Promise<boolean>;
  del(k: string): Promise<void>;
  hget(k: string, f: string): Promise<string | null>;
  hset(k: string, f: string, v: string): Promise<void>;
  /** Guarda el campo solo si no existe; devuelve si lo ha guardado. */
  hsetnx(k: string, f: string, v: string): Promise<boolean>;
  hdel(k: string, f: string): Promise<void>;
  hgetall(k: string): Promise<Record<string, string>>;
  hincr(k: string, f: string, by?: number): Promise<number>;
  lpush(k: string, v: string, keep: number): Promise<void>;
  lrange(k: string, n: number): Promise<string[]>;
  incr(k: string, ttl?: number): Promise<number>;
  expire(k: string, ttl: number): Promise<void>;
  /** Claves que encajan con un patrón («?» es una letra). Recorre toda la base de datos: solo para la página privada. */
  scan(match: string): Promise<string[]>;
}

function redisStore(url: string, token: string): Store {
  // Las órdenes que se piden a la vez (Promise.all) viajan juntas en una sola petición: más rápido y sin repetir conexiones.
  type Job = { args: (string | number)[]; ok: (v: unknown) => void; fail: (e: unknown) => void };
  let batch: Job[] = [];
  const flush = async () => {
    const jobs = batch; batch = [];
    try {
      const r = await fetchWithTimeout(`${url}/pipeline`, { method: 'POST', timeoutMs: 6000, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(jobs.map((x) => x.args)) });
      if (!r.ok) throw new Error(`redis ${r.status}`);
      const d = await r.json() as { result?: unknown; error?: string }[];
      jobs.forEach((x, n) => (d[n]?.error ? x.fail(new Error(d[n].error)) : x.ok(d[n]?.result ?? null)));
    } catch (e) { jobs.forEach((x) => x.fail(e)); }
  };
  const cmd = (...args: (string | number)[]) => new Promise<unknown>((ok, fail) => { if (!batch.length) queueMicrotask(() => void flush()); batch.push({ args, ok, fail }); });
  return {
    get: async (k) => (await cmd('GET', k)) as string | null,
    set: async (k, v) => { await cmd('SET', k, v); },
    setnx: async (k, v) => (await cmd('SET', k, v, 'NX')) === 'OK',
    del: async (k) => { await cmd('DEL', k); },
    hget: async (k, f) => (await cmd('HGET', k, f)) as string | null,
    hset: async (k, f, v) => { await cmd('HSET', k, f, v); },
    hsetnx: async (k, f, v) => Number(await cmd('HSETNX', k, f, v)) === 1,
    hdel: async (k, f) => { await cmd('HDEL', k, f); },
    hgetall: async (k) => { const a = ((await cmd('HGETALL', k)) ?? []) as string[]; const o: Record<string, string> = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return o; },
    hincr: async (k, f, by = 1) => Number(await cmd('HINCRBY', k, f, by)),
    lpush: async (k, v, keep) => { await Promise.all([cmd('LPUSH', k, v), cmd('LTRIM', k, 0, keep - 1)]); },
    lrange: async (k, n) => ((await cmd('LRANGE', k, 0, n - 1)) ?? []) as string[],
    incr: async (k, ttl) => { const [n] = await Promise.all([cmd('INCR', k), ...(ttl ? [cmd('EXPIRE', k, ttl, 'NX')] : [])]); return Number(n); },
    expire: async (k, ttl) => { await cmd('EXPIRE', k, ttl); },
    scan: async (match) => { const out = new Set<string>(); let c = '0'; do { const [n, ks] = await cmd('SCAN', c, 'MATCH', match, 'COUNT', 1000) as [string | number, string[]]; ks.forEach((k) => out.add(k)); c = String(n); } while (c !== '0'); return [...out]; },
  };
}

function memoryStore(): Store {
  const kv = new Map<string, string>(), hs = new Map<string, Map<string, string>>(), ls = new Map<string, string[]>();
  const h = (k: string) => { let m = hs.get(k); if (!m) hs.set(k, (m = new Map())); return m; };
  return {
    get: async (k) => kv.get(k) ?? null,
    set: async (k, v) => { kv.set(k, v); },
    setnx: async (k, v) => { if (kv.has(k)) return false; kv.set(k, v); return true; },
    del: async (k) => { kv.delete(k); hs.delete(k); ls.delete(k); },
    hget: async (k, f) => h(k).get(f) ?? null,
    hset: async (k, f, v) => { h(k).set(f, v); },
    hsetnx: async (k, f, v) => { if (h(k).has(f)) return false; h(k).set(f, v); return true; },
    hdel: async (k, f) => { h(k).delete(f); },
    hgetall: async (k) => Object.fromEntries(h(k)),
    hincr: async (k, f, by = 1) => { const n = Number(h(k).get(f) ?? 0) + by; h(k).set(f, String(n)); return n; },
    lpush: async (k, v, keep) => { const l = [v, ...(ls.get(k) ?? [])].slice(0, keep); ls.set(k, l); },
    lrange: async (k, n) => (ls.get(k) ?? []).slice(0, n),
    incr: async (k) => { const n = Number(kv.get(k) ?? 0) + 1; kv.set(k, String(n)); return n; },
    expire: async () => {},
    scan: async (match) => { const re = new RegExp(`^${match.replaceAll('?', '.')}$`); return [...kv.keys()].filter((k) => re.test(k)); },
  };
}

let store: Store | null = null;
const redisUrl = () => env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
const redisToken = () => env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
export const groupsConfigured = () => !!(redisUrl() && redisToken());
const db = () => (store ??= groupsConfigured() ? redisStore(redisUrl(), redisToken()) : memoryStore());
/** Solo para las pruebas: empieza con la memoria vacía. */
export const resetGroupsForTests = () => { store = memoryStore(); };
export const useRealStoreForTests = () => { store = null; };

// ---------- reglas ----------
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_MEMBERS = 30, FEED = 60, ASKS_EACH = 3, ASK_DAYS = 30, KINDS = new Set(['gospel', 'prayer', 'rosary', 'reading', 'novena', 'corona']);
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const code = () => Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');
const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const madridDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d);
/** Semana que empieza en lunes (hora de España), como «2026-12-14». */
function weekOf(day: string) { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }

export interface Member { id: string; name: string; joined: string; lastAt: string | null; lastKind: string | null; lastLabel: string | null; reading: { ref: string; label: string; at: string } | null; shareReading: boolean; total: number; days: string[]; /** Avatar elegido (los de src/data/avatares.ts); sin él sale la inicial. */ avatar?: string }
/** Una intención: algo por lo que alguien pide que recen. Vive en su propia clave, aparte de «Lo último». */
export interface Intention { id: string; m: string; name: string; text: string; at: string }
export interface FeedItem { type: 'act' | 'cheer'; m: string; name: string; kind?: string; label?: string; to?: string; toName?: string; at: string }

/** En la rama de prueba, la Hora Zarzu y las rachas se guardan aparte y solo avisan a los móviles que tienen abierta la prueba:
 *  comparte base de datos con la app publicada, y así probar no molesta a nadie ni cambia nada de verdad. */
let host = '';
/** Lo llama cada petición, por si Vercel no dice en qué entorno está: cualquier dirección suya que no sea la publicada es de prueba. */
export const setHost = (h: string) => { host = h; };
export const esPrueba = () => (env('VERCEL_ENV') ? env('VERCEL_ENV') !== 'production' : env('HORA_PRUEBA') === '1' || (host.endsWith('.vercel.app') && host !== 'zarzu.vercel.app'));
const pv = () => (esPrueba() ? 'pv:' : '');
const K = { mas: (c: string) => `${pv()}grp:${c}:hora`, horas: () => `${pv()}horas`, alarma: () => `${pv()}alarma`, group: (c: string) => `grp:${c}`, mem: (c: string) => `grp:${c}:mem`, feed: (c: string) => `grp:${c}:feed`, week: (c: string, w: string) => `grp:${c}:w:${w}`, total: (c: string) => `grp:${c}:total`, asks: (c: string) => `grp:${c}:int`, prays: (c: string) => `grp:${c}:intp`, sec: (id: string) => `sec:${id}`, push: (id: string) => `push:${id}` };

/** Solo el nombre corto de un avatar («paloma»); cualquier otra cosa se ignora. */
const avatarId = (v: unknown) => (typeof v === 'string' && /^[a-z][a-z-]{1,23}$/.test(v) ? v : undefined);
async function newMember(name: string, avatar?: unknown): Promise<{ m: Member; secret: string }> {
  const id = randomBytes(9).toString('base64url'), secret = randomBytes(24).toString('base64url');
  await db().set(K.sec(id), sha(secret));
  return { m: { id, name, joined: new Date().toISOString(), lastAt: null, lastKind: null, lastLabel: null, reading: null, shareReading: true, total: 0, days: [], ...(avatarId(avatar) ? { avatar: avatarId(avatar) } : {}) } satisfies Member as Member, secret };
}
async function auth(c: string, id: unknown, secret: unknown): Promise<Member> {
  if (typeof id !== 'string' || typeof secret !== 'string') throw new HttpError(401, 'Falta tu clave de miembro.', 'auth');
  const [h, raw] = await Promise.all([db().get(K.sec(id)), db().hget(K.mem(c), id)]);
  if (!h || h !== sha(secret) || !raw) throw new HttpError(403, 'No perteneces a este grupo.', 'forbidden');
  return JSON.parse(raw) as Member;
}
/** Tope por conexión y hora: evita que alguien llene la base de datos o pruebe códigos al azar. */
export async function limit(req: Request, what: string, max: number) {
  if ((await db().incr(`ip:${what}:${sha(clientIp(req)).slice(0, 16)}:${new Date().toISOString().slice(0, 13)}`, 3600)) > max) throw new HttpError(429, 'Demasiados intentos seguidos. Prueba dentro de un rato.', 'rate');
}
async function groupOf(c: string) {
  const raw = await db().get(K.group(c));
  if (!raw) throw new HttpError(404, 'No existe ningún grupo con ese código.', 'no_group');
  return JSON.parse(raw) as { code: string; name: string; created: string };
}
function streak(days: string[], today: string): number {
  const set = new Set(days); let n = 0; const d = new Date(`${today}T12:00:00Z`);
  if (!set.has(today)) d.setUTCDate(d.getUTCDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setUTCDate(d.getUTCDate() - 1); }
  return n;
}

/** Cristales de la vidriera del día: uno por persona como mínimo, para que se complete rezando todos. */
export const panesFor = (members: number) => (members <= 8 ? 8 : members <= 12 ? 12 : members <= 16 ? 16 : 24);
const fresh = (x: Intention) => Date.parse(x.at) > Date.now() - ASK_DAYS * 86400000;
/** Quita una intención y a quienes rezaban por ella. */
async function dropAsk(c: string, id: string, prays: Record<string, string>) {
  await Promise.all([db().hdel(K.asks(c), id), ...Object.keys(prays).filter((f) => f.startsWith(`${id}:`)).map((f) => db().hdel(K.prays(c), f))]);
}

/** El grupo tal como lo ve `me`. Todo se lee en una sola petición a Redis. */
async function state(c: string, who: Member | { id: unknown; secret: unknown }, racha?: unknown) {
  const today = madridDay(), w = weekOf(today), id = String(who.id ?? '');
  const [hash, raw, mem, week, feed, total, asks, prays, mas] = await Promise.all([db().get(K.sec(id)), db().get(K.group(c)), db().hgetall(K.mem(c)), db().hgetall(K.week(c, w)), db().lrange(K.feed(c), FEED), db().get(K.total(c)), db().hgetall(K.asks(c)), db().hgetall(K.prays(c)), db().hgetall(K.mas(c))]);
  if ('secret' in who && (!hash || typeof who.secret !== 'string' || hash !== sha(who.secret) || !mem[id])) throw new HttpError(403, 'No perteneces a este grupo.', 'forbidden');
  if (!raw) throw new HttpError(404, 'No existe ningún grupo con ese código.', 'no_group');
  const all = Object.values(mem).map((r) => JSON.parse(r) as Member), g = JSON.parse(raw) as { code: string; name: string; created: string };
  await Promise.all([ensureHora(c, g.name, all, mas, today, true), saveRacha(c, id, mas, racha, today)]);
  // Quien no comparte su lectura: los demás no ven el capítulo en ningún sitio (ni en su perfil, ni en la lista, ni en «Lo último»).
  const hidden = new Set(all.filter((m) => !m.shareReading && m.id !== id).map((m) => m.id));
  const members = all.sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''))
    .map(({ days, ...m }) => ({ ...m, ...(hidden.has(m.id) ? { reading: null, lastLabel: m.lastKind === 'reading' ? 'la Biblia' : m.lastLabel } : {}), week: Number(week[m.id] ?? 0), streak: streak(days, today),
      // Su racha de Zarzu, la misma que ve en su app. Hasta que abra la versión nueva se enseña la que consta en el grupo.
      racha: Math.max(rachaNow(mas[`z:${m.id}`], today), streak(days, today)) }));
  const items = feed.map((f) => JSON.parse(f) as FeedItem);
  // La vidriera de hoy sale de «Lo último»: cada cosa rezada hoy enciende un cristal, por orden.
  const acts = items.filter((f) => f.type === 'act' && KINDS.has(f.kind ?? '') && madridDay(new Date(f.at)) === today).reverse().sort((a, b) => a.at.localeCompare(b.at));
  const panes = panesFor(members.length);
  const weekCount = Object.values(week).reduce((s, v) => s + Number(v), 0);
  return {
    group: g, me: id, members, hora: view(mas, id, today, Date.now(), all.map((m) => m.id)),
    today: { day: today, panes, count: acts.length, lit: acts.slice(0, panes).map((f) => ({ m: f.m, name: f.name, kind: f.kind!, at: f.at })) },
    intentions: Object.values(asks).map((v) => JSON.parse(v) as Intention).filter((x) => fresh(x) && mem[x.m]).sort((a, b) => b.at.localeCompare(a.at))
      .map((x) => ({ ...x, prays: Object.keys(prays).filter((f) => f.startsWith(`${x.id}:`)).map((f) => f.slice(x.id.length + 1)), mine: prays[`${x.id}:${id}`] === today })),
    feed: items.slice(0, 40).map((f) => (f.kind === 'reading' && hidden.has(f.m) ? { ...f, label: 'la Biblia' } : f)),
    week: { start: w, count: weekCount, goal: Math.max(7, members.length * 7) }, total: Number(total ?? 0),
  };
}

// ---------- avisos (notificaciones push) ----------
// Las claves VAPID salen de las variables de entorno si las hay; si no, se crean una vez y se guardan en Redis.
let vapid: Vapid | null = null;
async function vapidKeys(): Promise<Vapid> {
  if (vapid) return vapid;
  if (env('VAPID_PUBLIC_KEY') && env('VAPID_PRIVATE_KEY')) return (vapid = { publicKey: env('VAPID_PUBLIC_KEY'), privateKey: env('VAPID_PRIVATE_KEY') });
  await db().setnx('vapid', JSON.stringify(generateVapid()));
  return (vapid = JSON.parse((await db().get('vapid'))!) as Vapid);
}
/** Solo se envían avisos a los servicios de notificaciones de los navegadores (nunca a otra dirección). */
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.microsoft\.com)$/;
function pushSub(v: unknown): PushSub {
  const s = (v ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  let u: URL; try { u = new URL(String(s.endpoint)); } catch { throw new HttpError(400, 'Suscripción no válida.', 'bad_request'); }
  const p256dh = String(s.keys?.p256dh ?? ''), auth = String(s.keys?.auth ?? '');
  if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname) || !/^[\w-]{60,120}$/.test(p256dh) || !/^[\w-]{10,40}$/.test(auth)) throw new HttpError(400, 'Suscripción no válida.', 'bad_request');
  return { endpoint: u.toString(), p256dh, auth };
}
let pushTest: ((sub: PushSub, data: object) => Promise<number>) | null = null;
export const setPushForTests = (f: typeof pushTest) => { pushTest = f; };
/** Manda un aviso a todos los dispositivos de un miembro y olvida los que ya no existen. */
async function notify(memberId: string, data: { title: string; body: string; url: string; tag?: string }, ok: (s: PushSub & { h?: string }) => boolean = () => true) {
  const subs = Object.fromEntries(Object.entries(await db().hgetall(K.push(memberId))).filter(([, v]) => ok(JSON.parse(v)))); if (!Object.keys(subs).length) return 0;
  const keys = await vapidKeys(); let sent = 0;
  await Promise.all(Object.entries(subs).map(async ([f, raw]) => {
    const st = await (pushTest ?? ((s, d) => sendPush(s, d, keys)))(JSON.parse(raw) as PushSub, data).catch(() => 0);
    if (st >= 200 && st < 300) sent++;
    if (st === 404 || st === 410) await db().hdel(K.push(memberId), f);
  }));
  return sent;
}

// ---------- La Hora Zarzu (las reglas están en hora.ts) ----------
const aqui = (s: { h?: string }) => (s.h === 'pv') === esPrueba();
const hm = (ms: number) => new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
/** Guarda un campo en la base de datos y en la copia que se está usando. */
const put = async (c: string, mas: Mas, f: string, v: string) => { mas[f] = v; await db().hset(K.mas(c), f, v); };
/** Inicio de racha para los botones de prueba: tan antiguo que no se une con nada. */
const SUELTA = '2000-01-01';
/** Avisa a los del grupo, menos a quien haya silenciado la Hora Zarzu y a `not`. */
const tell = (ids: string[], mas: Mas, c: string, text: (id: string) => { title: string; body: string }, not?: string) => Promise.all(ids.filter((id) => id !== not && mas[`nq:${id}`] !== '1').map((id) => notify(id, { ...text(id), url: `/grupos/${c}/hora`, tag: `hora-${c}` }, aqui).catch(() => 0)));

/** Prepara la hora sorpresa de hoy y, si ya ha llegado, la empieza y avisa a todos. Lo llaman el despertador y cualquiera que abra el grupo:
 *  da igual quién llegue primero, solo empieza una vez. Cambia `mas` para que quien llama vea lo último. */
async function ensureHora(c: string, name: string, members: Member[], mas: Mas, today: string, visit: boolean): Promise<boolean> {
  const now = Date.now(), jobs: Promise<unknown>[] = []; let planned = false;
  if (!mas[`at:${today}`]) {
    planned = true;
    const at = String(pick(today, now));
    mas[`at:${today}`] = (await db().hsetnx(K.mas(c), `at:${today}`, at)) ? at : (await db().hget(K.mas(c), `at:${today}`)) ?? at;
    for (const f of stale(mas, today)) { delete mas[f]; jobs.push(db().hdel(K.mas(c), f)); }
  }
  const s = due(mas, today, now); let started = false;
  if (s) started = await startHora(c, name, members, mas, today, s);
  // Lista de grupos para el despertador. Un grupo en el que no entra nadie en dos semanas deja de recibir avisos.
  const came = visit && mas.seen !== today; if (came) jobs.push(put(c, mas, 'seen', today));
  if (planned || started || came) jobs.push(db().hset(K.horas(), c, JSON.stringify({ v: mas.seen ?? today, d: today, at: Number(mas[`at:${today}`]), go: mas[`go:${today}`] ? 1 : 0 })));
  await Promise.all(jobs); return started;
}
async function startHora(c: string, name: string, members: Member[], mas: Mas, today: string, s: number): Promise<boolean> {
  const prev = Object.keys(mas).filter((k) => k.startsWith('go:') && k.slice(3) < today).map((k) => k.slice(3)).sort().pop() ?? null;
  const go: Go = { s, p: prev, e: expected(members, Date.now()) };
  if (!(await db().hsetnx(K.mas(c), `go:${today}`, JSON.stringify(go)))) { mas[`go:${today}`] = (await db().hget(K.mas(c), `go:${today}`)) ?? JSON.stringify(go); return false; }
  mas[`go:${today}`] = JSON.stringify(go);
  await tell(members.map((m) => m.id), mas, c, (id) => { const st = fielOf(mas, id); return aviso(name, st, st ? faltas(mas, st.l, today) : 0, hm(s + DURA)); });
  return true;
}
/** Quien reza durante la hora queda apuntado solo, sin pulsar nada. */
async function attendHora(c: string, me: Member, when: Date) {
  const day = madridDay(when), today = madridDay(), [mas, mem, raw] = await Promise.all([db().hgetall(K.mas(c)), db().hgetall(K.mem(c)), db().get(K.group(c))]);
  const members = Object.values(mem).map((r) => JSON.parse(r) as Member), name = raw ? (JSON.parse(raw) as { name: string }).name : '';
  await ensureHora(c, name, members, mas, today, true);
  const g = goOf(mas, day), t = when.getTime(); if (!g || t < g.s - 60000 || t > endOf(g) || mas[`a:${day}:${me.id}`]) return;
  if (!(await db().hsetnx(K.mas(c), `a:${day}:${me.id}`, when.toISOString()))) return;
  mas[`a:${day}:${me.id}`] = when.toISOString();
  await put(c, mas, `st:${me.id}`, JSON.stringify(attend(fielOf(mas, me.id), day, mas)));
  const alive = (id: string) => !!mem[id];
  if (golden(mas, day, alive) && (await db().hsetnx(K.mas(c), `gold:${day}`, '1'))) await tell(Object.keys(mem).filter((id) => mas[`a:${day}:${id}`]), mas, c, () => ({ title: '✨ ¡Estáis todos!', body: `${name} ha llegado entero a la Hora Zarzu. Corre a abrir tu sobre dorado.` }), me.id);
}
async function saveRacha(c: string, id: string, mas: Mas, v: unknown, today: string) {
  const neu = readRacha(v, today); if (!neu) return;
  const old = mas[`z:${id}`] ? JSON.parse(mas[`z:${id}`]) as Racha : null, next = JSON.stringify(mergeRacha(old, neu)); if (next !== mas[`z:${id}`]) await put(c, mas, `z:${id}`, next);
}
/** Apunta cuándo suenan las alarmas de Vercel (hoy y el último día anterior), para poder comprobar que de verdad llaman. No dice nada de la hora de ningún grupo. */
async function apunta(req: Request, day: string, now: number): Promise<{ vercel?: Toques[] }> {
  const old = JSON.parse((await db().get(K.alarma()).catch(() => null)) ?? '[]') as Toques[];
  if (!req.headers.has('x-vercel-cron-schedule')) return old.length ? { vercel: old } : {};
  const hoy = old[0]?.day === day ? old[0] : null, next = [{ day, n: (hoy?.n ?? 0) + 1, first: hoy?.first ?? hm(now), last: hm(now) }, ...old.filter((x) => x.day !== day)].slice(0, 2);
  await db().set(K.alarma(), JSON.stringify(next)).catch(() => {}); return { vercel: next };
}
interface Toques { day: string; n: number; first: string; last: string }
/** El despertador: mira todos los grupos con una sola lectura y empieza las horas que tocan. Se puede llamar las veces que se quiera. */
export async function horaTick(req: Request): Promise<Response> {
  await limit(req, 'tick', 120);
  const now = Date.now(), today = madridDay(), vercel = await apunta(req, today, now); let started = 0;
  if (now >= madridMs(today, HASTA)) return json({ ok: true, started, ...vercel });
  const all = Object.entries(await db().hgetall(K.horas())).map(([c, v]) => ({ c, ...(JSON.parse(v) as { v: string; d: string; at: number; go: number }) }));
  const at = fija(today), todo = all.filter((x) => Date.parse(today) - Date.parse(x.v) <= 14 * 86400000 && (x.d !== today || (!x.go && (at || x.at) && (at || x.at) <= now)));
  await Promise.all(todo.map(async ({ c }) => {
    const [raw, mem, mas] = await Promise.all([db().get(K.group(c)), db().hgetall(K.mem(c)), db().hgetall(K.mas(c))]);
    if (!raw || !Object.keys(mem).length) { await db().hdel(K.horas(), c); return; }
    if (await ensureHora(c, (JSON.parse(raw) as { name: string }).name, Object.values(mem).map((r) => JSON.parse(r) as Member), mas, today, false).catch((e) => { console.error(e); return false; })) started++;
  }));
  return json({ ok: true, started, ...vercel });
}

/** Lo mínimo de cada grupo para la página privada: ni códigos, ni nombres de personas, ni intenciones. Los usados hace menos, primero. */
export async function resumenGrupos(): Promise<{ nombre: string; creado: string; miembros: number; ultima: string | null }[]> {
  const all = await Promise.all((await db().scan('grp:??????')).map(async (k) => {
    const c = k.slice(4), [raw, mem] = await Promise.all([db().get(K.group(c)), db().hgetall(K.mem(c))]); if (!raw) return null;
    const g = JSON.parse(raw) as { name: string; created: string }, last = Object.values(mem).map((r) => (JSON.parse(r) as Member).lastAt ?? '').sort().pop();
    return { nombre: g.name, creado: g.created, miembros: Object.keys(mem).length, ultima: last || null };
  }));
  return all.filter((x) => x !== null).sort((a, b) => (b.ultima ?? b.creado).localeCompare(a.ultima ?? a.creado));
}

// ---------- ruta ----------
export async function groupsRoute(req: Request): Promise<Response> {
  let b: Record<string, unknown>;
  try { b = await req.json() as Record<string, unknown>; } catch { throw new HttpError(400, 'Petición no válida.', 'bad_request'); }
  const c = clean(b.code, 6).toUpperCase();
  switch (b.action) {
    case 'create': {
      const name = clean(b.name, 40), who = clean(b.memberName, 30);
      if (!name || !who) throw new HttpError(400, 'Pon un nombre al grupo y tu nombre.', 'bad_request');
      await limit(req, 'create', 10);
      let k = code(); for (let i = 0; i < 4 && (await db().get(K.group(k))); i++) k = code();
      await db().set(K.group(k), JSON.stringify({ code: k, name, created: new Date().toISOString() }));
      const { m, secret } = await newMember(who, b.avatar);
      await db().hset(K.mem(k), m.id, JSON.stringify(m));
      await db().lpush(K.feed(k), JSON.stringify({ type: 'act', m: m.id, name: who, kind: 'created', label: name, at: m.joined } satisfies FeedItem), FEED);
      return json({ ...(await state(k, m)), secret });
    }
    case 'join': {
      await limit(req, 'join', 60);
      const g = await groupOf(c), who = clean(b.memberName, 30);
      if (!who) throw new HttpError(400, 'Escribe tu nombre.', 'bad_request');
      if (Object.keys(await db().hgetall(K.mem(c))).length >= MAX_MEMBERS) throw new HttpError(409, `Este grupo ya tiene ${MAX_MEMBERS} personas.`, 'full');
      const { m, secret } = await newMember(who, b.avatar);
      await db().hset(K.mem(c), m.id, JSON.stringify(m));
      await db().lpush(K.feed(c), JSON.stringify({ type: 'act', m: m.id, name: who, kind: 'joined', label: g.name, at: m.joined } satisfies FeedItem), FEED);
      return json({ ...(await state(c, m)), secret });
    }
    case 'state': return json(await state(c, { id: b.member, secret: b.secret }, b.racha));
    case 'vapid': return json({ publicKey: (await vapidKeys()).publicKey });
    case 'push': {
      const me = await auth(c, b.member, b.secret), sub = pushSub(b.sub), mine = await db().hgetall(K.push(me.id));
      const f = sha(sub.endpoint).slice(0, 16);
      if (!mine[f] && Object.keys(mine).length >= 8) throw new HttpError(409, 'Demasiados dispositivos con avisos.', 'full');
      await db().hset(K.push(me.id), f, JSON.stringify(esPrueba() ? { ...sub, h: 'pv' } : sub));
      return json({ ok: true });
    }
    case 'unpush': {
      const me = await auth(c, b.member, b.secret);
      await db().hdel(K.push(me.id), sha(String(b.endpoint ?? '')).slice(0, 16));
      return json({ ok: true });
    }
    case 'log': {
      const me = await auth(c, b.member, b.secret), kind = clean(b.kind, 12), label = clean(b.label, 80), ref = clean(b.ref, 60);
      if (!KINDS.has(kind) || !label) throw new HttpError(400, 'Actividad no válida.', 'bad_request');
      if ((await db().incr(`rl:${me.id}:${new Date().toISOString().slice(0, 13)}`, 3600)) > 40) throw new HttpError(429, 'Demasiadas actividades seguidas.', 'rate');
      // Lo rezado sin conexión llega más tarde con su hora: se cuenta en su día (hasta tres días atrás).
      const sent = Date.parse(String(b.at ?? '')), when = sent > Date.now() - 3 * 86400000 && sent <= Date.now() ? new Date(sent) : new Date();
      const now = when.toISOString(), today = madridDay(when);
      if (b.shareReading !== undefined) me.shareReading = b.shareReading !== false;
      Object.assign(me, { ...(now >= (me.lastAt ?? '') ? { lastAt: now, lastKind: kind, lastLabel: label } : {}), total: me.total + 1, days: [...new Set([today, ...me.days])].sort().reverse().slice(0, 60) });
      if (kind === 'reading' && now >= (me.reading?.at ?? '') && /^[0-9A-Z]{3}\.\d+$/.test(ref)) me.reading = { ref, label, at: now };
      await Promise.all([
        db().hset(K.mem(c), me.id, JSON.stringify(me)),
        db().hincr(K.week(c, weekOf(today)), me.id).then(() => db().expire(K.week(c, weekOf(today)), 60 * 60 * 24 * 40)),
        db().incr(K.total(c)),
        db().lpush(K.feed(c), JSON.stringify({ type: 'act', m: me.id, name: me.name, kind, label: kind === 'reading' && !me.shareReading ? 'la Biblia' : label, at: now } satisfies FeedItem), FEED),
      ]);
      await attendHora(c, me, when).catch((e) => console.error(e)); // un fallo aquí nunca puede perder una oración
      return json({ ok: true });
    }
    // Repetir algo ya contado hoy: no suma ni sale en «Lo último», pero sirve para llegar a la Hora Zarzu.
    case 'presente': {
      const me = await auth(c, b.member, b.secret), sent = Date.parse(String(b.at ?? ''));
      if ((await db().incr(`rlh:${me.id}:${new Date().toISOString().slice(0, 13)}`, 3600)) > 60) throw new HttpError(429, 'Demasiadas actividades seguidas.', 'rate');
      await attendHora(c, me, sent > Date.now() - 3 * 86400000 && sent <= Date.now() ? new Date(sent) : new Date()); return json({ ok: true });
    }
    case 'horaPush': {
      const me = await auth(c, b.member, b.secret);
      if (b.on === false) await db().hset(K.mas(c), `nq:${me.id}`, '1'); else await db().hdel(K.mas(c), `nq:${me.id}`);
      return json(await state(c, me));
    }
    // Botones que solo existen en la rama de prueba: para no tener que esperar a la hora sorpresa.
    case 'horaTest': {
      if (!esPrueba()) throw new HttpError(404, 'Solo está en la rama de prueba.', 'not_found');
      const me = await auth(c, b.member, b.secret), today = madridDay();
      if (b.what === 'sorpresa') await new Promise((r) => setTimeout(r, Math.min(Number(b.ms) || Infinity, 12000 + Math.random() * 28000)));
      const [mas, mem, g] = await Promise.all([db().hgetall(K.mas(c)), db().hgetall(K.mem(c)), groupOf(c)]), members = Object.values(mem).map((r) => JSON.parse(r) as Member), go = goOf(mas, today);
      if (b.what === 'ya' || b.what === 'sorpresa') {
        for (const k of Object.keys(mas)) if (k === `go:${today}` || k === `gold:${today}` || k.startsWith(`a:${today}:`)) { delete mas[k]; await db().hdel(K.mas(c), k); }
        await startHora(c, g.name, members, mas, today, Date.now());
      } else if (go && b.what === 'acabar') await put(c, mas, `go:${today}`, JSON.stringify({ ...go, x: Date.now() }));
      else if (go && b.what === 'todos') {
        for (const m of members) if (!mas[`a:${today}:${m.id}`] && m.id !== me.id) { await put(c, mas, `a:${today}:${m.id}`, new Date().toISOString()); await put(c, mas, `st:${m.id}`, JSON.stringify(attend(fielOf(mas, m.id), today, mas))); }
        await put(c, mas, `gold:${today}`, '1');
      } else if (b.what === 'fase') {
        const n = Math.max(1, Math.min(99, Number(b.n) || 1)), day = today; if (!go) await put(c, mas, `go:${today}`, JSON.stringify({ s: Date.now() - DURA, p: null, e: [], x: Date.now() } satisfies Go));
        await put(c, mas, `a:${day}:${me.id}`, new Date().toISOString()); await put(c, mas, `st:${me.id}`, JSON.stringify({ l: day, f: SUELTA, s: n, n, b: n }));
      } else if (b.what === 'faltar') { // como si hubieras faltado a las últimas `n`
        const fin = (d: string) => JSON.stringify({ s: madridMs(d, 12), p: null, e: [], x: madridMs(d, 13) } satisfies Go), s = Math.max(1, fielOf(mas, me.id)?.s ?? 1); let d = today, n = Math.max(1, Math.min(3, Number(b.n) || 1));
        for (; n > 0; d = prevDay(d)) { if (!PERDON.has(d)) n--; if (!mas[`go:${d}`]) await put(c, mas, `go:${d}`, fin(d)); if (d === today) await put(c, mas, `go:${d}`, JSON.stringify({ ...goOf(mas, d)!, x: Math.min(Date.now(), endOf(goOf(mas, d)!)) })); delete mas[`a:${d}:${me.id}`]; await db().hdel(K.mas(c), `a:${d}:${me.id}`); }
        if (!mas[`go:${d}`]) await put(c, mas, `go:${d}`, fin(d)); await put(c, mas, `a:${d}:${me.id}`, new Date(madridMs(d, 12)).toISOString()); await put(c, mas, `st:${me.id}`, JSON.stringify({ l: d, f: SUELTA, s, n: s, b: s }));
      }
      return json(await state(c, me));
    }
    case 'cheer': {
      const me = await auth(c, b.member, b.secret), to = clean(b.to, 20), raw = await db().hget(K.mem(c), to);
      if (!raw || to === me.id) throw new HttpError(400, 'No se puede animar a esa persona.', 'bad_request');
      if ((await db().incr(`rlc:${me.id}:${to}:${madridDay()}`, 86400)) > 1) throw new HttpError(429, 'Ya le has animado hoy.', 'rate');
      const other = JSON.parse(raw) as Member;
      await db().lpush(K.feed(c), JSON.stringify({ type: 'cheer', m: me.id, name: me.name, to, toName: other.name, at: new Date().toISOString() } satisfies FeedItem), FEED);
      const g = await groupOf(c);
      const sent = await notify(to, { title: `${me.name} te anima a rezar`, body: `Desde tu grupo «${g.name}». Haz una pausa y reza un momento.`, url: `/grupos/${c}` }).catch(() => 0);
      return json({ ok: true, notified: sent > 0 });
    }
    case 'ask': {
      const me = await auth(c, b.member, b.secret), text = clean(b.text, 160);
      if (text.length < 3) throw new HttpError(400, 'Escribe por qué quieres que recen.', 'bad_request');
      if ((await db().incr(`rla:${me.id}:${madridDay()}`, 86400)) > 10) throw new HttpError(429, 'Has pedido oración muchas veces hoy. Prueba mañana.', 'rate');
      const [asks, prays] = await Promise.all([db().hgetall(K.asks(c)), db().hgetall(K.prays(c))]);
      const all = Object.values(asks).map((v) => JSON.parse(v) as Intention), old = all.filter((x) => !fresh(x));
      if (all.filter((x) => fresh(x) && x.m === me.id).length >= ASKS_EACH) throw new HttpError(409, `Ya tienes ${ASKS_EACH} intenciones en el grupo. Quita una para pedir otra.`, 'full');
      const x: Intention = { id: randomBytes(6).toString('hex'), m: me.id, name: me.name, text, at: new Date().toISOString() };
      await Promise.all([db().hset(K.asks(c), x.id, JSON.stringify(x)).then(() => db().expire(K.asks(c), 86400 * (ASK_DAYS + 5))), ...old.map((o) => dropAsk(c, o.id, prays))]);
      return json(await state(c, me));
    }
    case 'unask': {
      const me = await auth(c, b.member, b.secret), id = clean(b.id, 12), [raw, prays] = await Promise.all([db().hget(K.asks(c), id), db().hgetall(K.prays(c))]);
      if (raw && (JSON.parse(raw) as Intention).m !== me.id) throw new HttpError(403, 'Solo puede quitarla quien la pidió.', 'forbidden');
      if (raw) await dropAsk(c, id, prays);
      return json(await state(c, me));
    }
    case 'pray': {
      const me = await auth(c, b.member, b.secret), id = clean(b.id, 12), raw = await db().hget(K.asks(c), id), x = raw ? JSON.parse(raw) as Intention : null;
      if (!x || !fresh(x)) throw new HttpError(404, 'Esta intención ya no está en el grupo.', 'no_intention');
      if (x.m === me.id) throw new HttpError(400, 'Es tu intención: los demás rezan por ella.', 'bad_request');
      // Una vez al día por intención: así quien la pidió recibe un solo aviso de cada persona al día.
      const first = (await db().incr(`rlp:${id}:${me.id}:${madridDay()}`, 86400)) === 1;
      let sent = 0;
      if (first) {
        await db().hset(K.prays(c), `${id}:${me.id}`, madridDay()); await db().expire(K.prays(c), 86400 * (ASK_DAYS + 5));
        const g = await groupOf(c);
        sent = await notify(x.m, { title: `${me.name} reza por tu intención`, body: `Desde tu grupo «${g.name}».`, url: `/grupos/${c}`, tag: `reza-${me.id}-${x.id}` }).catch(() => 0);
      }
      return json({ ...(await state(c, me)), notified: sent > 0 });
    }
    case 'settings': {
      const me = await auth(c, b.member, b.secret);
      if (typeof b.shareReading === 'boolean') me.shareReading = b.shareReading;
      const n = clean(b.memberName, 30); if (n) me.name = n;
      if (typeof b.avatar === 'string') me.avatar = avatarId(b.avatar);
      await db().hset(K.mem(c), me.id, JSON.stringify(me));
      return json({ ok: true });
    }
    case 'leave': {
      const me = await auth(c, b.member, b.secret);
      const [asks, prays] = await Promise.all([db().hgetall(K.asks(c)), db().hgetall(K.prays(c))]);
      const mine = Object.values(asks).map((v) => JSON.parse(v) as Intention).filter((x) => x.m === me.id);
      await Promise.all([db().hdel(K.mem(c), me.id), db().del(K.sec(me.id)), db().del(K.push(me.id)), ...mine.map((x) => dropAsk(c, x.id, prays)), ...Object.keys(prays).filter((f) => f.endsWith(`:${me.id}`)).map((f) => db().hdel(K.prays(c), f)), ...['st', 'z', 'nq'].map((k) => db().hdel(K.mas(c), `${k}:${me.id}`))]);
      return json({ ok: true });
    }
  }
  throw new HttpError(400, 'Acción no válida.', 'bad_request');
}
