// La vela de la Hora Zarzu, que se consume mientras pasa el tiempo, y la cuenta atrás.
import { useId } from 'react';
import { Mark } from './ui.tsx';
import { parts } from '../lib/hora.ts';

/** `left`: lo que queda, de 1 (entera) a 0 (gastada). */
export function Vela({ left, lit, className = '' }: { left: number; lit: boolean; className?: string }) {
  const id = useId().replace(/:/g, ''), top = 212 - (16 + 134 * Math.max(0, Math.min(1, left)));
  return <svg viewBox="0 0 200 240" aria-hidden="true" className={`block overflow-visible ${className}`}>
    <defs>
      <linearGradient id={`${id}c`} x1="0" x2="1"><stop offset="0" stopColor="#e9cf9c" /><stop offset=".22" stopColor="#fff6e0" /><stop offset=".62" stopColor="#fbe9c4" /><stop offset="1" stopColor="#c79f62" /></linearGradient>
      <linearGradient id={`${id}l`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffb347" stopOpacity=".85" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></linearGradient>
      <radialGradient id={`${id}h`}><stop offset="0" stopColor="#ffd98a" stopOpacity=".75" /><stop offset=".35" stopColor="#ffb648" stopOpacity=".3" /><stop offset="1" stopColor="#ffa62b" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffdf6b" /><stop offset=".55" stopColor="#ffb02e" /><stop offset="1" stopColor="#f0701a" /></linearGradient>
      <linearGradient id={`${id}o`} x1="0" x2="1"><stop offset="0" stopColor="#a8761a" /><stop offset=".35" stopColor="#ffe08a" /><stop offset=".7" stopColor="#d9a02e" /><stop offset="1" stopColor="#8f5f10" /></linearGradient>
      <clipPath id={`${id}k`}><path d={`M72 ${top}V212a28 8 0 0 0 56 0V${top}a28 8 0 0 1-56 0Z`} /></clipPath>
    </defs>
    {/* Palmatoria */}
    <ellipse cx="100" cy="225" rx="66" ry="11" fill="#000" opacity=".22" /><path d="M38 214c0 9 28 15 62 15s62-6 62-15Z" fill={`url(#${id}o)`} /><ellipse cx="100" cy="214" rx="62" ry="12" fill={`url(#${id}o)`} /><ellipse cx="100" cy="213" rx="50" ry="8.500" fill="#7a5210" opacity=".55" />
    {/* Cera */}
    <path d={`M72 ${top}V212a28 8 0 0 0 56 0V${top}Z`} fill={`url(#${id}c)`} />
    <g clipPath={`url(#${id}k)`}><svg x="83" y="150" width="34" height="51" opacity=".9"><Mark className="size-full" /></svg>{lit && <rect x="72" y={top - 8} width="56" height="62" fill={`url(#${id}l)`} />}</g>
    <g transform={`translate(0 ${top})`}>
      {left < .97 && left > .12 && <g fill={`url(#${id}c)`}><path d="M74 2v17c0 5 7 5 7 0V8Z" /><path d="M112 5v25c0 5.500 8 5.500 8 0V4Z" /><path d="M121 3v11c0 4 5 4 5 0V2Z" /></g>}
      <ellipse cx="100" cy="0" rx="28" ry="8" fill="#fff3d3" /><ellipse cx="100" cy=".5" rx="21" ry="5.400" fill={lit ? '#ffc766' : '#ecd5a4'} />
      <path d="M100 1C99 -5 101.500 -9 100 -14" stroke="#4a2a14" strokeWidth="2.600" strokeLinecap="round" fill="none" />
      {lit && <><circle cx="100" cy="-30" r="92" fill={`url(#${id}h)`} className="vela-halo" />
        <g className="vela-llama"><path d="M100 -66C108 -50 116 -40 116 -27a16 17 0 0 1-32 0C84 -40 92 -50 100 -66Z" fill={`url(#${id}f)`} /><path d="M100 -44C104 -36 109 -31 109 -23a9 10 0 0 1-18 0C91 -31 96 -36 100 -44Z" fill="#fff6d2" /><ellipse cx="100" cy="-14" rx="4.500" ry="4" fill="#6fa8ff" opacity=".55" /></g></>}
    </g>
  </svg>;
}

const NAMES = ['horas', 'minutos', 'segundos'];
/** Cuenta atrás con horas, minutos y segundos. Cada cifra tiene su sitio fijo, para que los números no bailen. */
export function CuentaAtras({ ms, size = 'lg' }: { ms: number; size?: 'lg' | 'sm' }) {
  const p = parts(ms), big = size === 'lg';
  return <div role="timer" aria-label={`Quedan ${p.map((n, i) => `${Number(n)} ${Number(n) === 1 ? NAMES[i].slice(0, -1) : NAMES[i]}`).join(', ')}`} className={`flex items-start ${big ? 'justify-center text-[2.55rem]' : 'text-[1.35rem]'}`}>
    {p.map((n, i) => <span key={i} aria-hidden="true" className="flex items-start">
      {i > 0 && <span className={`display leading-none opacity-55 ${big ? 'px-1.5' : 'px-0.5'}`}>:</span>}
      <span className="flex flex-col items-center"><span className="display flex leading-none">{[...n].map((d, k) => <span key={k} className="inline-block w-[.88em] text-center">{d}</span>)}</span>{big && <span className="mt-2 text-[12.5px] font-medium leading-none opacity-75">{NAMES[i]}</span>}</span>
    </span>)}
  </div>;
}
