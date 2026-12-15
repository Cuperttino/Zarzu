// Adviento y Navidad: corona de Adviento, novena de Navidad y felicitaciones.
import { useEffect, useRef, useState } from 'react';
import { Button, Chip, Icon, Input, Link, Notice, Page, Section } from '../components/ui.tsx';
import { ListenButton } from '../components/Narrator.tsx';
import { CANDLES, CARD_VERSES, CHRISTMAS_CANDLE, NOVENA, NOVENA_PRAYER, type Candle } from '../data/navidad.ts';
import { adventSeason, novenaDay, type Season } from '../lib/advent.ts';
import { today } from '../lib/dates.ts';
import { getState, logActivity, setState, useStore } from '../lib/store.ts';
import { novenaIcs } from '../lib/reminders.ts';
import { CARD_DESIGNS, drawCard, shareCard, type CardDesign } from '../lib/christmasCard.ts';

// Vela de esta semana encendida por el usuario (las de semanas anteriores ya lo están).
// Se guarda en el estado (sincronizado con Puter): semanas encendidas por año.
const NO_WEEKS: number[] = [];
const useLitWeeks = (s: Season) => useStore((st) => (s ? st.corona?.[String(s.year)] : undefined)) ?? NO_WEEKS;
const isLitNow = (s: Season, weeks: number[]) => !!s && s.mode === 'adviento' && weeks.includes(s.week);
function lightCandle(s: Season) {
  if (!s || s.mode !== 'adviento') return;
  const all = { ...(getState().corona ?? {}) }, y = String(s.year);
  if ((all[y] ?? []).includes(s.week)) return;
  all[y] = [...(all[y] ?? []), s.week].sort(); setState({ corona: all });
  logActivity({ kind: 'prayer', ref: `corona-${s.year}-${s.week}`, label: `Corona de Adviento: ${CANDLES[s.week - 1].name.toLowerCase()}` });
}
// Las velas encendidas antes de este cambio se guardaban solo en el dispositivo: se pasan al estado una vez.
let migrated = false;
function migrateLocalCandles() {
  if (migrated) return; migrated = true;
  try {
    const all = { ...(getState().corona ?? {}) }; let changed = false;
    for (const k of Object.keys(localStorage)) {
      const m = /^zarzu\.corona\.(\d{4})\.([1-4])$/.exec(k);
      if (!m || localStorage.getItem(k) !== '1') continue;
      const w = +m[2], list = all[m[1]] ?? [];
      if (!list.includes(w)) { all[m[1]] = [...list, w].sort(); changed = true; }
      localStorage.removeItem(k);
    }
    if (changed) setState({ corona: all });
  } catch {}
}

