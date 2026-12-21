// Adviento y Navidad: corona de Adviento, novena de Navidad y felicitaciones.
import { useEffect, useRef, useState } from 'react';
import { Button, Chip, Icon, Input, Link, Notice, Page, Section } from '../components/ui.tsx';
import { ListenButton } from '../components/Narrator.tsx';
import { CANDLES, CARD_VERSES, CHRISTMAS_CANDLE, NOVENA, NOVENA_PRAYER, type Candle } from '../data/navidad.ts';
import { adventSeason, novenaDay } from '../lib/advent.ts';
import { downloadNovena, isLitNow, lightCandle, migrateLocalCandles, NONE, NovenaCard, PINK, PURPLE, useLitWeeks, Wreath, year } from '../components/AdventCards.tsx';
import { getState, logActivity, setState, useStore } from '../lib/store.ts';
import { CARD_DESIGNS, drawCard, shareCard, type CardDesign } from '../lib/christmasCard.ts';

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
    <div className="flex items-center gap-1.5" role="img" aria-label={`${done.size} de 9 días rezados`}>{NOVENA.map((d) => <span key={d.day} className={`h-2.5 flex-1 rounded-full ${done.has(d.day) ? 'bg-pop' : 'bg-surface'}`} />)}</div>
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
    <p className="mt-10 text-[12.5px] leading-relaxed text-muted">Lecturas: Biblia de Straubinger. Antífonas «Oh» de las vísperas del 17 al 23 de diciembre, traducidas del latín. Oraciones y reflexiones escritas para Zarzu.</p>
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
        <p className="mt-6 text-[12.5px] text-muted">Versículos de la Biblia de Straubinger. La imagen se crea en tu móvil: no se envía a ningún servidor.</p>
      </div>
    </div>
  </Page>;
}
