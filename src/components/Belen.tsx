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
  const sub = left === 0 ? 'Adoran al Niño y le ofrecen oro, incienso y mirra' : `Los Reyes Magos están de camino: ${left === 1 ? 'llegan mañana' : `llegan en ${left} días`}`;
  return <Link to="/adviento" label={`${title}. ${sub}`} className="belen brut press rise relative mt-5 block h-[15.5rem] overflow-hidden rounded-2xl lg:mt-8 lg:h-[19rem]" style={{ animationDelay: '80ms' }}>
    <img src="/img/belen.webp" alt="" width={800} height={500} decoding="async" className="absolute inset-0 size-full object-cover object-[50%_45%]" />
    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#0b1240]/80 via-[#0b1240]/15 to-transparent" />
    <span className="pointer-events-none absolute left-4 top-3.5 max-w-[80%] text-white [text-shadow:0_1px_6px_rgba(0,0,0,.5)] lg:left-6 lg:top-5">
      <span className="display block text-[1.4rem] leading-none lg:text-[2.2rem]">{title}</span>
      <span className="mt-1 block text-[12.5px] font-semibold leading-snug text-[#e9e3ff] lg:text-[14.5px]">{sub}</span>
    </span>
  </Link>;
}