// ---------- La corona ----------
const PURPLE = '#6b2fb3', PINK = '#ff7ab3';
/** Corona de Adviento: cuatro velas (tres moradas y una rosa) y la blanca de Cristo en el centro en Navidad. */
export function Wreath({ lit, christ = false, size = 280, glowing }: { lit: number; christ?: boolean; size?: number; glowing?: number }) {
  // Velas colocadas sobre la corona vista en perspectiva: detrás las 2 y 3, delante la 1 y la 4.
  const pos = [{ x: 82, y: 150 }, { x: 118, y: 118 }, { x: 202, y: 118 }, { x: 238, y: 150 }];
  const order = [1, 2, 0, 3];
  const candle = (i: number) => {
    const c = CANDLES[i], p = pos[i], on = i < lit, h = 70;
    return <g key={i}>
      <rect x={p.x - 11} y={p.y - h} width="22" height={h} rx="5" fill={c.color === 'rosa' ? PINK : PURPLE} stroke="var(--edge)" strokeWidth="3" />
      <line x1={p.x} y1={p.y - h} x2={p.x} y2={p.y - h - 8} stroke="var(--edge)" strokeWidth="2.5" strokeLinecap="round" />
      {on && <g className={glowing === i ? 'flame-pop' : 'flame'} style={{ transformOrigin: `${p.x}px ${p.y - h - 6}px` }}>
        <circle cx={p.x} cy={p.y - h - 18} r="16" fill="#ffe14d" opacity=".28" />
        <path d={`M${p.x} ${p.y - h - 34} C ${p.x + 11} ${p.y - h - 20}, ${p.x + 8} ${p.y - h - 6}, ${p.x} ${p.y - h - 6} C ${p.x - 8} ${p.y - h - 6}, ${p.x - 11} ${p.y - h - 20}, ${p.x} ${p.y - h - 34} Z`} fill="#ffb300" stroke="var(--edge)" strokeWidth="2.5" />
        <path d={`M${p.x} ${p.y - h - 24} C ${p.x + 4} ${p.y - h - 16}, ${p.x + 3} ${p.y - h - 9}, ${p.x} ${p.y - h - 9} C ${p.x - 3} ${p.y - h - 9}, ${p.x - 4} ${p.y - h - 16}, ${p.x} ${p.y - h - 24} Z`} fill="#fff6c2" />
      </g>}
    </g>;
  };
  const leaves = Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * Math.PI * 2; return { x: 160 + Math.cos(a) * 112, y: 150 + Math.sin(a) * 40, r: (a * 57) % 360 }; });
  return <svg viewBox="0 0 320 230" width={size} height={size * 230 / 320} role="img" aria-label={`Corona de Adviento con ${lit} ${lit === 1 ? 'vela encendida' : 'velas encendidas'}${christ ? ' y la vela de Cristo' : ''}`} className="block overflow-visible">
    <ellipse cx="160" cy="160" rx="135" ry="50" fill="#1f6b3a" stroke="var(--edge)" strokeWidth="3" />
    <ellipse cx="160" cy="154" rx="86" ry="24" fill="var(--paper)" stroke="var(--edge)" strokeWidth="3" />
    {leaves.map((l, k) => <ellipse key={k} cx={l.x} cy={l.y + 8} rx="14" ry="6" fill={k % 2 ? '#2e8b4f' : '#3fa864'} stroke="var(--edge)" strokeWidth="1.5" transform={`rotate(${l.r % 60 - 30} ${l.x} ${l.y + 8})`} />)}
    {[40, 150, 260].map((x, k) => <circle key={k} cx={x} cy={k === 1 ? 202 : 170} r="7" fill="#e0283c" stroke="var(--edge)" strokeWidth="2" />)}
    {order.slice(0, 2).map(candle)}
    {christ && <g>
      <rect x="148" y="62" width="24" height="92" rx="5" fill="#fff" stroke="var(--edge)" strokeWidth="3" />
      <g className="flame"><circle cx="160" cy="40" r="18" fill="#ffe14d" opacity=".3" /><path d="M160 22 C 172 36, 169 52, 160 52 C 151 52, 148 36, 160 22 Z" fill="#ffb300" stroke="var(--edge)" strokeWidth="2.5" /></g>
    </g>}
    {order.slice(2).map(candle)}
  </svg>;
}

/** Tarjeta del Inicio durante el Adviento y la Navidad. */
export function AdventCard() {
  const s = adventSeason(), weeks = useLitWeeks(s);
  useEffect(migrateLocalCandles, []);
  if (!s) return null;
  const c = s.mode === 'adviento' ? CANDLES[s.week - 1] : null;
  const week = s.mode === 'adviento' ? s.week : 5, lit = s.mode === 'adviento' ? week - 1 + (isLitNow(s, weeks) ? 1 : 0) : 4;
  return <section className="rise mt-4" style={{ animationDelay: '200ms' }}>
    <Link to="/adviento" className="brut press flex items-center gap-3 overflow-hidden rounded-2xl bg-paper py-2 pl-5 pr-2">
      <span className="min-w-0 flex-1">
        <span className="display block text-[2.1rem] leading-none">{s.mode === 'adviento' ? 'Corona de Adviento' : '¡Feliz Navidad!'}</span>
        <span className="mt-1.5 block text-[13.5px] leading-snug text-muted">{c ? <>{week}.ª semana · vela de la <b className="font-semibold text-ink">{c.name.toLowerCase()}</b>{lit < week ? '. Enciéndela' : ''}</> : 'La vela de Cristo ya está encendida'}</span>
      </span>
      <span className="shrink-0"><Wreath lit={lit} christ={s.mode === 'navidad'} size={132} /></span>
    </Link>
  </section>;
}


