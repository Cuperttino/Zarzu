// Plan para leer la Biblia entera: con la Biblia de Zarzu (se marca sola al leer) o con tu Biblia de papel (la marcas tú).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Chip, Icon, Link, Notice, Page, Section, Spinner } from '../components/ui.tsx';
import { loadIndex } from '../lib/bible.ts';
import { usePromise } from '../lib/app.ts';
import { chapters, DURATIONS, endFor, inOrder, minutes, minutesPerDay, progress, ranges, readingFor, type Ch } from '../lib/readingPlan.ts';
import { getState, setState, useStore, type ReadingPlan } from '../lib/store.ts';
import { longDate, today } from '../lib/dates.ts';
const withYear = (d: string) => `${longDate(d)} de ${d.slice(0, 4)}`;

const useChapters = () => { const idx = usePromise(loadIndex, []); return useMemo(() => (idx.data ? chapters(idx.data.books) : null), [idx.data]); };

export function markRead(keys: string[], on = true) {
  const p = getState().plan; if (!p) return;
  const read = { ...p.read };
  for (const k of keys) { if (on) read[k] ??= today(); else delete read[k]; }
  setState({ plan: { ...p, read } });
}

function Setup({ all }: { all: Ch[] }) {
  const [months, setMonths] = useState(12), [mode, setMode] = useState<ReadingPlan['mode']>('app'), [order, setOrder] = useState<ReadingPlan['order']>('empezar');
  const end = endFor(today(), months);
  const card = (k: ReadingPlan['mode'], icon: string, title: string, text: string) => <button onClick={() => setMode(k)} aria-pressed={mode === k}
    className={`press flex w-full items-start gap-3 rounded-2xl border-2 p-4 text-left ${mode === k ? 'border-[var(--edge)] bg-pop-soft shadow-[3px_3px_0_var(--edge)]' : 'border-line'}`}>
    <Icon name={icon} size={26} className="mt-0.5 text-gold" /><span><b className="block text-[16.5px] font-bold">{title}</b><span className="mt-0.5 block text-[14px] leading-snug text-muted">{text}</span></span>
  </button>;
  return <>
    <p className="text-[16px] leading-relaxed text-ink-2">Lee toda la Biblia, sus 73 libros, poco a poco. Tú eliges el tiempo y Zarzu te dice qué leer cada día.</p>
    <Section title="¿En cuánto tiempo?"><div className="flex flex-wrap gap-2">{DURATIONS.map((d) => <Chip key={d.months} active={months === d.months} onClick={() => setMonths(d.months)}>{d.label}</Chip>)}</div>
      <p className="mt-3 text-[14.5px] text-ink-2">Unos <b className="font-semibold">{minutesPerDay(all, months)} minutos al día</b>. Terminarías el {withYear(end)}.</p></Section>
    <Section title="¿Con qué Biblia?"><div className="grid gap-2.5 sm:grid-cols-2">
      {card('app', 'book', 'La Biblia de Zarzu', 'Lees en la app. Cada capítulo se marca solo cuando llegas al final.')}
      {card('papel', 'text', 'Mi Biblia de papel', 'Te decimos qué leer cada día (por ejemplo, «Marcos 1–3») y lo marcas tú al terminar.')}
    </div></Section>
    <Section title="¿En qué orden?"><div className="flex flex-wrap gap-2">
      <Chip active={order === 'empezar'} onClick={() => setOrder('empezar')}>Para empezar (recomendado)</Chip>
      <Chip active={order === 'mixto'} onClick={() => setOrder('mixto')}>Antiguo y Nuevo Testamento a la vez</Chip>
      <Chip active={order === 'biblia'} onClick={() => setOrder('biblia')}>De principio a fin</Chip>
    </div><p className="mt-2 text-[13px] leading-relaxed text-muted">{order === 'empezar' ? 'Como se suele aconsejar a quien empieza: primero el Evangelio de Marcos, el de Lucas y los Hechos de los Apóstoles; luego Juan y Mateo, la historia del pueblo de Dios, las cartas, los Salmos y los libros sapienciales, los profetas y, al final, el resto y el Apocalipsis.' : order === 'mixto' ? 'Cada día, un trozo del Antiguo y otro del Nuevo Testamento: así no pasas meses sin leer el Evangelio.' : 'En el orden de la Biblia: de Génesis al Apocalipsis.'}</p></Section>
    <Button className="mt-8 w-full !min-h-14 text-[17px]" onClick={() => setState({ plan: { start: today(), end, order, mode, read: {} } })}><Icon name="play" size={20} />Empezar el plan</Button>
  </>;
}

