// La vidriera del grupo: un rosetón entre todos. Cada cosa que alguien reza hoy enciende un cristal con su color.
import { useRef, useState } from 'react';
import { Drop, GlassAura, GlassDefs, GlassLight, GlassShape } from './Vidrio.tsx';
import { beadCentre, petalCentre, petalPath } from './Rose.tsx';
import { avatarSrc } from '../data/avatares.ts';
import { Avatar, groupColors } from './GroupCard.tsx';
import { Icon, useFirst } from './ui.tsx';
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
    <defs><radialGradient id="mini-lum" gradientUnits="userSpaceOnUse" cx="170" cy="170" r="150"><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".8" stopColor="#fff" stopOpacity=".1" /><stop offset="1" stopColor="#fff" stopOpacity=".5" /></radialGradient></defs>
    {w.lit.map((_, i) => <path key={`l${i}`} d={petalPath(i, n, 50, outer, 9)} fill="url(#mini-lum)" />)}
    <circle cx="170" cy="170" r="40" fill={w.count >= n ? 'var(--sol)' : 'var(--on-deep)'} />
  </svg>;
}

export function GroupWindow({ st }: { st: GState }) {
  const w = todayWindow(st), n = w.panes, outer = outerFor(n), full = w.count >= n, left = n - w.lit.length, color = groupColors(st), [sel, setSel] = useState<number | null>(null);
  const paths = Array.from({ length: n }, (_, i) => petalPath(i, n, 50, outer));
  const enter = useFirst(`vidriera-${st.group.code}`), start = useRef(w.lit.length); // los que se enciendan mientras miras, siempre se ven encenderse
  const icon = n > 16 ? 20 : n > 12 ? 24 : 30, r = n > 12 ? 116 : 106, who = [...new Map(w.lit.map((p) => [p.m, p])).values()], on = sel === null ? null : w.lit[sel];
  return <div className={enter ? 'gw-in' : ''}>
    <div className="relative mx-auto max-w-[21rem]">
      <GlassAura colors={w.lit.map((p) => color(p.m, p.name))} light={w.lit.length / n} />
      <svg viewBox="0 0 340 340" className="relative block w-full overflow-visible" role="group" aria-label={`Vidriera del grupo de hoy: ${w.lit.length} de ${n} cristales encendidos`}>
        <GlassDefs id="grupo" colors={paths.map((_, i) => (w.lit[i] ? color(w.lit[i].m, w.lit[i].name) : null))} paths={paths} />
        {paths.map((_, i) => { const b = beadCentre(i, 154, n); return <Drop key={`b${i}`} id="grupo" x={b.x} y={b.y} r={n > 16 ? 5 : n > 8 ? 7 : 9} on={full} fill="var(--sol)" />; })}
        {paths.map((d, i) => {
          const p = w.lit[i]; if (!p) return <g key={i}><GlassShape id="grupo" i={i} d={d} on={false} /></g>;
          const pick = () => setSel(sel === i ? null : i), c = petalCentre(i, r, n), fresh = i >= start.current;
          return <g key={i} role="button" tabIndex={0} aria-label={paneText(p, st.me)} aria-pressed={sel === i} className="petal" onClick={pick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }}>
            <g className="petal-gel" style={{ transformOrigin: `${c.x}px ${c.y}px`, opacity: sel === null || sel === i ? 1 : .42 }}>
              <g className={`petal-glow ${fresh ? 'petal-new' : ''}`} style={{ animationDelay: `${fresh ? 0 : 120 + i * 55}ms` }}><GlassShape id="grupo" i={i} d={d} on /></g>
              <g transform={`translate(${c.x - icon / 2} ${c.y - icon / 2})`} style={{ color: 'var(--tinta)' }}><Icon name={ICON[p.kind] ?? 'pray'} size={icon} /></g>
            </g>
          </g>;
        })}
        <circle cx="170" cy="170" r="43" fill={full ? 'var(--sol)' : 'var(--on-deep)'} fillOpacity=".94" /><circle cx="170" cy="170" r="42.2" fill="none" stroke="url(#grupo-rim)" strokeWidth="1.6" />
        <text x="170" y="181" textAnchor="middle" fontSize="30" fontWeight="700" fill="var(--tinta)" className="display">{w.count}</text>
      </svg>
      <GlassLight paths={paths.map((d, i) => ({ d, on: !!w.lit[i] }))} />
    </div>
    <p className="mt-4 text-center text-[15.5px] font-semibold leading-snug" aria-live="polite">{on ? <>{paneText(on, st.me)} <span className="font-normal text-on-deep-2">{ago(on.at)}</span></>
      : full ? 'Vidriera completa. Hoy la habéis encendido entre todos.' : !w.count ? 'Hoy está apagada. Reza algo y enciende el primer cristal.' : left === 1 ? 'Falta un cristal para completarla.' : `Faltan ${left} cristales para completarla.`}</p>
    {who.length > 0 && <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13.5px] text-on-deep-2">{who.map((p) => <li key={p.m} className="flex items-center gap-2">{avatarSrc(avatarOf(st, p.m))
      ? <span className="rounded-full p-[3px]" style={{ background: color(p.m, p.name) }}><Avatar name={p.name} id={avatarOf(st, p.m)} size={24} /></span>
      : <i aria-hidden="true" className="size-3 rounded-[50%_50%_50%_22%]" style={{ background: color(p.m, p.name) }} />}{p.m === st.me ? 'Tú' : p.name}</li>)}</ul>}
  </div>;
}
