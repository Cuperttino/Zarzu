// La Hora Zarzu fuera de su pantalla: el aviso en Hoy mientras dura, la tarjeta del grupo y el mensaje cuando ganas un sobre.
import { useEffect, useReducer, useRef, useState } from 'react';
import { Icon, Link } from './ui.tsx';
import { CuentaAtras, Vela } from './Vela.tsx';
import { repaint, usePath } from '../lib/app.ts';
import { cached, groupsAvailable, onGroups, refreshGroup, type GState } from '../lib/groups.ts';
import { enPeligro, horaNow, misSobres, reloj, running, useTick, type Sobre } from '../lib/hora.ts';
import { useStore } from '../lib/store.ts';

/** El sobre, cerrado. Dorado si llegó todo el grupo. */
export function SobreIcon({ gold, size = 48, className = '' }: { gold?: boolean; size?: number; className?: string }) {
  const [a, b, c] = gold ? ['#f6cf62', '#d99a1c', '#fff0b8'] : ['#f7e4d2', '#dcb898', '#fffaf3'];
  return <svg viewBox="0 0 96 72" width={size} height={size * .75} aria-hidden="true" className={`shrink-0 ${className}`}><rect x="2" y="4" width="92" height="66" rx="9" fill={b} /><path d="M2 61 40 33h16l38 28a9 9 0 0 1-9 9H11a9 9 0 0 1-9-9Z" fill={a} /><path d="M11 4h74a9 9 0 0 1 7.500 4L53 40a8 8 0 0 1-10 0L3.500 8A9 9 0 0 1 11 4Z" fill={c} /><circle cx="48" cy="40" r="12" fill="#8d1b32" /><path d="M48 32.500v15M43 37.500h10" stroke="#ffd98a" strokeWidth="2.600" strokeLinecap="round" /></svg>;
}

/** En Hoy, arriba del todo, mientras dura la Hora Zarzu de alguno de tus grupos (o si tienes un sobre sin abrir). */
export function HoraStrip() {
  const grupos = useStore((s) => s.grupos), [, again] = useReducer((n: number) => n + 1, 0), on = groupsAvailable(), codes = grupos.map((g) => g.code).join(); useStore((s) => s.album);
  useEffect(() => { if (!on) return; const off = onGroups(again), t = setInterval(() => { const h = new Date().getHours(); if (!document.hidden && h >= 11 && h < 20) grupos.forEach((g) => refreshGroup(g, 55_000)); }, 60_000); return () => { off(); clearInterval(t); }; }, [codes, on]); // eslint-disable-line
  const all = grupos.map((g) => cached(g.code)).filter((x): x is GState => !!x), live = all.filter((s) => running(s)), st = live.find((s) => !running(s)!.here[s.me]) ?? live[0];
  useTick(!!st, st?.hora?.skew);
  const sobre = misSobres()[0];
  if (!st) { const risk = all.find((s) => enPeligro(s, s.me)); return risk || sobre ? <>{risk && <PeligroRow st={risk} />}{sobre && <SobreRow s={sobre} className={risk ? 'mt-3' : 'mt-5'} />}</> : null; }
  const h = running(st)!, now = horaNow(st), here = !!h.here[st.me];
  return <Link to={`/grupos/${st.group.code}/hora`} label={`Hora Zarzu de ${st.group.name}. ${here ? 'Ya has llegado' : 'Entra a rezar'}`} className="hora-viva press mt-5 flex items-center gap-3 rounded-3xl py-3 pl-3 pr-4 text-tinta">
    <Vela lit left={(h.end - now) / (h.end - h.start)} className="h-[4.6rem] w-[3.85rem] shrink-0" />
    <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">Hora Zarzu, {st.group.name}</span><span className="mt-1.5 block"><CuentaAtras ms={h.end - now} size="sm" /></span><span className="mt-1.5 block text-[13.5px] font-medium leading-snug">{here ? 'Has llegado. Tu aureola está encendida.' : enPeligro(st, st.me) ? 'Reza un momento o tu aureola se apagará' : 'Reza un momento y enciende tu aureola'}</span></span>
    <Icon name="chevron" size={18} />
  </Link>;
}
/** Has faltado a la última: aún la tienes, pero no aguanta otra. */
function PeligroRow({ st }: { st: GState }) {
  return <Link to={`/grupos/${st.group.code}/hora`} className="press mt-5 flex items-center gap-4 rounded-3xl bg-pop-soft p-4 text-ink"><Icon name="candle" size={30} className="shrink-0 text-gold" /><span className="min-w-0 flex-1"><b className="block text-[15.5px] font-semibold">No dejes que se apague tu aureola</b><span className="mt-0.5 block text-[13.5px] leading-snug text-ink-2">Faltaste a la última Hora Zarzu de {st.group.name}. Si llegas a la próxima, la conservas.</span></span><Icon name="chevron" size={16} /></Link>;
}
function SobreRow({ s, className = '' }: { s: Sobre; className?: string }) {
  return <Link to={`/grupos/${s.code}/hora`} className={`press flex items-center gap-4 rounded-3xl bg-deep-2 p-3.5 text-on-deep ${className}`}><SobreIcon gold={s.gold} size={52} /><span className="min-w-0 flex-1"><b className="block text-[15.5px] font-semibold">{s.gold ? 'Tienes un sobre dorado' : 'Tienes un sobre por abrir'}</b><span className="block text-[13.5px] text-on-deep-2">De la Hora Zarzu de {s.group}</span></span><Icon name="chevron" size={16} /></Link>;
}