function Today({ plan, all }: { plan: ReadingPlan; all: Ch[] }) {
  const list = readingFor(plan, all), done = list.filter((c) => plan.read[c.key]).length, all_done = list.length > 0 && done === list.length;
  return <div className="brut rounded-2xl bg-paper p-5">
    <p className="text-[13px] font-bold uppercase tracking-wide text-gold">Hoy · {longDate(today())}</p>
    <h2 className="display mt-1 text-[2rem] leading-none">{all_done ? '¡Hecho por hoy!' : ranges(list).join(' · ') || 'Nada pendiente'}</h2>
    <p className="mt-2 text-[14px] text-muted">{list.length} {list.length === 1 ? 'capítulo' : 'capítulos'} · unos {minutes(list)} minutos</p>
    <ul className="mt-4 divide-y divide-line border-y border-line">{list.map((c) => {
      const read = !!plan.read[c.key];
      return <li key={c.key} className="flex items-center gap-3 py-2.5">
        <button onClick={() => markRead([c.key], !read)} aria-pressed={read} aria-label={`${c.name} ${c.c}: ${read ? 'leído' : 'sin leer'}`}
          className={`press grid size-8 shrink-0 place-items-center rounded-full border-2 ${read ? 'border-[var(--edge)] bg-pop text-[#111]' : 'border-line'}`}>{read && <Icon name="check" size={16} />}</button>
        {plan.mode === 'app'
          ? <Link to={`/biblia/${c.book}/${c.c}`} className={`flex min-h-10 flex-1 items-center justify-between text-[16px] font-semibold ${read ? 'text-muted line-through' : ''}`}>{c.name} {c.c}<Icon name="chevron" size={16} className="text-muted/70" /></Link>
          : <span className={`flex-1 text-[16px] font-semibold ${read ? 'text-muted line-through' : ''}`}>{c.name} {c.c}</span>}
      </li>;
    })}</ul>
    {plan.mode === 'app' && !all_done && list[0] && <Link to={`/biblia/${(list.find((c) => !plan.read[c.key]) ?? list[0]).book}/${(list.find((c) => !plan.read[c.key]) ?? list[0]).c}`} className="brut press mt-4 flex min-h-13 items-center justify-center gap-2 rounded-xl bg-pop py-3 text-[16.5px] font-extrabold text-[#111]"><Icon name="book" size={19} />Leer ahora</Link>}
    {plan.mode === 'papel' && !all_done && <button onClick={() => markRead(list.map((c) => c.key))} className="brut press mt-4 flex w-full min-h-13 items-center justify-center gap-2 rounded-xl bg-pop py-3 text-[16.5px] font-extrabold text-[#111]"><Icon name="check" size={19} />Lo he leído todo</button>}
    {plan.mode === 'papel' && <p className="mt-3 text-[12.5px] text-muted">Algunas Biblias numeran los salmos de otra forma: si no te cuadra, puede variar en uno.</p>}
  </div>;
}

function Books({ plan, all }: { plan: ReadingPlan; all: Ch[] }) {
  const books = useMemo(() => { const m = new Map<string, { name: string; n: number; r: number }>(); for (const c of inOrder(all, plan.order)) { const b = m.get(c.book) ?? { name: c.name, n: 0, r: 0 }; b.n++; if (plan.read[c.key]) b.r++; m.set(c.book, b); } return [...m.entries()]; }, [all, plan.read, plan.order]);
  const [open, setOpen] = useState(false);
  const shown = open ? books : books.filter(([, b]) => b.r > 0 && b.r < b.n).concat(books.filter(([, b]) => b.r === 0).slice(0, 2));
  return <Section title="Por libros" action={<button onClick={() => setOpen(!open)} className="text-[14px] font-semibold text-gold">{open ? 'Ver menos' : 'Ver los 73'}</button>}>
    <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">{shown.map(([code, b]) => <li key={code}>
      <div className="flex items-baseline justify-between text-[14.5px]"><span className="font-medium">{b.name}</span><span className="tabular text-[12.5px] text-muted">{b.r}/{b.n}</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-pop" style={{ width: `${(b.r / b.n) * 100}%` }} /></div>
    </li>)}</ul>
  </Section>;
}

