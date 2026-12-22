// «Voy a esta misa»: eliges la hora en el radar, sale en Hoy con el botón de cómo llegar y el calendario del móvil te avisa un rato antes.
import { lazy, Suspense, useEffect, useState } from 'react';
import { Button, Icon } from './ui.tsx';
import { misaIcs, googleCalendar } from '../lib/reminders.ts';
import { massAt, massOver } from '../lib/misa.ts';
import { untilLabel } from '../lib/massTimes.ts';
import { longDate, today } from '../lib/dates.ts';
import { setState, useStore, type PlannedMass } from '../lib/store.ts';
import type { MisasChurch } from '../../server/misas.ts';

// El pasaporte solo hace falta cuando la misa ya ha empezado.
const SealButton = lazy(() => import('../screens/Pasaporte.tsx').then((m) => ({ default: m.SealButton })));

export const churchOf = (m: MisasChurch): PlannedMass['church'] => ({ id: m.id, name: m.name, town: m.town, address: m.address, lat: m.lat, lon: m.lon, url: m.url.replace(/\/\d{4}-\d{2}-\d{2}$/, '') });
const same = (a: PlannedMass | null, id: number, at: string) => a?.church.id === id && a.at === at;
const useNow = () => { const [n, set] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => set(new Date()), 30_000); return () => clearInterval(t); }, []); return n; };
const dayText = (at: Date, now: Date) => { const d = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n).toDateString(); return at.toDateString() === d(0) ? 'Hoy' : at.toDateString() === d(1) ? 'Mañana' : longDate(`${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`).replace(/^./, (c) => c.toUpperCase()); };

/** Horas de misa de un día. Tocar una hora que aún no ha pasado es decir «voy a esta». */
export function MassTimes({ church, day, times, past }: { church: PlannedMass['church']; day: string; times: string[]; past: (t: string) => boolean }) {
  const plan = useStore((s) => s.misa);
  return <div className="mt-1.5 flex flex-wrap gap-2">{times.map((t) => {
    if (past(t)) return <span key={t} className="tabular grid min-h-11 place-items-center rounded-full px-3 text-[15px] text-muted line-through">{t}</span>;
    const at = `${day}T${t}`, on = same(plan, church.id, at);
    return <button key={t} aria-pressed={on} aria-label={on ? `Vas a la misa de las ${t}. Toca para quitarla` : `Voy a la misa de las ${t}`} onClick={() => setState({ misa: on ? null : { church, at } })}
      className={`press tabular inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[16px] font-semibold transition-colors ${on ? 'bg-pop text-tinta' : 'bg-pop-soft text-gold'}`}>{on && <Icon name="check" size={16} />}{t}</button>;
  })}</div>;
}

/** «Voy a la misa de las 20:00», para la tarjeta de tu parroquia. No sale si ya la tienes elegida. */
export function GoToNext({ m, at }: { m: MisasChurch; at: Date }) {
  const n = (x: number) => String(x).padStart(2, '0'), key = `${at.getFullYear()}-${n(at.getMonth() + 1)}-${n(at.getDate())}T${n(at.getHours())}:${n(at.getMinutes())}`, on = useStore((s) => same(s.misa, m.id, key));
  return on ? <p className="mt-4 flex items-center gap-1.5 text-[14.5px] font-semibold text-ok"><Icon name="check" size={16} />Vas a la de las {key.slice(11)}</p>
    : <Button className="mt-4" onClick={() => setState({ misa: { church: churchOf(m), at: key } })}><Icon name="check" size={17} />Voy a la de las {key.slice(11)}</Button>;
}

/** Botón para que el calendario del móvil avise antes de la misa. */
function Remind({ p, kind }: { p: PlannedMass; kind?: 'ghost' }) {
  const [done, setDone] = useState(false);
  const save = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([misaIcs(p)], { type: 'text/calendar' })); a.download = 'voy-a-misa.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); setDone(true);
  };
  return <><Button kind={kind} onClick={save}><Icon name="bell" size={18} />Avísame antes</Button>
    {done && <p role="status" className="basis-full text-[13.5px] leading-snug opacity-80">Abre el archivo y guárdalo en tu calendario: te avisará 45 minutos antes. ¿Usas Google Calendar? <a href={googleCalendar(p)} target="_blank" rel="noopener" className="font-semibold underline">Añádela ahí</a>.</p>}</>;
}

/** En la ficha de la iglesia, después de elegir hora. */
export function PlannedHere({ id }: { id: number }) {
  const p = useStore((s) => s.misa), now = useNow(); if (!p || p.church.id !== id || massOver(p, now)) return null;
  const at = massAt(p);
  return <div className="mt-4 rounded-2xl bg-paper p-4" role="status"><p className="text-[16px] font-semibold leading-snug">{dayText(at, now)} vas a la misa de las {p.at.slice(11)}</p><p className="mt-0.5 text-[14px] leading-snug text-muted">La tienes en la primera pantalla de Zarzu, con cómo llegar.</p><div className="mt-3 flex flex-wrap gap-2"><Remind p={p} /></div></div>;
}

/** Tarjeta de Hoy con la misa elegida. Desde que empieza, y hasta que acaba el día, invita a sellar el pasaporte. */
export function MisaCard() {
  const p = useStore((s) => s.misa), now = useNow(); if (!p || massOver(p, now)) return null;
  const at = massAt(p), began = at <= now, c = p.church;
  return <section aria-label="Tu misa" className="feature mt-7 rounded-3xl p-5">
    <div className="flex items-center gap-3.5">
      <p className="display tabular text-[2.3rem] leading-none text-pop">{p.at.slice(11)}</p>
      <p className="min-w-0 text-[14px] leading-snug text-on-deep-2">{began ? 'Tu misa de hoy' : `${dayText(at, now)}${p.at.slice(0, 10) === today() && untilLabel(at, now) !== 'Hoy' ? `, ${untilLabel(at, now).toLowerCase()}` : ''}${c.town ? `, en ${c.town}` : ''}`}</p>
    </div>
    <h2 className="mt-3 font-sans text-[18px] font-semibold leading-tight tracking-[-.01em]">{c.name}</h2>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {began ? <span className="text-ink"><Suspense fallback={null}><SealButton church={{ id: `m${c.id}`, name: c.name, town: c.town, address: c.address, lat: c.lat, lon: c.lon }} /></Suspense></span>
        : <><a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lon}`} target="_blank" rel="noopener"><Button><Icon name="route" size={18} />Cómo llegar</Button></a><Remind p={p} kind="ghost" /></>}
      <button onClick={() => setState({ misa: null })} className="min-h-11 px-2 text-[14.5px] font-medium text-on-deep-2 underline underline-offset-4">{began ? 'Ocultar' : 'Ya no voy'}</button>
    </div>
  </section>;
}
