// Cristal de las vidrieras: relieve de vidrio soplado, borde biselado, luz de color que se escapa por detrás y un reflejo que pasa de vez en cuando.
// El relieve es una imagen y lo que se mueve son capas recortadas con la forma de los cristales (solo se desplazan): no se redibuja el
// rosetón en cada fotograma, así que en el iPhone va fluido y no hay riesgo de parpadeos.
import { useEffect, useMemo, useRef } from 'react';

/** Degradados que comparten todos los cristales. `id`: para no repetir nombres si hay dos vidrieras en la misma página. */
export const GlassDefs = ({ id }: { id: string }) => <defs>
  <radialGradient id={`${id}-lum`} gradientUnits="userSpaceOnUse" cx="170" cy="170" r="150"><stop offset=".26" stopColor="#fff" stopOpacity=".46" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /><stop offset=".78" stopColor="#1a0810" stopOpacity="0" /><stop offset="1" stopColor="#1a0810" stopOpacity=".34" /></radialGradient>
  <linearGradient id={`${id}-edge`} gradientUnits="userSpaceOnUse" x1="60" y1="40" x2="280" y2="300"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset=".5" stopColor="#fff" stopOpacity=".18" /><stop offset="1" stopColor="#fff" stopOpacity=".5" /></linearGradient>
</defs>;
/** Luz de color que se escapa por detrás de los cristales encendidos. Va en su propia capa, que respira entera sin redibujar el rosetón. */
export const GlassAura = ({ id, light, spots }: { id: string; /** Luz dorada del conjunto, de 0 a 1. */ light: number; spots: { x: number; y: number; r: number; color: string }[] }) => spots.length ? <svg viewBox="0 0 340 340" aria-hidden="true" className="rose-ray pointer-events-none absolute inset-0 size-full overflow-visible">
  <defs><radialGradient id={`${id}-sol`}><stop offset="0" stopColor="var(--sol)" stopOpacity={light} /><stop offset="1" stopColor="var(--sol)" stopOpacity="0" /></radialGradient>
    {spots.map((s, i) => <radialGradient key={i} id={`${id}-g${i}`}><stop offset="0" stopColor={s.color} stopOpacity=".55" /><stop offset=".55" stopColor={s.color} stopOpacity=".18" /><stop offset="1" stopColor={s.color} stopOpacity="0" /></radialGradient>)}</defs>
  <circle cx="170" cy="170" r="168" fill={`url(#${id}-sol)`} />{spots.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={`url(#${id}-g${i})`} />)}
</svg> : null;
/** Luz del centro y bisel de un cristal. Los apagados solo llevan un bisel tenue. */
export const GlassShape = ({ id, d, on }: { id: string; d: string; on: boolean }) => <>
  {on && <path d={d} fill={`url(#${id}-lum)`} />}
  <path d={d} fill="none" stroke={`url(#${id}-edge)`} strokeWidth={on ? 2 : 1.5} opacity={on ? 1 : .22} />
</>;

/** Cristal pequeño del borde, como una gema: un punto de luz arriba. */
export const Bead = ({ x, y, r, fill, on }: { x: number; y: number; r: number; fill: string; on: boolean }) => <><circle cx={x} cy={y} r={r} fill={fill} className="transition-[fill] duration-500" /><circle cx={x} cy={y} r={r * .92} fill="url(#gema)" opacity={on ? 1 : .35} /></>;
export const BeadDefs = () => <radialGradient id="gema" cx=".34" cy=".28" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset=".38" stopColor="#fff" stopOpacity=".1" /><stop offset="1" stopColor="#1a0810" stopOpacity=".32" /></radialGradient>;

/** Relieve y reflejos sobre los cristales. `paths`: su contorno; los apagados se notan menos. */
export function GlassLight({ paths }: { paths: { d: string; on: boolean }[] }) {
  const box = useRef<HTMLDivElement>(null), key = paths.map((p) => +p.on).join('') + paths.length;
  const mask = useMemo(() => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 340">${paths.map((p) => `<path d="${p.d}"${p.on ? '' : ' fill-opacity=".3"'}/>`).join('')}</svg>`)}")`, [key]); // eslint-disable-line
  // Fuera de la pantalla no se mueve nada: no gasta batería.
  useEffect(() => {
    const el = box.current; if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-live', e.isIntersecting)); io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={box} aria-hidden="true" className="glass-fx" style={{ WebkitMaskImage: mask, maskImage: mask }}><i className="glass-relief" /><i className="glass-caustic" /><i className="glass-sheen" /></div>;
}
