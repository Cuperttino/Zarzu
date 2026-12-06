// Narrador: lee el Evangelio y la Biblia con una voz neuronal (Piper, voz Sharvard, mujer, España).
// La voz se genera en el propio dispositivo: gratis, sin cuentas y, tras la primera descarga
// (unos 60 MB, que el navegador guarda), sin conexión.
// Esta versión web de Piper lee todo seguido si se le da el texto entero, así que se le da frase a
// frase (en las comas Piper ya hace su pausa natural), se recorta el silencio de cada trozo y se
// encadenan con Web Audio al milisegundo, con un respiro breve en los puntos.
import { useSyncExternalStore } from 'react';

const VOICE = 'es_ES-sharvard-medium';
// onnxruntime-web tiene que ser la 1.18.0: es la versión de los .wasm que pide la librería.
const LIBS = ['https://esm.sh/@mintplex-labs/piper-tts-web@1.0.4?deps=onnxruntime-web@1.18.0', 'https://esm.sh/@mintplex-labs/piper-tts-web@1.0.4?deps=onnxruntime-web@1.18.0&target=es2020'];
// Respiro (milisegundos) después de cada signo.
const PAUSE: Record<string, number> = { ';': 110, ':': 110, '.': 200, '?': 230, '!': 230, '…': 230, '\n': 380 };

export interface NarratorState { id: string | null; title: string; status: 'idle' | 'loading' | 'playing' | 'paused' | 'error'; note: string; progress: number }
let st: NarratorState = { id: null, title: '', status: 'idle', note: '', progress: 0 };
const subs = new Set<() => void>();
const set = (p: Partial<NarratorState>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
export const useNarrator = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => st);

// Palabras en mayúsculas que en el texto vienen sin tilde (la voz las acentuaría mal).
const CAPS_FIX: Record<string, string> = { JESUS: 'Jesús', JUDA: 'Judá', JUDIOS: 'judíos', SERA: 'será', SERAN: 'serán', NACERA: 'nacerá', EXALTACION: 'exaltación', ELI: 'Elí', ELOI: 'Eloí', LAMMA: 'lamá', SABACTANI: 'sabactaní', ADONAI: 'Adonái' };
// Tildes de la ortografía antigua (Torres Amat, 1825) que hoy no se escriben y despistan a la voz.
const OLD: Record<string, string> = { fué: 'fue', dió: 'dio', vió: 'vio', fuí: 'fui', pié: 'pie', vé: 've', á: 'a', ó: 'o', é: 'e', ú: 'u' };

const ORD = ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
/** «II» → «segundo», «XXXI» → «31» (la voz lee bien los números). Devuelve null si no es un número romano. */
function roman(w: string): string | null {
  if (!/^(X{0,3})(IX|IV|V?I{0,3})$/.test(w)) return null;
  const v: Record<string, number> = { I: 1, V: 5, X: 10 };
  let n = 0; for (let i = 0; i < w.length; i++) { const a = v[w[i]], b = v[w[i + 1]] ?? 0; n += a < b ? -a : a; }
  return n <= 10 ? ORD[n] : String(n);
}