// ---------- Tarjeta destacada de la novena (Inicio, Oración y Adviento) ----------
/** Del 1 al 24 de diciembre: cuenta atrás hasta el 16 y, durante la novena, el día de hoy y el progreso. */
export function NovenaCard({ className = 'mt-4', compact = false }: { className?: string; compact?: boolean }) {
  const done = new Set(useStore((st) => st.novena?.[year()]) ?? NONE), [aviso, setAviso] = useState(false);
  const d = today(), md = d.slice(5), nd = novenaDay(d);
  if (md < '12-01' || md > '12-24') return null;
  const before = !nd, left = 16 - +md.slice(3), todayDone = !!nd && done.has(nd), pending = nd ? NOVENA.slice(0, nd).filter((x) => !done.has(x.day)).length : 0;
  if (compact) return <Link to={nd ? `/adviento/novena/${nd}` : '/adviento/novena'} className={`brut press rise flex items-center gap-3 rounded-2xl bg-blue py-3 pl-4 pr-3 text-white ${className}`} style={{ animationDelay: '220ms' }}>
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 shrink-0 text-sun"><path fill="currentColor" d="M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z" /></svg>
    <span className="min-w-0 flex-1"><b className="block text-[15.5px] font-bold">Novena de Navidad</b>
      <span className="block truncate text-[13px] text-[#dfe3ff]">{before ? (left === 1 ? 'Empieza mañana' : `Empieza el 16 · faltan ${left} días`) : todayDone ? `Día ${nd} de 9 · rezado hoy` : `Día ${nd} de 9 · ${NOVENA[nd - 1].title}`}</span></span>
    {nd ? <span className="shrink-0 rounded-full bg-sun px-2.5 py-1 text-[12.5px] font-extrabold text-[#111] tabular">{done.size}/9</span> : null}
    <Icon name="chevron" size={16} className="shrink-0 text-[#dfe3ff]" />
  </Link>;
  return <section className={`rise ${className}`} style={{ animationDelay: '220ms' }} aria-label="Novena de Navidad">
    <div className="brut relative overflow-hidden rounded-2xl bg-blue p-5 text-white">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="star-glow pointer-events-none absolute right-4 top-4 size-16 text-sun lg:size-20"><path fill="currentColor" d="M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z" /></svg>
      <p className="relative text-[13px] font-bold uppercase tracking-wide text-sun">{before ? `Empieza el 16 de diciembre` : `Día ${nd} de 9 · ${+md.slice(3)} de diciembre`}</p>
      <h2 className="display relative mt-1 pr-16 text-[2.2rem] leading-[.95] lg:text-[2.6rem]">Novena de Navidad</h2>
      <p className="relative mt-2 max-w-[34ch] pr-14 text-[15px] sm:pr-0 leading-snug text-[#dfe3ff]">{before
        ? `Nueve días para preparar el corazón antes de Nochebuena. ${left === 1 ? 'Empieza mañana.' : `Faltan ${left} días.`}`
        : <>Hoy: <b className="font-bold text-white">{NOVENA[nd - 1].title}</b> ({NOVENA[nd - 1].reference})</>}</p>
      <div className="relative mt-4 flex gap-1.5" aria-label={`${done.size} de 9 días rezados`}>{NOVENA.map((x) => <span key={x.day} className={`h-2 flex-1 rounded-full ${done.has(x.day) ? 'bg-sun' : x.day === nd ? 'bg-white/70' : 'bg-white/20'}`} />)}</div>
      <div className="relative mt-4 flex flex-wrap items-center gap-2.5">
        {before ? <>
          <button onClick={() => { downloadNovena('21:00'); setAviso(true); }} className="press inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#111] bg-sun px-4 text-[15.5px] font-extrabold text-[#111] shadow-[3px_3px_0_#111]"><Icon name="bell" size={18} />Avísame cada día</button>
          <Link to="/adviento/novena" className="inline-flex min-h-12 items-center px-2 text-[15px] font-bold underline decoration-sun decoration-2 underline-offset-4">Ver la novena</Link>
        </> : <>
          <Link to={`/adviento/novena/${nd}`} className="press inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#111] bg-sun px-4 text-[15.5px] font-extrabold text-[#111] shadow-[3px_3px_0_#111]">{todayDone ? <><Icon name="check" size={18} />Rezado hoy · volver a leer</> : <><Icon name="pray" size={18} />Rezar el día {nd}</>}</Link>
          {pending > (todayDone ? 0 : 1) && <Link to="/adviento/novena" className="inline-flex min-h-12 items-center px-2 text-[14.5px] font-bold underline decoration-sun decoration-2 underline-offset-4">Te quedan días atrasados</Link>}
        </>}
      </div>
      {aviso && <p className="relative mt-3 text-[13.5px] text-[#dfe3ff]" role="status">Abre el archivo y pulsa «Añadir todo»: te avisará cada día a las 21:00. Puedes cambiar la hora en la novena.</p>}
    </div>
  </section>;
}

