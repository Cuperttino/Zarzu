// Grupos de oración: amigos que se unen con un código y ven lo que reza cada uno, para animarse.
// Se guarda en Redis (Upstash, desde Vercel › Storage). Sin cuentas: cada miembro tiene un id y una clave secreta
// que solo conoce su dispositivo (y su copia en Puter). Si no hay Redis configurado, se usa memoria (solo para pruebas).
import { createHash, randomBytes } from 'node:crypto';
import { HttpError, env, json } from './http.js';
import { generateVapid, sendPush, type PushSub, type Vapid } from './push.js';

// ---------- almacenamiento ----------
interface Store {
  get(k: string): Promise<string | null>;
  set(k: string, v: string): Promise<void>;
  /** Guarda solo si no existe; devuelve si lo ha guardado. */
  setnx(k: string, v: string): Promise<boolean>;
  del(k: string): Promise<void>;
  hget(k: string, f: string): Promise<string | null>;
  hset(k: string, f: string, v: string): Promise<void>;
  hdel(k: string, f: string): Promise<void>;
  hgetall(k: string): Promise<Record<string, string>>;
  hincr(k: string, f: string, by?: number): Promise<number>;
  lpush(k: string, v: string, keep: number): Promise<void>;
  lrange(k: string, n: number): Promise<string[]>;
  incr(k: string, ttl?: number): Promise<number>;
  expire(k: string, ttl: number): Promise<void>;
}

function redisStore(url: string, token: string): Store {
  const cmd = async (...args: (string | number)[]) => {
    const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(args) });
    const d = await r.json() as { result?: unknown; error?: string };
    if (!r.ok || d.error) throw new Error(d.error || `redis ${r.status}`);
    return d.result;
  };
  const pipe = async (cmds: (string | number)[][]) => {
    const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
    if (!r.ok) throw new Error(`redis ${r.status}`);
    return (await r.json() as { result: unknown }[]).map((x) => x.result);
  };
  return {
    get: async (k) => (await cmd('GET', k)) as string | null,
    set: async (k, v) => { await cmd('SET', k, v); },
    setnx: async (k, v) => (await cmd('SET', k, v, 'NX')) === 'OK',
    del: async (k) => { await cmd('DEL', k); },
    hget: async (k, f) => (await cmd('HGET', k, f)) as string | null,
    hset: async (k, f, v) => { await cmd('HSET', k, f, v); },
    hdel: async (k, f) => { await cmd('HDEL', k, f); },
    hgetall: async (k) => { const a = ((await cmd('HGETALL', k)) ?? []) as string[]; const o: Record<string, string> = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return o; },
    hincr: async (k, f, by = 1) => Number(await cmd('HINCRBY', k, f, by)),
    lpush: async (k, v, keep) => { await pipe([['LPUSH', k, v], ['LTRIM', k, 0, keep - 1]]); },
    lrange: async (k, n) => ((await cmd('LRANGE', k, 0, n - 1)) ?? []) as string[],
    incr: async (k, ttl) => { const [n] = await pipe(ttl ? [['INCR', k], ['EXPIRE', k, ttl, 'NX']] : [['INCR', k]]); return Number(n); },
    expire: async (k, ttl) => { await cmd('EXPIRE', k, ttl); },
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
    hdel: async (k, f) => { h(k).delete(f); },
    hgetall: async (k) => Object.fromEntries(h(k)),
    hincr: async (k, f, by = 1) => { const n = Number(h(k).get(f) ?? 0) + by; h(k).set(f, String(n)); return n; },
    lpush: async (k, v, keep) => { const l = [v, ...(ls.get(k) ?? [])].slice(0, keep); ls.set(k, l); },
    lrange: async (k, n) => (ls.get(k) ?? []).slice(0, n),
    incr: async (k) => { const n = Number(kv.get(k) ?? 0) + 1; kv.set(k, String(n)); return n; },
    expire: async () => {},
  };
}

let store: Store | null = null;
const redisUrl = () => env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
const redisToken = () => env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
export const groupsConfigured = () => !!(redisUrl() && redisToken());
const db = () => (store ??= groupsConfigured() ? redisStore(redisUrl(), redisToken()) : memoryStore());
/** Solo para las pruebas: empieza con la memoria vacía. */
export const resetGroupsForTests = () => { store = memoryStore(); };

// ---------- reglas ----------
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_MEMBERS = 30, FEED = 60, KINDS = new Set(['gospel', 'prayer', 'rosary', 'reading', 'novena', 'corona']);
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const code = () => Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');
const clean = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const madridDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d);
/** Semana que empieza en lunes (hora de España), como «2026-12-14». */
function weekOf(day: string) { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }

export interface Member { id: string; name: string; joined: string; lastAt: string | null; lastKind: string | null; lastLabel: string | null; reading: { ref: string; label: string; at: string } | null; shareReading: boolean; total: number; days: string[] }
export interface FeedItem { type: 'act' | 'cheer'; m: string; name: string; kind?: string; label?: string; to?: string; toName?: string; at: string }

const K = { group: (c: string) => `grp:${c}`, mem: (c: string) => `grp:${c}:mem`, feed: (c: string) => `grp:${c}:feed`, week: (c: string, w: string) => `grp:${c}:w:${w}`, total: (c: string) => `grp:${c}:total`, sec: (id: string) => `sec:${id}`, push: (id: string) => `push:${id}` };

