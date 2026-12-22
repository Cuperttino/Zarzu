// Las pantallas se descargan por partes: al abrir la app solo llega lo del Inicio; el resto se trae justo después,
// en segundo plano, para que entrar en cualquier apartado sea instantáneo (y funcione sin conexión).
import { useEffect, useState } from 'react';

export interface Part<T> { load(): Promise<T>; now(): T | undefined }
const parts: Part<unknown>[] = [];
export function part<T>(get: () => Promise<T>): Part<T> {
  let mod: T | undefined, pending: Promise<T> | null = null;
  const p: Part<T> = { now: () => mod, load: () => (pending ??= get().then((m) => (mod = m), (e) => { pending = null; throw e; })) };
  parts.push(p); return p;
}
/** Trae en segundo plano las partes que falten, de una en una para no estorbar a lo que se está viendo. */
export async function preload(list = parts) { for (const p of list) if (!p.now()) await p.load().catch(() => {}); }
export function usePart<T>(p: Part<T>): { mod: T | undefined; failed: boolean } {
  const [, tick] = useState(0), [failed, setFailed] = useState(false);
  useEffect(() => { if (p.now()) return; let live = true; p.load().then(() => live && tick((n) => n + 1), () => live && setFailed(true)); return () => { live = false; }; }, [p]);
  return { mod: p.now(), failed };
}
