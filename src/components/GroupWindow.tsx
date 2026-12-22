// La vidriera del grupo: un rosetón entre todos. Cada cosa que alguien reza hoy enciende un cristal con su color.
import { useState } from 'react';
import { beadCentre, petalCentre, petalPath } from './Rose.tsx';
import { avatarSrc } from '../data/avatares.ts';
import { Avatar, groupColors } from './GroupCard.tsx';
import { Icon } from './ui.tsx';
import { ago, avatarOf, todayWindow, type GPane, type GState } from '../lib/groups.ts';

// Con más cristales los pétalos son más estrechos: se alargan para que la vidriera llene siempre el mismo círculo.
const outerFor = (n: number) => { const h = Math.PI / n; return 148.5 / (Math.cos(h) + Math.sin(h)); };
const ICON: Record<string, string> = { gospel: 'book', reading: 'book', rosary: 'rosary', novena: 'star', corona: 'flame' };
const DID: Record<string, string> = { gospel: 'leído el evangelio', reading: 'leído la Biblia', rosary: 'rezado el rosario', novena: 'rezado la novena', corona: 'encendido la corona de Adviento' };
const paneText = (p: GPane, me: string) => `${p.m === me ? 'Has' : `${p.name} ha`} ${DID[p.kind] ?? 'rezado'}`;

export function MiniWindow({ st, size = 48 }: { st: GState; size?: number }) {
  const w = todayWindow(st), n = w.panes, outer = outerFor(n), color = groupColors(st);
  return <svg viewBox="0 0 340 340" width={size} height={size} aria-hidden="true" className="shrink-0">
    <circle cx="170" cy="170" r="170" fill="var(--deep)" />
    {Array.from({ length: n }, (_, i) => <path key={i} d={petalPath(i, n, 50, outer, 9)} fill={w.lit[i] ? color(w.lit[i].m, w.lit[i].name) : 'var(--deep-2)'} />)}
    <circle cx="170" cy="170" r="40" fill={w.count >= n ? 'var(--sol)' : 'var(--on-deep)'} />
  </svg>;
}

export function GroupWindow({ st }: { st: GState }) {
  const w = todayWindow(st), n = w.panes, outer = outerFor(n), full = w.count >= n, left = n - w.lit.length, color = groupColors(st), [sel, setSel] = useState<number | null>(null);
  const icon = n > 16 ? 20 : n > 12 ? 24 : 30, r = n > 12 ? 116 : 106, who = [...new Map(w.lit.map((p) => [p.m, p])).values()], on = sel === null ? null : w.lit[sel];
  return <div>
    <svg viewBox="0 0 340 340" className="mx-auto block w-full max-w-[21rem] overflow-visible" role="group" aria-label={`Vidriera del grupo de hoy: ${w.lit.length} de ${n} cristales encendidos`}>
      <defs><radialGradient id="grp-light"><stop offset="0" stopColor="var(--sol)" stopOpacity={.1 + .4 * (w.lit.length / n)} /><stop offset="1" stopColor="var(--sol)" stopOpacity="0" /></radialGradient></defs>
      {w.lit.length > 0 && <circle cx="170" cy="170" r="168" fill="url(#grp-light)" className="rose-ray" />}
      {Array.from({ length: n }, (_, i) => { const b = beadCentre(i, 154, n); return <circle key={`b${i}`} cx={b.x} cy={b.y} r={n > 16 ? 5 : n > 8 ? 7 : 9} fill={full ? 'var(--sol)' : 'var(--deep-2)'} />; })}
      {Array.from({ length: n }, (_, i) => {
        const p = w.lit[i], d = petalPath(i, n, 50, outer); if (!p) return <path key={i} d={d} fill="var(--deep-2)" />;
        const c = petalCentre(i, r, n), pick = () => setSel(sel === i ? null : i);
        return <g key={i} role="button" tabIndex={0} aria-label={paneText(p, st.me)} aria-pressed={sel === i} className="petal" onClick={pick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }}>
          <path d={d} className="glass" fill={color(p.m, p.name)} opacity={sel === null || sel === i ? 1 : .45} />
          <g transform={`translate(${c.x - icon / 2} ${c.y - icon / 2})`} style={{ color: 'var(--tinta)' }}><Icon name={ICON[p.kind] ?? 'pray'} size={icon} /></g>
        </g>;
      })}
      <circle cx="170" cy="170" r="43" fill={full ? 'var(--sol)' : 'var(--on-deep)'} />
      <text x="170" y="181" textAnchor="middle" fontSize="30" fontWeight="700" fill="var(--tinta)" className="display">{w.count}</text>
    </svg>
    <p className="mt-4 text-center text-[15.5px] font-semibold leading-snug" aria-live="polite">{on ? <>{paneText(on, st.me)} <span className="font-normal text-on-deep-2">{ago(on.at)}</span></>
      : full ? 'Vidriera completa. Hoy la habéis encendido entre todos.' : !w.count ? 'Hoy está apagada. Reza algo y enciende el primer cristal.' : left === 1 ? 'Falta un cristal para completarla.' : `Faltan ${left} cristales para completarla.`}</p>
    {who.length > 0 && <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13.5px] text-on-deep-2">{who.map((p) => <li key={p.m} className="flex items-center gap-2">{avatarSrc(avatarOf(st, p.m))
      ? <span className="rounded-full p-[3px]" style={{ background: color(p.m, p.name) }}><Avatar name={p.name} id={avatarOf(st, p.m)} size={24} /></span>
      : <i aria-hidden="true" className="size-3 rounded-[50%_50%_50%_22%]" style={{ background: color(p.m, p.name) }} />}{p.m === st.me ? 'Tú' : p.name}</li>)}</ul>}
  </div>;
}