async function newMember(name: string): Promise<{ m: Member; secret: string }> {
  const id = randomBytes(9).toString('base64url'), secret = randomBytes(24).toString('base64url');
  await db().set(K.sec(id), sha(secret));
  return { m: { id, name, joined: new Date().toISOString(), lastAt: null, lastKind: null, lastLabel: null, reading: null, shareReading: true, total: 0, days: [] }, secret };
}
async function auth(c: string, id: unknown, secret: unknown): Promise<Member> {
  if (typeof id !== 'string' || typeof secret !== 'string') throw new HttpError(401, 'Falta tu clave de miembro.', 'auth');
  const [h, raw] = await Promise.all([db().get(K.sec(id)), db().hget(K.mem(c), id)]);
  if (!h || h !== sha(secret) || !raw) throw new HttpError(403, 'No perteneces a este grupo.', 'forbidden');
  return JSON.parse(raw) as Member;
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

async function state(c: string, me: Member) {
  const g = await groupOf(c), today = madridDay(), w = weekOf(today);
  const [mem, week, feed, total] = await Promise.all([db().hgetall(K.mem(c)), db().hgetall(K.week(c, w)), db().lrange(K.feed(c), 40), db().get(K.total(c))]);
  const members = Object.values(mem).map((r) => JSON.parse(r) as Member).sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''))
    .map(({ days, reading, shareReading, ...m }) => ({ ...m, reading: shareReading || m.id === me.id ? reading : null, shareReading, week: Number(week[m.id] ?? 0), streak: streak(days, today) }));
  const weekCount = Object.values(week).reduce((s, v) => s + Number(v), 0);
  return { group: g, me: me.id, members, feed: feed.map((f) => JSON.parse(f) as FeedItem), week: { start: w, count: weekCount, goal: Math.max(7, members.length * 7) }, total: Number(total ?? 0) };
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
async function notify(memberId: string, data: { title: string; body: string; url: string }) {
  const subs = await db().hgetall(K.push(memberId)); if (!Object.keys(subs).length) return 0;
  const keys = await vapidKeys(); let sent = 0;
  await Promise.all(Object.entries(subs).map(async ([f, raw]) => {
    const st = await (pushTest ?? ((s, d) => sendPush(s, d, keys)))(JSON.parse(raw) as PushSub, data).catch(() => 0);
    if (st >= 200 && st < 300) sent++;
    if (st === 404 || st === 410) await db().hdel(K.push(memberId), f);
  }));
  return sent;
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
      let k = code(); for (let i = 0; i < 4 && (await db().get(K.group(k))); i++) k = code();
      await db().set(K.group(k), JSON.stringify({ code: k, name, created: new Date().toISOString() }));
      const { m, secret } = await newMember(who);
      await db().hset(K.mem(k), m.id, JSON.stringify(m));
      await db().lpush(K.feed(k), JSON.stringify({ type: 'act', m: m.id, name: who, kind: 'created', label: name, at: m.joined } satisfies FeedItem), FEED);
      return json({ ...(await state(k, m)), secret });
    }
    case 'join': {
      const g = await groupOf(c), who = clean(b.memberName, 30);
      if (!who) throw new HttpError(400, 'Escribe tu nombre.', 'bad_request');
      if (Object.keys(await db().hgetall(K.mem(c))).length >= MAX_MEMBERS) throw new HttpError(409, `Este grupo ya tiene ${MAX_MEMBERS} personas.`, 'full');
      const { m, secret } = await newMember(who);
      await db().hset(K.mem(c), m.id, JSON.stringify(m));
      await db().lpush(K.feed(c), JSON.stringify({ type: 'act', m: m.id, name: who, kind: 'joined', label: g.name, at: m.joined } satisfies FeedItem), FEED);
      return json({ ...(await state(c, m)), secret });
    }
    case 'state': return json(await state(c, await auth(c, b.member, b.secret)));
    case 'vapid': return json({ publicKey: (await vapidKeys()).publicKey });
    case 'push': {
      const me = await auth(c, b.member, b.secret), sub = pushSub(b.sub), mine = await db().hgetall(K.push(me.id));
      const f = sha(sub.endpoint).slice(0, 16);
      if (!mine[f] && Object.keys(mine).length >= 8) throw new HttpError(409, 'Demasiados dispositivos con avisos.', 'full');
      await db().hset(K.push(me.id), f, JSON.stringify(sub));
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
      const now = new Date().toISOString(), today = madridDay();
      if (b.shareReading !== undefined) me.shareReading = b.shareReading !== false;
      Object.assign(me, { lastAt: now, lastKind: kind, lastLabel: label, total: me.total + 1, days: [...new Set([today, ...me.days])].slice(0, 60) });
      if (kind === 'reading' && /^[0-9A-Z]{3}\.\d+$/.test(ref)) me.reading = { ref, label, at: now };
      await Promise.all([
        db().hset(K.mem(c), me.id, JSON.stringify(me)),
        db().hincr(K.week(c, weekOf(today)), me.id).then(() => db().expire(K.week(c, weekOf(today)), 60 * 60 * 24 * 40)),
        db().incr(K.total(c)),
        db().lpush(K.feed(c), JSON.stringify({ type: 'act', m: me.id, name: me.name, kind, label: kind === 'reading' && !me.shareReading ? 'la Biblia' : label, at: now } satisfies FeedItem), FEED),
      ]);
      return json({ ok: true });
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
    case 'settings': {
      const me = await auth(c, b.member, b.secret);
      if (typeof b.shareReading === 'boolean') me.shareReading = b.shareReading;
      const n = clean(b.memberName, 30); if (n) me.name = n;
      await db().hset(K.mem(c), me.id, JSON.stringify(me));
      return json({ ok: true });
    }
    case 'leave': {
      const me = await auth(c, b.member, b.secret);
      await Promise.all([db().hdel(K.mem(c), me.id), db().del(K.sec(me.id)), db().del(K.push(me.id))]);
      return json({ ok: true });
    }
  }
  throw new HttpError(400, 'Acción no válida.', 'bad_request');
}
