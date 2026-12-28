// Grupos de oración: el círculo con las iniciales y la tarjeta del Inicio.
import { useEffect, useReducer, type CSSProperties, type ReactNode } from 'react';
import { MiniWindow } from './GroupWindow.tsx';
import { Icon, Link } from './ui.tsx';
import { ago, avatarOf, cached, groupsAvailable, onGroups, refreshGroup, todayWindow, waiting, type GState } from '../lib/groups.ts';
import { avatarSrc } from '../data/avatares.ts';
import { useStore } from '../lib/store.ts';
import { hash } from '../lib/verses.ts';

const COLORS = ['#f79a80', '#dcbdec', '#ecd2a4', '#f5cf62', '#f3adb9', '#e6a9cc', '#f2bf9b', '#e0b13a'];
/** Un color por persona, sin repetirlo en el grupo mientras haya para todos (los que ya estaban conservan el suyo). */
export function groupColors(st: Pick<GState, 'members'>): (id: string, name: string) => string {
  const used = new Set<number>(), by = new Map<string, number>();
  for (const m of [...st.members].sort((a, b) => a.joined.localeCompare(b.joined) || a.id.localeCompare(b.id))) {
    let k = hash(m.name) % COLORS.length; if (used.size === COLORS.length) used.clear(); while (used.has(k)) k = (k + 1) % COLORS.length;
    used.add(k); by.set(m.id, k);
  }
  return (id, name) => COLORS[by.get(id) ?? hash(name) % COLORS.length];
}
/** Rayos alrededor de un avatar, en una caja de 128. `from`: dónde nacen. `len`: hasta dónde llega cada uno, por turnos. `w`: mitad del ancho, en grados. */
const rays = (from: number, len: number[], n: number, w: number) => Array.from({ length: n }, (_, i) => {
  const a = (i * 360) / n - 90, p = (g: number, d: number) => `${(64 + Math.cos((g * Math.PI) / 180) * d).toFixed(1)} ${(64 + Math.sin((g * Math.PI) / 180) * d).toFixed(1)}`;
  return `M${p(a - w, from)}L${p(a, len[i % len.length])}L${p(a + w, from)}Z`;
}).join('');
/** Destellos de cuatro puntas alrededor del aro, uno grande y uno pequeño. */
const DESTELLOS = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, r = i % 2 ? 3.4 : 7, x = +(64 + Math.sin(a) * 55.6).toFixed(1), y = +(64 - Math.cos(a) * 55.6).toFixed(1); return `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`; }).join('');
const RAYOS = rays(48.5, [60, 55.5], 24, 2.7), RAFAGA = rays(44, [63.5, 52, 58, 52], 48, 3.4);
/** La aureola de quien llegó a la última Hora Zarzu. 1: aro de luz. 2 (tres seguidas): con destellos. 3 (siete): con rayos. 4 (treinta): la ráfaga entera, como las de las imágenes de la Virgen. */
function Aureola({ level, children, size }: { level: number; children: ReactNode; size: number }) {
  return <span className={`aureola aureola-${level}`} style={{ width: size, height: size, '--s': `${size}px` } as CSSProperties}>
    {level > 1 && <svg viewBox="0 0 128 128" aria-hidden="true" className="aureola-rayos">{level > 3 && <defs><radialGradient id="rafaga" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset=".68" stopColor="#ffdc70" /><stop offset=".8" stopColor="#fbbd30" /><stop offset="1" stopColor="#d97f04" /></radialGradient></defs>}<path d={level > 3 ? RAFAGA : level > 2 ? RAYOS : DESTELLOS} fill={level > 3 ? 'url(#rafaga)' : undefined} /></svg>}{children}</span>;
}
/** El avatar elegido o, si no hay, la inicial. `fluid`: ocupa todo el hueco. `halo`: nivel de la aureola (0, sin ella). */
export function Avatar({ halo = 0, ...p }: { name: string; id?: string | null; size?: number; color?: string; fluid?: boolean; halo?: number }) {
  return halo ? <Aureola level={halo} size={p.size ?? 44}><Face {...p} round /></Aureola> : <Face {...p} />;
}
function Face({ name, id, size = 44, color, fluid, round }: { name: string; id?: string | null; size?: number; color?: string; fluid?: boolean; round?: boolean }) {
  const src = avatarSrc(id), box = fluid ? undefined : { width: size, height: size };
  if (src) return <img src={src} alt="" width={size} height={size} decoding="async" draggable={false} className={`shrink-0 rounded-full object-cover ${fluid ? 'size-full' : ''}`} style={box} />;
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center ${round ? 'rounded-full' : 'rounded-[50%_50%_50%_22%]'} font-extrabold text-tinta ${fluid ? 'size-full' : ''}`} style={{ ...box, background: color ?? COLORS[hash(name) % COLORS.length], fontSize: size * .38 }}>{ini}</span>;
}

/** Tarjeta pequeña del Inicio cuando estás en algún grupo. */
export function GroupsHomeCard() {
  const grupos = useStore((s) => s.grupos), [, again] = useReducer((n: number) => n + 1, 0), codes = grupos.map((g) => g.code + g.member).join(), on = groupsAvailable();
  useEffect(() => { if (!on) return; const off = onGroups(again); grupos.forEach((g) => refreshGroup(g)); return off; }, [codes, on]); // eslint-disable-line
  if (!grupos.length || !groupsAvailable()) return null;
  const g = grupos[0], c = cached(g.code), many = grupos.length > 1, all = grupos.map((x) => cached(x.code)), asks = all.flatMap((x) => waiting(x));
  // Con varios grupos, si solo uno tiene intenciones por rezar se va directo a él.
  const withAsks = grupos.filter((_, i) => waiting(all[i]).length), to = many && withAsks.length !== 1 ? '/grupos' : `/grupos/${(withAsks[0] ?? g).code}`;
  const last = c?.members.find((m) => m.id !== c.me && m.lastAt), w = c && todayWindow(c);
  const detail = !c ? 'Entra a ver qué han rezado' : asks.length === 1 ? `${asks[0].name} pide que recéis` : asks.length > 1 ? `${asks.length} intenciones por las que rezar`
    : !many && w!.count ? (w!.count >= w!.panes ? 'La vidriera de hoy está completa' : `Hoy, ${w!.count} de ${w!.panes} cristales encendidos`) : `${c.week.count} ${c.week.count === 1 ? 'vez' : 'veces'} esta semana · ${last ? `${last.name} ${ago(last.lastAt)}` : 'entra a ver'}`;
  return <Link to={to} className="press tile mt-7 flex items-center gap-3.5 rounded-3xl p-4">
    {c && !many ? <MiniWindow st={c} size={58} /> : c ? <span className="flex -space-x-2">{c.members.slice(0, 3).map((m) => <Avatar key={m.id} name={m.name} id={avatarOf(c, m.id)} size={42} color={groupColors(c)(m.id, m.name)} />)}</span> : <Icon name="flame" size={24} className="text-gold" />}
    <span className="min-w-0 flex-1"><b className="block truncate text-[16.5px] font-semibold">{many ? 'Tus grupos de oración' : g.name}</b>
      <span className={`block truncate text-[13px] ${asks.length ? 'font-semibold text-gold' : 'text-muted'}`}>{detail}</span></span>
    <Icon name="chevron" size={16} className="text-muted/70" />
  </Link>;
}
