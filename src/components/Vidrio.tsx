// Cristal de las vidrieras, al estilo «liquid glass»: liso y transparente, teñido del color de cada cosa, con el borde que brilla
// y luces de color moviéndose por detrás. En Safari una web no puede deformar lo que hay detrás de un cristal, así que se imita con
// el canto claro (donde un vidrio grueso dobla la luz). Lo que se mueve son dos capas aparte que solo giran o se desplazan: el
// rosetón no se redibuja, así que en el iPhone va fluido, y fuera de la pantalla se para.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

/** Piezas comunes. `colors`: color de cada cristal, o null si está apagado (vidrio sin teñir). */
export const GlassDefs = ({ id, colors, paths }: { id: string; colors: (string | null)[]; paths: string[] }) => <defs>
  {/* Borde: dos brillos opuestos, arriba a la izquierda y abajo a la derecha, y casi nada en medio. */}
  <linearGradient id={`${id}-rim`} x1=".12" y1="0" x2=".88" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".98" /><stop offset=".3" stopColor="#fff" stopOpacity=".28" /><stop offset=".55" stopColor="#fff" stopOpacity=".12" /><stop offset=".78" stopColor="#fff" stopOpacity=".3" /><stop offset="1" stopColor="#fff" stopOpacity=".85" /></linearGradient>
  <linearGradient id={`${id}-sheen`} x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".4" stopColor="#fff" stopOpacity=".03" /><stop offset=".7" stopColor="#fff" stopOpacity=".03" /><stop offset="1" stopColor="#fff" stopOpacity=".34" /></linearGradient>
  {colors.map((c, i) => c && <radialGradient key={i} id={`${id}-c${i}`} r=".62"><stop offset="0" stopColor={c} stopOpacity=".98" /><stop offset=".6" stopColor={c} stopOpacity=".9" /><stop offset="1" stopColor={c} stopOpacity=".7" /></radialGradient>)}
  {paths.map((d, i) => <clipPath key={i} id={`${id}-p${i}`}><path d={d} /></clipPath>)}
</defs>;
/** Canto del vidrio: trazos cada vez más finos, uno sobre otro, que hacen de degradado sin usar filtros (en Safari son lentos y borrosos). */
const LENS = [17.4, 13, 9.2, 5.8, 3];
/** Un cristal: cuerpo teñido, canto claro que se pierde hacia dentro y borde con brillo. */
export const GlassShape = ({ id, i, d, on }: { id: string; i: number; d: string; on: boolean }) => <>
  {!on && <path d={d} transform="translate(0 3.5)" fill="#000" fillOpacity=".13" />}
  <path d={d} className="glass" fill={on ? `url(#${id}-c${i})` : '#fff'} fillOpacity={on ? 1 : .07} />
  <path d={d} fill={`url(#${id}-sheen)`} opacity={on ? .8 : .28} />
  <g clipPath={`url(#${id}-p${i})`} fill="none" stroke="#fff" opacity={on ? 1 : .4}>{LENS.map((w) => <path key={w} d={d} strokeWidth={w} strokeOpacity=".078" />)}</g>
  <path d={d} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.7" opacity={on ? 1 : .55} />
</>;
/** Gota de cristal del borde. */
export const Drop = ({ id, x, y, r, fill, on }: { id: string; x: number; y: number; r: number; fill: string; on: boolean }) => <>
  <circle cx={x} cy={y} r={r} fill={on ? fill : '#fff'} fillOpacity={on ? .82 : .08} className="transition-[fill,fill-opacity] duration-500" />
  <circle cx={x} cy={y} r={r} fill={`url(#${id}-sheen)`} opacity={on ? 1 : .4} /><circle cx={x} cy={y} r={r - .5} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.1" opacity={on ? 1 : .5} />
</>;

/** Marca la vidriera como «a la vista»: fuera de la pantalla no se mueve nada y no gasta batería. */
function useLive() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-live', e.isIntersecting));
    const t = setTimeout(() => io.observe(el), 500); return () => { clearTimeout(t); io.disconnect(); }; // las luces echan a andar cuando la página ya ha terminado de entrar
  }, []);
  return box;
}
/** Luces de color que se pasean por detrás y se ven a través del cristal. Con más cristales encendidos, más luz. */
export function GlassAura({ colors, light }: { colors: string[]; /** De 0 a 1. */ light: number }) {
  const box = useLive(), c = colors.length ? colors : ['var(--deep-2)'], at = (i: number) => c[Math.floor((i * c.length) / 4) % c.length];
  return <div ref={box} aria-hidden="true" className="glass-aura" style={{ opacity: .22 + .78 * light, '--a': at(0), '--b': at(1), '--c': at(2), '--d': at(3) } as CSSProperties}><i /><i /></div>;
}
/** Luz que recorre los bordes, cristal a cristal. */
export function GlassLight({ paths }: { paths: { d: string; on: boolean }[] }) {
  const [on, setOn] = useState(false); useEffect(() => { const t = setTimeout(() => setOn(true), 480); return () => clearTimeout(t); }, []);
  return on ? <Light paths={paths} /> : null;
}
function Light({ paths }: { paths: { d: string; on: boolean }[] }) {
  const box = useLive(), key = paths.map((p) => +p.on).join('') + paths.length;
  const mask = useMemo(() => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 340" fill="none" stroke="#000">${paths.map((p) => `<path d="${p.d}" stroke-width="5" stroke-opacity="${p.on ? .28 : .08}"/><path d="${p.d}" stroke-width="1.8" stroke-opacity="${p.on ? 1 : .4}"/>`).join('')}</svg>`)}")`, [key]); // eslint-disable-line
  return <div ref={box} aria-hidden="true" className="glass-fx" style={{ WebkitMaskImage: mask, maskImage: mask }}><i /></div>;
}
