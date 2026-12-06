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

/** Frases con el respiro que va detrás. No se corta en las comas. */
export function clauses(text: string): { text: string; pause: number }[] {
  const clean = text.normalize('NFC').replace(/[«»“”"]/g, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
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

interface Piper { predict(c: { text: string; voiceId: string }, cb?: (p: { loaded: number; total: number }) => void): Promise<Blob>; TtsSession?: { _instance: unknown } }
let lib: Promise<Piper> | null = null;
function loadLib(): Promise<Piper> {
  return (lib ??= (async () => {
    for (const u of LIBS) { try { const m = (await import(/* @vite-ignore */ u)) as Piper; if (m.TtsSession) m.TtsSession._instance = null; return m; } catch (e) { console.warn('Narrador', e); } }
    lib = null; throw new Error('No se ha podido cargar la voz. Revisa la conexión.');
  })());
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
  return (made[i] ??= loadLib()
    .then((p) => p.predict({ text: parts[i].text, voiceId: VOICE }, (x) => { if (token === run && st.status === 'loading' && x?.total) set({ note: `Descargando la voz (solo la primera vez)… ${Math.round((x.loaded / x.total) * 100)} %` }); }))
    .then((b) => b.arrayBuffer()).then((ab) => actx!.decodeAudioData(ab)).then(trim));
}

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
      for (let k = 1; k <= 3 && i + k < parts.length; k++) void gen(i + k, token).catch(() => {}); // prepara las siguientes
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
  parts = clauses(text); made = [];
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

export function stop() { run++; clearPlan(); clearInterval(tick); parts = []; made = []; void actx?.resume(); set({ id: null, title: '', status: 'idle', note: '', progress: 0 }); }

/** Salta a la frase anterior o siguiente. */
export function skip(n: number) {
  if (!parts.length || !actx) return;
  const to = Math.min(parts.length - 1, Math.max(0, currentIndex() + n));
  run++; const token = run; void actx.resume();
  set({ status: 'loading', note: '' }); void playFrom(to, token);
}
