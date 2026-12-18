// Tema navideño: la tarjeta del belén en el Inicio, con el cuadro del Nacimiento
// y la cuenta atrás hasta la llegada de los Reyes Magos (6 de enero).
import { babyInManger, daysToEpiphany } from '../lib/advent.ts';
import { useChristmas } from '../lib/store.ts';
import { Link } from './ui.tsx';

/** Tarjeta del belén en el Inicio, solo con el tema navideño puesto. */
export function BelenBanner({ now = new Date() }: { now?: Date }) {
  const on = useChristmas();
  if (!on) return null;
  const baby = babyInManger(now), left = daysToEpiphany(now);
  const title = baby ? (left === 0 ? '¡Hoy llegan los Reyes Magos!' : 'Ha nacido el Salvador') : 'Se acerca la Navidad';
  const toXmas = Math.round((new Date(now.getFullYear(), 11, 25).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
  const sub = left === 0 ? 'Adoran al Niño y le ofrecen oro, incienso y mirra'
    : !baby ? (toXmas === 1 ? 'Esta noche es Nochebuena' : `Faltan ${toXmas} días`)
    : left === 1 ? 'Mañana llegan los Reyes Magos' : `Faltan ${left} días para los Reyes Magos`;
  return <Link to="/adviento" label={sub ? `${title}. ${sub}` : title} className="belen brut press rise relative mt-5 block h-[15.5rem] overflow-hidden rounded-2xl lg:mt-8 lg:h-[19rem]" style={{ animationDelay: '80ms' }}>
    <img src="/img/belen.webp" alt="" width={800} height={500} decoding="async" className="absolute inset-0 size-full object-cover object-[50%_45%]" />
    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#0b1240]/80 via-[#0b1240]/15 to-transparent" />
    <span className="pointer-events-none absolute left-5 top-4 max-w-[80%] text-white [text-shadow:0_1px_6px_rgba(0,0,0,.5)] lg:left-6 lg:top-5">
      <span className="block font-serif text-[1.6rem] italic leading-tight lg:text-[2.3rem]" style={{ fontFamily: 'Newsreader, Georgia, serif' }}>{title}</span>
      {sub && <span className="mt-1 block text-[11.5px] font-bold uppercase leading-snug tracking-[.12em] text-[#f0d999] lg:text-[13px]">{sub}</span>}
    </span>
  </Link>;
}
