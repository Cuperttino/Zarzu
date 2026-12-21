// El rosetón: la vidriera de Zarzu. Se usa en la portada (se enciende al rezar), en la banda de cada apartado y en el logo.
import type { ReactNode } from 'react';

const C = 170, rad = (a: number) => (a * Math.PI) / 180;
const pt = (a: number, r: number) => `${(C + r * Math.cos(rad(a))).toFixed(2)} ${(C + r * Math.sin(rad(a))).toFixed(2)}`;
/** Contorno de un pétalo: arranca estrecho junto al centro y acaba en arco de medio punto, como un ventanal. */
export function petalPath(i: number, n = 8, inner = 50, outer = 112, gap = 5) {
  const mid = (i / n) * 360 - 90, half = 180 / n;
  // El hueco (el plomo de la vidriera) es igual de ancho a lo largo de todo el pétalo.
  const at = (r: number, side: number) => mid + side * (half - (Math.asin(Math.min(1, gap / 2 / r)) * 180) / Math.PI);
  const w = outer * Math.sin(rad(half)) - gap / 2;
  return `M${pt(at(inner, -1), inner)} L${pt(at(outer, -1), outer)} A${w.toFixed(2)} ${w.toFixed(2)} 0 0 1 ${pt(at(outer, 1), outer)} L${pt(at(inner, 1), inner)} A${inner} ${inner} 0 0 0 ${pt(at(inner, -1), inner)} Z`;
}
export const petalCentre = (i: number, r = 104, n = 8) => { const a = rad((i / n) * 360 - 90); return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }; };
/** Cristales pequeños entre pétalo y pétalo, en el borde. */
export const beadCentre = (i: number, r = 154, n = 8) => { const a = rad(((i + .5) / n) * 360 - 90); return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }; };

/** Rosetón liso de un solo color, como dibujo de fondo. */
export const RoseCut = ({ className = '' }: { className?: string }) => <svg viewBox="0 0 340 340" fill="currentColor" aria-hidden="true" className={className}>
  {Array.from({ length: 8 }, (_, i) => <path key={i} d={petalPath(i)} />)}<circle cx={C} cy={C} r="42" />
  {Array.from({ length: 8 }, (_, i) => { const b = beadCentre(i); return <circle key={i} cx={b.x} cy={b.y} r="10" />; })}
</svg>;

export interface Glass { id: string; label: string; color: string; done: boolean; icon: ReactNode; open: () => void }
/** Rosetón interactivo: cada cristal es algo que puedes rezar hoy y se enciende al hacerlo. */
export function RoseWindow({ glasses, bead, centre, onCentre }: { glasses: Glass[]; bead: string; centre: ReactNode; onCentre: () => void }) {
  const n = glasses.length, done = glasses.filter((g) => g.done).length;
  return <svg viewBox="0 0 340 340" className="block w-full overflow-visible" role="group" aria-label={`Tu vidriera de hoy: ${done} de ${n} cristales encendidos`}>
    {done > 0 && <circle cx={C} cy={C} r="168" fill="url(#rose-light)" className="rose-ray" opacity=".9" />}
    <defs><radialGradient id="rose-light"><stop offset="0" stopColor="var(--sol)" stopOpacity={.12 + .05 * done} /><stop offset="1" stopColor="var(--sol)" stopOpacity="0" /></radialGradient></defs>
    {glasses.map((g, i) => { const b = beadCentre(i, 154, n); return <circle key={`b${g.id}`} cx={b.x} cy={b.y} r="9" fill={g.done && glasses[(i + 1) % n].done ? bead : 'var(--deep-2)'} className="transition-[fill] duration-500" />; })}
    {glasses.map((g, i) => { const c = petalCentre(i, 103, n); return <g key={g.id} role="button" tabIndex={0} aria-label={`${g.label}${g.done ? ', hecho hoy' : ''}`} className="petal" onClick={g.open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.open(); } }}>
      <path d={petalPath(i, n)} className="glass" fill="var(--deep-2)" />
      {g.done && <path d={petalPath(i, n)} fill={g.color} className="petal-glow" style={{ animationDelay: `${120 + i * 70}ms` }} />}
      <g transform={`translate(${c.x - 15} ${c.y - 15})`} style={{ color: g.done ? 'var(--tinta)' : 'var(--on-deep-2)' }} className="transition-colors duration-500">{g.icon}</g>
    </g>; })}
    {/* El centro hace lo mismo que el botón de debajo: solo para el dedo, sin repetirlo al lector de pantalla. */}
    <g aria-hidden="true" className="petal" onClick={onCentre}>
      <circle cx={C} cy={C} r="43" className="glass" fill={done === n ? 'var(--sol)' : 'var(--on-deep)'} />{centre}
    </g>
  </svg>;
}