// ---------- Pantalla de la corona ----------
export function AdventScreen() {
  const s = adventSeason(), weeks = useLitWeeks(s), litNow = isLitNow(s, weeks), [pop, setPop] = useState<number | undefined>();
  useEffect(migrateLocalCandles, []);
  const done = useStore((st) => st.novena?.[String(new Date().getFullYear())]) ?? NONE;
  const christ = s?.mode === 'navidad';
  const current: Candle | null = s?.mode === 'adviento' ? CANDLES[s.week - 1] : null;
  const lit = s?.mode === 'adviento' ? s.week - 1 + (litNow ? 1 : 0) : s ? 4 : 0;
  const light = () => { if (!s || s.mode !== 'adviento') return; lightCandle(s); setPop(s.week - 1); };
  const info = current ?? (christ ? { ...CHRISTMAS_CANDLE, week: 0 } : null);
  return <Page title={christ ? 'Navidad' : 'Corona de Adviento'} back="/" subtitle={s ? (christ ? 'Del 25 de diciembre a la Epifanía' : `${s.week}.ª semana de Adviento`) : 'El Adviento empieza cuatro domingos antes de Navidad'}>
    <div className="grid place-items-center py-4"><Wreath lit={lit} christ={christ} size={300} glowing={pop} /></div>
    {info && <section className="mt-2">
      <p className="text-[13px] font-bold uppercase tracking-wide text-gold">{christ ? 'Vela de Cristo' : `Vela de la ${info.name.toLowerCase()}`}</p>
      <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{info.idea}</p>
      {current && !litNow && <Button className="mt-4 w-full !min-h-14 text-[17px]" onClick={light}><Icon name="flame" size={20} />Encender la vela de esta semana</Button>}
      <blockquote className="reading mt-5 rounded-2xl bg-surface p-5"><p className="text-[1.15rem] leading-relaxed">{info.text}</p><footer className="mt-2 text-[14px] font-semibold text-gold">{info.reference}</footer></blockquote>
      <Section title={christ ? 'Oración' : 'Oración al encender la vela'}>
        <p className="reading text-[1.1rem] leading-relaxed">{info.prayer}</p>
        <ListenButton className="mt-3" id={`adv.${s?.year}.${current?.week ?? 'nav'}`} title={christ ? 'Vela de Cristo' : `Vela de la ${info.name.toLowerCase()}`} text={`${info.reference}.\n${info.text}\n${info.prayer}`} />
      </Section>
    </section>}
    <NovenaCard className="mt-10" />
    {!s && <Notice>La corona se enciende el primer domingo de Adviento. Mientras tanto, puedes preparar la novena y las felicitaciones.</Notice>}

    <Section title="Las velas">
      <ol className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">{[...CANDLES.map((c, i) => ({ name: c.name, color: c.color === 'rosa' ? PINK : PURPLE, on: i < lit, label: `${i + 1}.ª semana` })), { name: 'Cristo', color: '#fff', on: christ, label: 'Navidad' }].map((c) =>
        <li key={c.name} className={`flex items-center gap-3 rounded-2xl border border-line p-3 ${c.on ? '' : 'opacity-60'}`}>
          <span className="h-9 w-3.5 shrink-0 rounded-[4px] border-2 border-[var(--edge)]" style={{ background: c.color }} aria-hidden="true" />
          <span><b className="block text-[15px] font-semibold">{c.name}</b><span className="text-[12.5px] text-muted">{c.label}{c.on ? ' · encendida' : ''}</span></span>
        </li>)}</ol>
      <p className="mt-3 text-[13px] text-muted">Tres velas son moradas, el color del Adviento; la tercera es rosa por el domingo «Gaudete», de la alegría. En Navidad se enciende la vela blanca de Cristo.</p>
    </Section>

    <Section title="Prepárate para la Navidad">
      <div className="grid gap-2.5 lg:grid-cols-2">
        <Link to="/adviento/novena" className="brut press flex items-center gap-3 rounded-2xl bg-tile-sol p-4">
          <Icon name="star" size={24} className="text-gold" /><span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold">Novena de Navidad</b><span className="text-[13px] text-muted">Del 16 al 24 de diciembre · {done.length} de 9 días</span></span><Icon name="chevron" size={16} />
        </Link>
        <Link to="/adviento/felicitar" className="brut press flex items-center gap-3 rounded-2xl bg-pop-soft p-4">
          <Icon name="send" size={24} className="text-gold" /><span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold">Felicita la Navidad</b><span className="text-[13px] text-muted">Una tarjeta con un versículo, para WhatsApp</span></span><Icon name="chevron" size={16} />
        </Link>
      </div>
    </Section>
  </Page>;
}