/** Prepara el texto para que la voz lo pronuncie bien. No cambia lo que se ve en pantalla. */
export function forSpeech(text: string): string {
  return text.normalize('NFC')
    .replace(/^\s*[RV]\s*\/?\s*\.\s*/gm, '') // marcas «R.» y «V/.» del salmo responsorial
    .replace(/(\p{L})-(\p{Ll})/gu, '$1$2') // palabras partidas con guion por el escaneo: «justi-cia» → «justicia»
    .replace(/\b\p{Lu}{2,}\b/gu, (w) => CAPS_FIX[w] ?? roman(w) ?? w.charAt(0) + w.slice(1).toLowerCase()) // «SEÑOR» → «Señor» (si no, la deletrea)
    .replace(/(^|[^\p{L}])(fué|dió|vió|fuí|pié|vé|á|ó|é|ú)(?=[^\p{L}]|$)/giu, (_, pre: string, w: string) => pre + (OLD[w.toLowerCase()] ?? w))
    .replace(/[ \t]*[([][ \t]*/g, ', ').replace(/[ \t]*[)\]][ \t]*/g, ', ') // paréntesis: se leen como un inciso (sin tocar los saltos de párrafo)
    .replace(/[ \t]*[—–][ \t]*/g, ', ') // rayas de diálogo
    .replace(/\.{3}/g, '…').replace(/[*_#<>]/g, '')
    .replace(/,[ \t]*([,;:.?!…])/g, '$1').replace(/([;:.?!…])[ \t]*,[ \t]*/g, '$1 ').replace(/^[ \t]*,[ \t]*/gm, '').replace(/[ \t]*,[ \t]*$/gm, '').replace(/[ \t]{2,}/g, ' ');
}

/** Frases con el respiro que va detrás. No se corta en las comas. */
export function clauses(text: string): { text: string; pause: number }[] {
  const clean = forSpeech(text).replace(/[«»“”"]/g, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  const out: { text: string; pause: number }[] = [];
  for (const m of clean.matchAll(/[^;:.?!…\n]+(?:[;:.?!…]+|\n|$)|\n/g)) {
    if (m[0] === '\n') { const l = out[out.length - 1]; if (l) l.pause = Math.max(l.pause, PAUSE['\n']); continue; } // cambio de párrafo
    const nl = m[0].endsWith('\n');
    const t = m[0].replace(/[ \t]+/g, ' ').trim();
    if (!/[\p{L}\d]/u.test(t)) continue;
    const end = t.match(/[;:.?!…]+$/)?.[0] ?? '';
    const pause = nl ? PAUSE['\n'] : Math.max(...[...(end || '.')].map((c) => PAUSE[c] ?? 200));
    out.push({ text: end ? t : `${t}.`, pause });
  }
  return out;
}

// ---------- Generación de la voz en segundo plano ----------
// La librería vuelve a cargar su conversor de texto (18 MB) en cada frase y calcula la voz en el hilo
// que dibuja la página. Por eso se hace en un worker (hilo aparte), una frase cada vez, y el worker se
// reinicia cada cierto número de frases para liberar memoria.
const WORKER_SRC = `let lib = null;
self.onmessage = async (e) => {
  const { id, text, voiceId, urls } = e.data;
  try {
    if (!lib) {
      for (const u of urls) { try { lib = await import(u); break; } catch (err) { lib = null; } }
      if (!lib) throw new Error('No se ha podido cargar la voz. Revisa la conexión.');
      if (lib.TtsSession) lib.TtsSession._instance = null;
    }
    const wav = await lib.predict({ text, voiceId }, (p) => { if (p && p.total) self.postMessage({ id, progress: p.loaded / p.total }); });
    const buf = await wav.arrayBuffer();
    self.postMessage({ id, buf }, [buf]);
  } catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); }
};`;
const RECYCLE_EVERY = 20; // frases por worker antes de reiniciarlo

interface Job { text: string; onProgress: (f: number) => void; resolve: (b: ArrayBuffer) => void; reject: (e: Error) => void }
let worker: Worker | null = null, workerUses = 0, busy = false, seq = 0;
const queue: Job[] = [];
const pending = new Map<number, Job>();

function newWorker(): Worker | null {
  try {
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    const w = new Worker(url, { type: 'module' });
    w.onmessage = (e: MessageEvent<{ id: number; progress?: number; buf?: ArrayBuffer; error?: string }>) => {
      const job = pending.get(e.data.id); if (!job) return;
      if (e.data.progress != null) { job.onProgress(e.data.progress); return; }
      pending.delete(e.data.id); busy = false;
      if (e.data.buf) job.resolve(e.data.buf); else job.reject(new Error(e.data.error || 'No se ha podido leer el texto.'));
      pump();
    };
    w.onerror = () => { for (const j of pending.values()) j.reject(new Error('Se ha reiniciado la voz. Vuelve a pulsar Escuchar.')); pending.clear(); busy = false; w.terminate(); if (worker === w) worker = null; pump(); };
    workerUses = 0;
    return w;
  } catch { return null; }
}

/** Una frase cada vez: la siguiente no empieza hasta que acaba la anterior. */
function pump() {
  if (busy || !queue.length) return;
  if (worker && workerUses >= RECYCLE_EVERY) { worker.terminate(); worker = null; } // libera la memoria acumulada
  worker ??= newWorker();
  const job = queue.shift()!;
  if (!worker) { job.reject(new Error('Este navegador no puede generar la voz.')); return; }
  busy = true; workerUses++;
  const id = ++seq; pending.set(id, job);
  if (location.hostname === 'localhost') ((window as unknown as { __narratorSent?: object[] }).__narratorSent ??= []).push({ text: job.text, voiceId: VOICE }); // para las pruebas
  worker.postMessage({ id, text: job.text, voiceId: VOICE, urls: LIBS });
}

function synth(text: string, onProgress: (f: number) => void): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => { queue.push({ text, onProgress, resolve, reject }); pump(); });
}

let actx: AudioContext | null = null;
let run = 0, parts: { text: string; pause: number }[] = [], made: Promise<AudioBuffer>[] = [];
let plan: { i: number; at: number; src: AudioBufferSourceNode }[] = [], tick: ReturnType<typeof setInterval> | undefined;

/** Quita el silencio del principio y del final de cada trozo (deja 25 ms). */
function trim(buf: AudioBuffer): AudioBuffer {
  const d = buf.getChannelData(0), th = 0.012, keep = Math.round(buf.sampleRate * 0.025);
  let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < th) a++;
  while (b > a && Math.abs(d[b]) < th) b--;
  a = Math.max(0, a - keep); b = Math.min(d.length - 1, b + keep);
  const out = actx!.createBuffer(1, b - a + 1, buf.sampleRate); out.copyToChannel(d.slice(a, b + 1), 0); return out;
}

function gen(i: number, token: number): Promise<AudioBuffer> {
  return (made[i] ??= synth(parts[i].text, (f) => { if (token === run && st.status === 'loading') set({ note: `Descargando la voz (solo la primera vez)… ${Math.round(f * 100)} %` }); })
    .then((ab) => actx!.decodeAudioData(ab)).then(trim));
}

const dropQueue = () => { for (const j of queue.splice(0)) j.reject(new Error('cancelado')); };
const clearPlan = () => { for (const x of plan) { try { x.src.onended = null; x.src.stop(); } catch {} } plan = []; };
const currentIndex = () => { const t = actx?.currentTime ?? 0; let i = plan[0]?.i ?? 0; for (const x of plan) if (x.at <= t) i = x.i; return i; };

/** Programa la lectura desde la frase «from», una detrás de otra según se van generando. */
async function playFrom(from: number, token: number) {
  clearPlan();
  let t = 0;
  try {
    for (let i = from; i < parts.length; i++) {
      const buf = await gen(i, token);
      if (token !== run) return;
      if (i + 1 < parts.length) void gen(i + 1, token).catch(() => {}); // prepara solo la siguiente
      const src = actx!.createBufferSource(); src.buffer = buf; src.connect(actx!.destination);
      t = Math.max(t, actx!.currentTime + 0.04); src.start(t);
      plan.push({ i, at: t, src });
      t += buf.duration + parts[i].pause / 1000;
      if (st.status === 'loading') set({ status: 'playing', note: '' });
      if (i === parts.length - 1) src.onended = () => { if (token === run) stop(); };
    }
  } catch (e) {
    if (token === run) set({ status: 'error', note: (e as Error)?.message || 'No se ha podido leer el texto.' });
  }
}

/** Empieza a leer. Hay que llamarlo desde el toque: así Safari deja que suene. */
export function speak(id: string, title: string, text: string) {
  if (st.id === id && (st.status === 'playing' || st.status === 'paused')) { toggle(); return; }
  run++; const token = run;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    actx ??= new AC(); void actx.resume(); // dentro del toque
  } catch { set({ id, title, status: 'error', note: 'Este navegador no puede reproducir el narrador.' }); return; }
  dropQueue(); parts = clauses(text); made = [];
  set({ id, title, status: 'loading', note: 'Preparando la voz…', progress: 0 });
  clearInterval(tick);
  tick = setInterval(() => { if (st.status === 'playing' && parts.length) set({ progress: Math.min(1, (currentIndex() + 1) / parts.length) }); }, 500);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Zarzu', album: 'Narrador' });
    navigator.mediaSession.setActionHandler('play', () => toggle());
    navigator.mediaSession.setActionHandler('pause', () => toggle());
    navigator.mediaSession.setActionHandler('stop', () => stop());
  }
  void playFrom(0, token);
}

export function toggle() {
  if (!actx) return;
  if (st.status === 'playing') { void actx.suspend(); set({ status: 'paused' }); }
  else if (st.status === 'paused') { void actx.resume(); set({ status: 'playing' }); }
}

export function stop() { run++; dropQueue(); clearPlan(); clearInterval(tick); parts = []; made = []; void actx?.resume(); set({ id: null, title: '', status: 'idle', note: '', progress: 0 }); }

/** Salta a la frase anterior o siguiente. */
export function skip(n: number) {
  if (!parts.length || !actx) return;
  const to = Math.min(parts.length - 1, Math.max(0, currentIndex() + n));
  run++; const token = run; void actx.resume(); dropQueue(); made = [];
  set({ status: 'loading', note: '' }); void playFrom(to, token);
}