/** En la pantalla del grupo. */
export function HoraGroupCard({ st }: { st: GState }) {
  const h = running(st), last = st.hora?.last, today = last?.day === st.hora?.today; useTick(!!h, st.hora?.skew); useStore((s) => s.album);
  if (!st.hora) return null;
  const now = horaNow(st), n = last ? Object.keys(last.here).length : 0, sobre = misSobres().find((s) => s.code === st.group.code);
  return <Link to={`/grupos/${st.group.code}/hora`} label="Hora Zarzu" className={`press mt-3 flex items-center gap-4 rounded-3xl p-4 ${h ? 'hora-viva text-tinta' : 'tile'}`}>
    {sobre && !h ? <SobreIcon gold={sobre.gold} size={54} /> : <span className={`grid h-16 w-14 shrink-0 place-items-center rounded-2xl ${h ? '' : 'bg-deep'}`}><Vela lit={!!h} left={h ? (h.end - now) / (h.end - h.start) : .8} className="h-14" /></span>}
    <span className="min-w-0 flex-1"><b className="block text-[16.5px] font-semibold">Hora Zarzu</b>
      {h ? <span className="mt-1 block"><CuentaAtras ms={h.end - now} size="sm" /></span> : <span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{sobre ? `Tienes un sobre${sobre.gold ? ' dorado' : ''} por abrir` : today ? `La de hoy fue a las ${reloj(last!.start)}. ${n === 0 ? 'No llegó nadie.' : n === 1 ? 'Llegó una persona.' : `Llegasteis ${n}.`}` : st.hora.no ? 'Hoy no ha habido. Mañana, otra' : 'Hoy, a una hora sorpresa'}</span>}</span>
    <Icon name="chevron" size={16} className={h ? '' : 'text-muted/70'} />
  </Link>;
}

/** «Has llegado»: sale en cualquier pantalla al ganar un sobre, y se va solo a los diez segundos. */
export function SobreToast() {
  const path = usePath(), known = useRef<Set<string> | null>(null), [s, setS] = useState<Sobre | null>(null);
  useEffect(() => {
    known.current = new Set(misSobres().map((x) => x.key));
    return onGroups(() => { const now = misSobres(), neu = now.filter((x) => !known.current!.has(x.key)); now.forEach((x) => known.current!.add(x.key)); if (neu.length) setS(neu.find((x) => x.gold) ?? neu[neu.length - 1]); });
  }, []);
  useEffect(() => { if (!s) return; const t = setTimeout(() => { setS(null); repaint(); }, 10000); return () => clearTimeout(t); }, [s]);
  const hide = !s || path === '/' || /^\/grupos\/[^/]+\/hora/.test(path); useEffect(() => { if (s && hide) setS(null); }, [s, hide]);
  if (hide || !s) return null;
  return <div role="status" className="sheet fixed inset-x-3 bottom-[calc(var(--dock)+.5rem)] z-40 mx-auto flex max-w-md items-center gap-3 rounded-3xl bg-deep p-3 text-on-deep shadow-[var(--shadow-float)] md:bottom-8">
    <Link to={`/grupos/${s.code}/hora`} className="press flex min-w-0 flex-1 items-center gap-3.5"><SobreIcon gold={s.gold} size={56} /><span className="min-w-0"><b className="block text-[15.5px] font-semibold">{s.gold ? '¡Estáis todos!' : 'Has llegado a la Hora Zarzu'}</b><span className="block text-[13.5px] text-on-deep-2">{s.gold ? 'Abre tu sobre dorado' : 'Abre tu sobre'}</span></span></Link>
    <button aria-label="Cerrar" onClick={() => { setS(null); repaint(); }} className="grid size-11 shrink-0 place-items-center rounded-full"><Icon name="close" size={20} /></button>
  </div>;
}