// ---------- Novena ----------
const NONE: number[] = [];
const year = () => String(new Date().getFullYear());
function downloadNovena(time: string) {
  const blob = new Blob([novenaIcs(+year(), time)], { type: 'text/calendar' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'novena-de-navidad.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const markDay = (n: number, on: boolean) => {
  if (on) logActivity({ kind: 'prayer', ref: `novena-${year()}-${n}`, label: `Novena de Navidad, día ${n}` });
  const all = { ...(getState().novena ?? {}) }, y = year(), set = new Set(all[y] ?? []);
  if (on) set.add(n); else set.delete(n);
  all[y] = [...set].sort((a, b) => a - b); setState({ novena: all });
};

export function NovenaScreen() {
  const done = new Set(useStore((st) => st.novena?.[year()]) ?? NONE), nd = novenaDay(), [time, setTime] = useState('21:00'), [added, setAdded] = useState(false);
  const addToCalendar = () => { downloadNovena(time); setAdded(true); };
  return <Page title="Novena de Navidad" back="/adviento" subtitle="Nueve días para preparar el corazón, del 16 al 24 de diciembre">
    <div className="flex items-center gap-1.5" aria-label={`${done.size} de 9 días rezados`}>{NOVENA.map((d) => <span key={d.day} className={`h-2.5 flex-1 rounded-full ${done.has(d.day) ? 'bg-pop' : 'bg-surface'}`} />)}</div>
    <p className="mt-2 text-[14px] text-muted">{done.size === 9 ? '¡Has rezado la novena completa!' : `${done.size} de 9 días rezados.`}</p>
    <ol className="list mt-5">{NOVENA.map((d) => <li key={d.day}><Link to={`/adviento/novena/${d.day}`} className={`hoverable flex items-center gap-3 px-4 py-3.5 ${nd === d.day ? 'bg-tile-sol' : ''}`}>
      <span className={`grid size-9 shrink-0 place-items-center rounded-full border-2 border-[var(--edge)] text-[14px] font-bold ${done.has(d.day) ? 'bg-pop text-pop-ink' : 'bg-paper'}`}>{done.has(d.day) ? <Icon name="check" size={16} /> : d.day}</span>
      <span className="min-w-0 flex-1"><b className="block text-[15.5px] font-semibold">{d.title}</b><span className="text-[13px] text-muted">{+d.date.slice(3)} de diciembre{nd === d.day ? ' · hoy' : ''} · {d.reference}</span></span>
      <Icon name="chevron" size={16} className="text-muted/70" />
    </Link></li>)}</ol>
    <Section title="Que no se te pase">
      <p className="text-[15px] text-ink-2">Añade los nueve días a tu calendario y te avisará cada día a la hora que elijas.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <label className="flex items-center gap-2 text-[15px]">Hora <input type="time" value={time} onChange={(e) => setTime(e.target.value || '21:00')} className="min-h-11 rounded-xl border border-line bg-paper px-3 text-[16px]" /></label>
        <Button onClick={addToCalendar}><Icon name="bell" size={18} />Añadir al calendario</Button>
      </div>
      {added && <div className="mt-3"><Notice><b>Ábrelo y pulsa «Añadir todo».</b> Tendrás un aviso cada día del 16 al 24 de diciembre.</Notice></div>}
    </Section>
    <p className="mt-10 text-[12.5px] leading-relaxed text-muted">Lecturas: Biblia de Torres Amat. Antífonas «Oh» de las vísperas del 17 al 23 de diciembre, traducidas del latín. Oraciones y reflexiones escritas para Zarzu.</p>
  </Page>;
}

export function NovenaDayScreen({ n }: { n: number }) {
  const d = NOVENA[n - 1], done = useStore((st) => (st.novena?.[year()] ?? []).includes(n));
  if (!d) return <Page title="Novena de Navidad" back="/adviento/novena"><Notice>Ese día no existe.</Notice></Page>;
  const spoken = `Día ${d.day}. ${d.title}.\nLectura. ${d.reference}.\n${d.text}\n${d.antiphon ? `Antífona. ${d.antiphon.text}\n` : ''}${d.reflection}\nOración. ${NOVENA_PRAYER}`;
  return <Page title={d.title} back="/adviento/novena" subtitle={`Novena de Navidad · día ${d.day} de 9 · ${+d.date.slice(3)} de diciembre`}>
    <ListenButton id={`novena.${d.day}`} title={`Novena · día ${d.day}`} text={spoken} />
    <Section title="Lectura"><p className="text-[13px] font-semibold text-gold">{d.reference}</p><p className="reading mt-1 text-[1.15rem] leading-relaxed">{d.text}</p></Section>
    {d.antiphon && <Section title={`Antífona «${d.antiphon.title}»`}><p className="reading rounded-2xl bg-surface p-4 text-[1.1rem] italic leading-relaxed">{d.antiphon.text}</p><p className="mt-2 text-[13px] text-muted">Del 17 al 23 de diciembre, la Iglesia canta cada tarde una de estas antífonas, que llaman a Jesús con un nombre distinto.</p></Section>}
    <Section title="Para hoy"><p className="text-[16px] leading-relaxed text-ink-2">{d.reflection}</p><p className="mt-3 rounded-2xl bg-tile-sol p-4 text-[15px]"><b className="font-semibold">Propósito: </b>{d.purpose}</p></Section>
    <Section title="Oración"><p className="reading text-[1.1rem] leading-relaxed">{NOVENA_PRAYER}</p>
      <p className="mt-3 text-[14.5px] text-ink-2">Termina rezando un <Link to="/oracion/padre-nuestro" className="font-semibold text-gold underline">Padre nuestro</Link>, un <Link to="/oracion/ave-maria" className="font-semibold text-gold underline">Ave María</Link> y un <Link to="/oracion/gloria" className="font-semibold text-gold underline">Gloria</Link>.</p></Section>
    <Button kind={done ? 'ghost' : 'primary'} className="mt-8 w-full !min-h-14 text-[17px]" onClick={() => markDay(n, !done)}>{done ? <><Icon name="check" size={20} />Rezado · tocar para desmarcar</> : 'Lo he rezado'}</Button>
    <div className="mt-4 flex justify-between text-[15px] font-medium">{n > 1 ? <Link to={`/adviento/novena/${n - 1}`} className="text-gold">← Día {n - 1}</Link> : <span />}{n < 9 && <Link to={`/adviento/novena/${n + 1}`} className="text-gold">Día {n + 1} →</Link>}</div>
  </Page>;
}

// ---------- Felicitaciones ----------
export function GreetingScreen() {
  const [verse, setVerse] = useState(CARD_VERSES[0].id), [design, setDesign] = useState<CardDesign>('noche');
  const [to, setTo] = useState(''), [from, setFrom] = useState(() => getState().name || ''), [msg, setMsg] = useState('¡Feliz Navidad!'), [state, setStateMsg] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const v = CARD_VERSES.find((x) => x.id === verse)!;
  const opts = { design, title: msg.trim() || '¡Feliz Navidad!', verse: v.text, reference: v.reference, to: to.trim(), from: from.trim() };
  useEffect(() => { if (canvas.current) void drawCard(canvas.current, opts); }, [verse, design, to, from, msg]); // eslint-disable-line
  const share = async () => { setStateMsg(''); const r = await shareCard(opts).catch(() => null); setStateMsg(r === 'downloaded' ? 'Imagen guardada en descargas.' : r === null ? 'No se ha podido crear la imagen.' : ''); };
  return <Page wide title="Felicita la Navidad" back="/adviento" subtitle="Crea una tarjeta con un versículo y mándala por WhatsApp">
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start lg:gap-10">
      <div className="mx-auto w-full max-w-sm lg:order-2 lg:sticky lg:top-6">
        <canvas ref={canvas} width={1080} height={1350} className="block aspect-[4/5] w-full rounded-2xl border-2 border-[var(--edge)] shadow-[var(--shadow-float)]" aria-label="Vista previa de la felicitación" role="img" />
      </div>
      <div className="lg:order-1">
        <Section title="Diseño"><div className="flex flex-wrap gap-2">{CARD_DESIGNS.map((d) => <Chip key={d.id} active={design === d.id} onClick={() => setDesign(d.id)}>{d.label}</Chip>)}</div></Section>
        <Section title="Versículo"><ul className="space-y-2">{CARD_VERSES.map((x) => <li key={x.id}><button onClick={() => setVerse(x.id)} aria-pressed={verse === x.id} className={`press w-full rounded-2xl border-2 p-3.5 text-left ${verse === x.id ? 'border-[var(--edge)] bg-pop-soft' : 'border-line hover:bg-surface'}`}>
          <span className="reading block text-[15.5px] leading-snug">{x.text}</span><span className="mt-1 block text-[13px] font-semibold text-gold">{x.reference}</span></button></li>)}</ul></Section>
        <Section title="Texto">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="text-[13px] font-medium text-muted">Mensaje</span><Input value={msg} maxLength={28} onChange={(e) => setMsg(e.target.value)} /></label>
            <label className="block"><span className="text-[13px] font-medium text-muted">Para (opcional)</span><Input value={to} maxLength={30} onChange={(e) => setTo(e.target.value)} placeholder="Mamá, abuela, la familia…" /></label>
            <label className="block sm:col-span-2"><span className="text-[13px] font-medium text-muted">De (opcional)</span><Input value={from} maxLength={30} onChange={(e) => setFrom(e.target.value)} /></label>
          </div>
        </Section>
        <Button className="mt-8 w-full !min-h-14 text-[17px]" onClick={share}><Icon name="share" size={20} />Compartir la felicitación</Button>
        {state && <p className="mt-2 text-[14px] text-muted" role="status">{state}</p>}
        <p className="mt-6 text-[12.5px] text-muted">Versículos de la Biblia de Torres Amat. La imagen se crea en tu móvil: no se envía a ningún servidor.</p>
      </div>
    </div>
  </Page>;
}
