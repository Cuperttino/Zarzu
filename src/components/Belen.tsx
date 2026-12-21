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
  return <Link to="/adviento" label={sub ? `${title}. ${sub}` : title} className="belen press relative mt-3 block h-[17rem] overflow-hidden rounded-3xl lg:h-[20rem]">
    <img src="/img/belen.webp" alt="" width={800} height={500} decoding="async" className="absolute inset-0 size-full object-cover object-[50%_45%]" />
    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#0b1240]/85 via-[#0b1240]/20 to-transparent" />
    <span className="pointer-events-none absolute inset-x-6 top-6 text-white">
      <span className="display block text-[1.35rem] lg:text-[1.8rem]">{title}</span>
      {sub && <span className="mt-2 block text-[15px] font-medium leading-snug text-[#ffe6a8]">{sub}</span>}
    </span>
  </Link>;
}