export function PlanScreen() {
  const plan = useStore((s) => s.plan), all = useChapters(), [quit, setQuit] = useState(false);
  if (!all) return <Page title="Leer la Biblia entera" back="/biblia"><Spinner /></Page>;
  if (!plan) return <Page title="Leer la Biblia entera" back="/biblia"><Setup all={all} /></Page>;
  const p = progress(plan, all);
  return <Page wide title="Leer la Biblia entera" back="/biblia" subtitle={`${plan.mode === 'app' ? 'Con la Biblia de Zarzu' : 'Con tu Biblia de papel'} · termina el ${withYear(plan.end)}`}>
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start lg:gap-10">
      <div>{p.finished ? <Notice><b>¡Has leído la Biblia entera!</b> Que la Palabra siga dando fruto en ti.</Notice> : <Today plan={plan} all={all} />}</div>
      <div className="mt-6 lg:mt-0">
        <div className="rounded-2xl bg-surface p-5">
          <p className="display text-[3rem] leading-none">{Math.floor(p.pct * 1000) / 10}%</p>
          <p className="mt-1 text-[14px] text-muted">{p.chaptersRead} de {p.total} capítulos</p>
          <div className="relative mt-3 h-3 overflow-hidden rounded-full bg-paper">
            <div className="h-full rounded-full bg-pop" style={{ width: `${p.pct * 100}%` }} />
            <span className="absolute top-0 h-full w-0.5 bg-ink/60" style={{ left: `${p.expectedPct * 100}%` }} title="Donde deberías ir hoy" />
          </div>
          <p className="mt-3 text-[14.5px]">{p.ahead > 0 ? <>Vas <b className="font-semibold">{p.ahead} {p.ahead === 1 ? 'día' : 'días'} por delante</b>. ¡Muy bien!</> : p.ahead < 0 ? <>Vas <b className="font-semibold">{-p.ahead} {p.ahead === -1 ? 'día' : 'días'} por detrás</b>. No pasa nada: lo que falta se reparte entre los días que quedan.</> : 'Vas al día.'}</p>
        </div>
      </div>
    </div>
    <Books plan={plan} all={all} />
    <Section title="Ajustes del plan">
      <div className="flex flex-wrap gap-2">
        <Chip active={plan.mode === 'app'} onClick={() => setState({ plan: { ...plan, mode: 'app' } })}>Biblia de Zarzu</Chip>
        <Chip active={plan.mode === 'papel'} onClick={() => setState({ plan: { ...plan, mode: 'papel' } })}>Biblia de papel</Chip>
      </div>
      <p className="mt-4 text-[13px] font-medium text-muted">Cambiar el plazo (cuenta desde que empezaste, el {longDate(plan.start)})</p>
      <div className="mt-2 flex flex-wrap gap-2">{DURATIONS.map((d) => { const e = endFor(plan.start, d.months); return <Chip key={d.months} active={plan.end === e} disabled={e < today()} onClick={() => setState({ plan: { ...plan, end: e } })}>{d.label}</Chip>; })}</div>
      <div className="mt-6">{!quit ? <Button kind="ghost" onClick={() => setQuit(true)}><Icon name="trash" size={18} />Dejar el plan</Button>
        : <div className="flex flex-wrap items-center gap-2"><span className="text-[14.5px]">Se borrará tu avance del plan.</span><Button onClick={() => setState({ plan: null })}>Sí, dejarlo</Button><Button kind="ghost" onClick={() => setQuit(false)}>Cancelar</Button></div>}</div>
    </Section>
  </Page>;
}

/** Al final de cada capítulo (modo Biblia de Zarzu): se marca como leído al llegar al final y propone el siguiente del día. */
export function PlanChapterEnd({ code, chapter }: { code: string; chapter: number }) {
  const plan = useStore((s) => s.plan), all = useChapters(), end = useRef<HTMLDivElement>(null);
  const key = `${code}.${chapter}`, inPlan = !!plan && plan.mode === 'app';
  useEffect(() => {
    if (!inPlan || plan?.read[key] || !end.current) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(([e]) => { clearTimeout(t); if (e.isIntersecting) t = setTimeout(() => markRead([key]), 1200); }, { threshold: 1 });
    io.observe(end.current); return () => { io.disconnect(); clearTimeout(t); };
  }, [inPlan, key, plan?.read[key]]); // eslint-disable-line
  if (!inPlan || !all || !plan) return null;
  const list = readingFor(plan, all), next = list.find((c) => !plan.read[c.key] && c.key !== key), read = !!plan.read[key];
  return <div ref={end} className="mt-8 rounded-2xl bg-surface p-4 text-[14.5px]">
    <p className="flex items-center gap-2 font-semibold">{read ? <><Icon name="check" size={18} className="text-gold" />Capítulo leído · plan de lectura</> : <><Icon name="calendar" size={18} className="text-gold" />Plan de lectura</>}</p>
    {next ? <Link to={`/biblia/${next.book}/${next.c}`} className="mt-2 inline-flex min-h-10 items-center gap-1 font-semibold text-gold">Siguiente de hoy: {next.name} {next.c}<Icon name="chevron" size={16} /></Link>
      : <Link to="/biblia/plan" className="mt-2 inline-flex min-h-10 items-center gap-1 font-semibold text-gold">{list.every((c) => plan.read[c.key] || c.key === key) ? 'Lectura de hoy terminada · ver el plan' : 'Ver el plan'}<Icon name="chevron" size={16} /></Link>}
  </div>;
}
