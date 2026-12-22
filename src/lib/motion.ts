// Animaciones: con ellas o sin ellas. Se guarda solo en este dispositivo (no se sincroniza): depende de lo rápido que sea cada móvil.
import { useSyncExternalStore } from 'react';

const K = 'zarzu.anim', root = typeof document === 'undefined' ? null : document.documentElement, subs = new Set<() => void>();
/** Sin elegir nada, hay animaciones. La clase la pone ya el arranque (scripts/build.mjs), antes de pintar. */
export const motionOn = () => !root?.classList.contains('sin-anim');
export function setMotion(on: boolean) { root?.classList.toggle('sin-anim', !on); try { if (on) localStorage.removeItem(K); else localStorage.setItem(K, 'off'); } catch {} subs.forEach((f) => f()); }
export const useMotion = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, motionOn, () => true);
/** No animar: porque lo ha pedido en Zarzu o porque lo tiene puesto en el móvil («Reducir movimiento»). */
export const reduced = () => !motionOn() || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
