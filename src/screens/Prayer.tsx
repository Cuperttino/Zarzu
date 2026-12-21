import { useEffect, useMemo, useState } from 'react';
import { NovenaCard } from '../components/AdventCards.tsx';
import { Button, Chip, FavoriteButton, Icon, Link, Notice, Page, Paragraphs, Row, Section, ShareButton, Tile } from '../components/ui.tsx';
import { CATEGORIES, MYSTERIES, PRAYERS, chapletSteps, mysteriesOfDay, rosarySteps, type Step } from '../data/prayers.ts';
import { logActivity, setState, useStore, getState } from '../lib/store.ts';
import { CONFESSION_STEPS, EXAMEN, EXAMEN_INTRO, EXAMEN_PRAYER } from '../data/examen.ts';
import { fullDate, today } from '../lib/dates.ts';
import { useCloud } from '../lib/puter.ts';
import type { Examen } from '../lib/store.ts';

export function PrayerHome() {
  const key = mysteriesOfDay(new Date().getDay()), m = MYSTERIES[key], going = useStore((s) => ((s.rosary?.[`rosario-${key}`] as number | undefined) ?? 0) > 0);
  const [cat, setCat] = useState<string>(CATEGORIES[0]);
  return <Page wide title="Rezar">
    <div className="lg:grid lg:grid-cols-2 lg:gap-x-10"><div>
      <Link to="/oracion/rosario" className="press feature relative block overflow-hidden rounded-3xl p-6">
        <svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-12 -top-12 size-60" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2 - .4; return <circle key={i} cx={100 + 78 * Math.cos(a)} cy={100 + 78 * Math.sin(a)} r={i % 6 === 0 ? 9.5 : 6.5} fill={i % 6 === 0 ? 'var(--sol)' : 'var(--lila)'} fillOpacity={i % 6 === 0 ? 1 : .85} />; })}</svg>
        <span className="display relative block max-w-[8ch] pt-24 text-[1.9rem]">{going ? 'Sigue tu rosario' : 'Rezar el rosario'}</span>
        <span className="relative mt-4 flex items-center justify-between gap-3"><span className="text-[15px] font-medium text-on-deep-2">Hoy, {m.name.toLowerCase()}</span><span className="feature-btn grid size-14 shrink-0 place-items-center rounded-full"><Icon name="play" size={22} /></span></span>
      </Link>
      <NovenaCard className="mt-3" />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Tile to="/oracion/dios-te-habla" area="yo" icon="chat" title="Dios te habla" sub="Saca tu tarjeta de hoy" />
        <Tile to="/oracion/coronilla" area="hoy" icon="sacred" title="Coronilla de la Misericordia" />
        <Tile to="/oracion/examen" area="rezar" icon="candle" title="Examen de conciencia" sub="Para prepararte a la confesión" />
        <Tile to="/grupos" area="biblia" icon="users" title="Grupos de oración" sub="Reza con tus amigos y animaos" />
        <Tile to="/oracion/rezo-por-ti" area="iglesia" icon="hand" title="Rezo por ti" sub="Díselo a alguien por WhatsApp" />
        <Tile to="/descubrir/musica" area="yo" icon="music" title="Música católica" sub="Para escuchar y rezar cantando" />
      </div>
    </div>
    <section className="mt-11 lg:mt-0" aria-label="Oraciones">
      <h2 className="text-[1.15rem]">Oraciones</h2>
      <div role="tablist" aria-label="Tipos de oración" className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 md:-mx-8 md:px-8 lg:mx-0 lg:flex-wrap lg:px-0">{CATEGORIES.map((c) => <Chip key={c} role="tab" aria-selected={c === cat} active={c === cat} onClick={() => setCat(c)}>{c}</Chip>)}</div>
      <div className="list mt-3">{PRAYERS.filter((p) => p.category === cat).map((p) => <Row key={p.id} to={`/oracion/${p.id}`} title={p.title} />)}</div>
    </section></div>
  </Page>;
}

export function PrayerDetail({ id }: { id: string }) {
  const p = PRAYERS.find((x) => x.id === id);
  useEffect(() => { if (p) logActivity({ kind: 'prayer', ref: p.id, label: p.title }); }, [p]);
  if (!p) return <Page title="Oración" back="/oracion"><Notice>Esa oración no existe.</Notice></Page>;
  return <Page title={p.title} back="/oracion" right={<span className="flex"><FavoriteButton fav={{ kind: 'prayer', id: p.id, title: p.title, link: `/oracion/${p.id}` }} /><ShareButton text={p.text.replace(/\n+/g, ' ').slice(0, 420)} reference={p.title} /></span>}>
    <div className="reading max-w-[34em] text-[calc(1.5rem*var(--reading-scale))] leading-[1.42]"><Paragraphs text={p.text} /></div>
    {p.note && <p className="mt-8 border-t border-line pt-4 text-[14px] text-muted">{p.note}</p>}
  </Page>;
}

/** Aro de cuentas: un toque avanza y el número dice por dónde vas. */
function BeadRing({ beads, index, label, onPick }: { beads: Step[]; index: number; label: string; onPick: (i: number) => void }) {
  const R = 124, C = 150, n = beads.length, m = label.match(/(\d+) de (\d+)/);
  return <div className="relative mx-auto aspect-square w-full max-w-[19rem]">
    <svg viewBox="0 0 300 300" className="absolute inset-0 size-full" aria-hidden="true">
      {beads.map((b, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, x = C + R * Math.cos(a), y = C + R * Math.sin(a), big = b.bead === 'large', past = i < index, cur = i === index;
        return <circle key={b.id} cx={x} cy={y} r={big ? 12 : 9} className="bead" style={{ transform: cur ? 'scale(1.45)' : undefined, fill: cur ? 'var(--pop)' : past ? (big ? 'var(--gold)' : 'var(--lila)') : 'var(--sand)' }} />; })}
    </svg>
    {beads.map((b, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return <button key={b.id} aria-label={b.label} onClick={(e) => { e.stopPropagation(); onPick(i); }} className="absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${((C + R * Math.cos(a)) / 300) * 100}%`, top: `${((C + R * Math.sin(a)) / 300) * 100}%` }} />; })}
    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center" aria-live="polite">
      <div key={label} className="pop px-14">{m ? <><p className="display tabular text-[5.2rem]">{m[1]}</p><p className="mt-1 text-[14px] text-muted">de {m[2]}</p></> : <p className="display text-[1.5rem]">{label}</p>}</div>
    </div>
  </div>;
}

function BeadPrayer({ title, steps, storageKey, activity, subtitle, footer }: { title: string; steps: Step[]; storageKey: string; activity: { kind: 'rosary' | 'prayer'; ref: string; label: string }; subtitle?: string; footer?: React.ReactNode }) {
  const saved = useStore((s) => s.rosary?.[storageKey] as number | undefined);
  const [i, setI] = useState(() => Math.min(saved ?? 0, steps.length - 1));
  const [finished, setFinished] = useState(false);
  const step = steps[i];
  const persist = (n: number) => setState({ rosary: { ...(getState().rosary ?? {}), [storageKey]: n } });
  const go = (n: number) => {
    if (n >= steps.length) { setFinished(true); persist(0); logActivity(activity); navigator.vibrate?.([20, 60, 20]); return; }
    const c = Math.max(0, n); setI(c); persist(c); navigator.vibrate?.(steps[c].bead === 'large' ? 25 : 10);
  };
  const beads = useMemo(() => steps.filter((s) => s.group === step.group && s.bead !== 'none'), [steps, step.group]);
  const beadIndex = beads.findIndex((b) => steps.indexOf(b) >= i);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(i + 1); } if (e.key === 'ArrowLeft') go(i - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  if (finished) return <Page title="Oración terminada" back="/oracion"><div className="rise mb-6 grid size-16 place-items-center rounded-full bg-pop-soft text-gold"><Icon name="check" size={30} /></div><p className="reading">Queda en tu historial de hoy. Que la paz te acompañe.</p><div className="mt-6 flex flex-wrap gap-2.5"><Button kind="ghost" onClick={() => { setFinished(false); setI(0); }}>Rezar de nuevo</Button><Link to="/oracion"><Button>Volver a Oración</Button></Link></div></Page>;
  return <Page title={title} back="/oracion" subtitle={subtitle}>
    <div role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={i + 1} aria-label="Avance de la oración" className="h-2 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-pop transition-[width] duration-500 ease-out" style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
    <div onClick={() => go(i + 1)} className="mt-4 cursor-pointer select-none">
      <p className="text-center text-[13px] font-medium text-muted">{step.group}</p>
      {beads.length > 1 ? <BeadRing beads={beads} index={Math.max(0, beadIndex)} label={step.label} onPick={(n) => go(steps.indexOf(beads[n]))} /> : <p key={step.id} className="display rise py-12 text-center text-[2.1rem]">{step.label}</p>}
    </div>
    {step.mystery && <div className="mt-3 flex items-center gap-3">
      <div className="min-w-0 pl-0"><h2 className="text-[1.2rem] font-semibold leading-tight">{step.mystery.title}</h2><p className="mt-0.5 text-[13.5px] text-muted">Fruto: {step.mystery.fruit.toLowerCase()}. {step.mystery.ref}</p></div>
    </div>}
    <div className="mt-4">
      <p className="text-[13px] font-medium text-muted">{step.label}</p>
      <div className="reading mt-1"><Paragraphs text={step.id.startsWith('mi-') ? 'Contempla este misterio un momento, en silencio.' : step.text} /></div>
    </div>
    <div className="bottom-fade sticky bottom-[var(--dock)] z-10 -mx-5 mt-5 flex gap-2 px-5 pb-2 pt-6 md:bottom-0 md:pb-4">
      <Button kind="ghost" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Anterior"><Icon name="back" size={18} /></Button>
      <Button className="flex-1 !min-h-14 text-[17px]" onClick={() => go(i + 1)}>{i === steps.length - 1 ? 'Terminar' : 'Siguiente'}</Button>
    </div>
    {footer}
  </Page>;
}

export function RosaryScreen() {
  const auto = mysteriesOfDay(new Date().getDay());
  const [key, setKey] = useState<string>(auto);
  return <div key={key}><BeadPrayer title="Santo Rosario" subtitle={MYSTERIES[key].days} storageKey={`rosario-${key}`} steps={rosarySteps(key)} activity={{ kind: 'rosary', ref: `rosario-${key}`, label: `Rosario: ${MYSTERIES[key].name.toLowerCase()}` }}
    footer={<Section title="Cambiar de misterios"><div className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5">{Object.entries(MYSTERIES).map(([k, m]) => <Chip key={k} active={k === key} onClick={() => setKey(k)}>{m.name.replace('Misterios ', '').replace(/^./, (c) => c.toUpperCase())}{k === auto ? ' (hoy)' : ''}</Chip>)}</div></Section>} /></div>;
}
export const ChapletScreen = () => <BeadPrayer title="Coronilla de la Divina Misericordia" subtitle="Santa Faustina Kowalska" storageKey="coronilla" steps={chapletSteps()} activity={{ kind: 'prayer', ref: 'coronilla', label: 'Coronilla de la Divina Misericordia' }} />;

const savedExamenes = (x: Record<string, Examen>) => Object.entries(x).filter(([, e]) => !e.deleted).sort((a, b) => b[1].updated.localeCompare(a[1].updated));
const putExamen = (id: string, e: Examen) => setState({ examenes: { ...getState().examenes, [id]: e } });

/** Examen de conciencia guiado. Lo que marcas solo se guarda si, al terminar, decides guardarlo. */
export function ExamenScreen() {
  const [i, setI] = useState(0), [marked, setMarked] = useState<Set<string>>(() => new Set()), [note, setNote] = useState(''), [savedId, setSavedId] = useState<string | null>(null);
  const count = savedExamenes(useStore((s) => s.examenes ?? {})).length;
  const save = () => { const id = savedId ?? crypto.randomUUID(); putExamen(id, { day: today(), items: [...marked], note: note.trim().slice(0, 4000), confessed: false, updated: new Date().toISOString() }); setSavedId(id); };
  const total = EXAMEN.length + 1, section = EXAMEN[i - 1];
  const toggle = (q: string) => setMarked((s) => { const n = new Set(s); if (n.has(q)) n.delete(q); else n.add(q); return n; });
  const go = (n: number) => { setI(n); scrollTo({ top: 0, behavior: 'smooth' }); };
  const contrition = PRAYERS.find((p) => p.id === 'senor-mio');
  return <Page title="Examen de conciencia" back="/oracion" subtitle="Para prepararte a la confesión">
    <div className="mb-6 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i} aria-label="Progreso del examen"><div className="h-full rounded-full bg-pop transition-[width] duration-500" style={{ width: `${(i / total) * 100}%` }} /></div>
    {i === 0 && <div key="intro" className="slide">
      {EXAMEN_INTRO.map((p) => <p key={p} className="mt-3 text-[17px] leading-relaxed">{p}</p>)}
      <blockquote className="scripture my-6 rounded-2xl bg-surface p-5 text-[1.25rem] leading-snug">{EXAMEN_PRAYER}</blockquote>
      <Notice><b>Solo se guarda si tú quieres.</b> Al terminar podrás guardarlo para verlo más tarde; si no, se borra al salir de esta pantalla.</Notice>
      <Button className="mt-5 w-full !min-h-14 text-[17px]" onClick={() => go(1)}>Empezar</Button>
      {count > 0 && <Link to="/oracion/examen/anteriores" className="mt-2 block"><Button kind="ghost" className="w-full"><Icon name="book" size={18} />Exámenes anteriores ({count})</Button></Link>}
    </div>}
    {section && <div key={section.id} className="slide">
      <p className="text-[13px] font-medium text-muted"><span className="tabular text-gold">{i}/{EXAMEN.length}</span> · {section.summary}</p>
      <h2 className="mt-1 text-[1.7rem] font-semibold leading-[1.1] tracking-[-.025em]">{section.title}</h2>
      <ul className="list mt-5">{section.questions.map((q) => { const on = marked.has(q); return <li key={q}>
        <button onClick={() => toggle(q)} aria-pressed={on} className={`press flex w-full items-start gap-3 px-4 py-3.5 text-left text-[15.5px] leading-snug transition-colors duration-200 ${on ? 'bg-pop-soft' : 'hoverable'}`}>
          <span className={`mt-px grid size-[1.35rem] shrink-0 place-items-center rounded-[50%_50%_50%_22%] border-2 transition-colors ${on ? 'border-pop bg-pop text-tinta' : 'border-muted'}`}>{on && <Icon name="check" size={13} className="medal-in" />}</span>{q}
        </button></li>; })}</ul>
      <p className="mt-3 text-[13.5px] text-muted">Marca lo que quieras recordar al confesarte.</p>
      <div className="bottom-fade sticky bottom-[var(--dock)] z-10 -mx-5 mt-5 flex gap-2 px-5 pb-2 pt-6 md:bottom-0 md:pb-4">
        <Button kind="ghost" aria-label="Anterior" onClick={() => go(i - 1)}><Icon name="back" size={18} /></Button>
        <Button className="flex-1 !min-h-14 text-[17px]" onClick={() => go(i + 1)}>{i === EXAMEN.length ? 'Terminar' : 'Siguiente'}</Button>
      </div>
    </div>}
    {i === total && <div key="fin" className="slide">
      <h2 className="text-[1.7rem] font-semibold leading-[1.1] tracking-[-.025em]">Dios te espera con los brazos abiertos</h2>
      {marked.size > 0 ? <Section title="Para recordar"><ul className="space-y-1.5">{[...marked].map((q) => <li key={q} className="flex gap-2 text-[16px] leading-snug"><Icon name="check" size={16} className="mt-1 shrink-0 text-gold" />{q}</li>)}</ul></Section>
        : <p className="mt-3 text-[16px] leading-relaxed">No has marcado nada. Aun así, la confesión frecuente ayuda a crecer y da la gracia de Dios.</p>}
      <Section title="Guardarlo">
        <label className="block"><span className="text-[13px] font-medium text-muted">¿Algo más que quieras recordar? (opcional)</span>
          <textarea value={note} onChange={(e) => { setNote(e.target.value); }} rows={3} maxLength={4000} className="mt-1 w-full rounded-xl bg-surface p-3 text-[16px] leading-snug text-ink" /></label>
        {savedId ? <div className="mt-3"><Notice><b>Guardado.</b> Lo tienes en «Exámenes anteriores». {note.trim() !== (getState().examenes[savedId]?.note ?? '') ? <button className="font-medium text-gold underline" onClick={save}>Guardar también la nota</button> : null}</Notice></div>
          : <Button className="mt-3 w-full" disabled={!marked.size && !note.trim()} onClick={save}><Icon name="check" size={18} />Guardar este examen</Button>}
        <Link to="/oracion/examen/anteriores" className="mt-2 block"><Button kind="ghost" className="w-full">Ver exámenes anteriores{count ? ` (${count})` : ''}</Button></Link>
      </Section>
      <Section title="Cómo confesarte"><ol className="space-y-3">{CONFESSION_STEPS.map((s, n) => <li key={s.title} className="flex gap-3"><span className="tabular grid size-7 shrink-0 place-items-center rounded-full bg-area text-[13px] font-bold text-tinta">{n + 1}</span><span><b className="block font-semibold">{s.title}</b><span className="text-[15px] leading-snug text-muted">{s.text}</span></span></li>)}</ol></Section>
      {contrition && <Section title="Acto de contrición"><p className="reading whitespace-pre-line">{contrition.text}</p></Section>}
      <div className="mt-8 flex flex-col gap-2">
        <Link to="/descubrir/templos"><Button className="w-full"><Icon name="church" size={18} />Buscar una iglesia cerca</Button></Link>
        <Button kind="ghost" onClick={() => { setMarked(new Set()); setNote(''); setSavedId(null); go(0); }}>{savedId ? 'Hacer otro examen' : 'Borrar lo marcado y empezar de nuevo'}</Button>
      </div>
    </div>}
  </Page>;
}

/** Exámenes de conciencia guardados: verlos, marcarlos como confesados y borrarlos. */
export function ExamenHistoryScreen() {
  const all = savedExamenes(useStore((s) => s.examenes ?? {})), synced = !!useCloud().user;
  const [open, setOpen] = useState<string | null>(all[0]?.[0] ?? null), [confirm, setConfirm] = useState<string | null>(null);
  const mark = (id: string, e: Examen, confessed: boolean) => putExamen(id, { ...e, confessed, updated: new Date().toISOString() });
  const remove = (id: string) => { putExamen(id, { day: getState().examenes[id].day, items: [], note: '', confessed: false, updated: new Date().toISOString(), deleted: true }); setConfirm(null); setOpen(null); };
  return <Page title="Exámenes anteriores" back="/oracion/examen" subtitle="Solo los ves tú">
    {all.length === 0 ? <p className="text-[16px] leading-relaxed text-muted">Todavía no has guardado ningún examen. Al terminar un examen de conciencia, pulsa «Guardar este examen».</p>
      : <ul className="space-y-3">{all.map(([id, e]) => { const on = open === id; return <li key={id} className="overflow-hidden rounded-2xl bg-surface">
        <button onClick={() => setOpen(on ? null : id)} aria-expanded={on} className="press hoverable flex w-full items-center gap-3 px-4 py-3.5 text-left">
          <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold">{fullDate(e.day)}</span><span className="text-[13px] text-muted">{e.items.length === 1 ? '1 cosa para recordar' : `${e.items.length} cosas para recordar`}{e.note ? ' y una nota' : ''}</span></span>
          {e.confessed && <span className="rounded-full bg-tile-sol px-2.5 py-1 text-[12px] font-bold text-gold">Confesado</span>}
          <Icon name="chevron" size={16} className={`text-muted/70 transition-transform ${on ? 'rotate-90' : ''}`} />
        </button>
        {on && <div className="border-t border-line px-4 pb-4 pt-3">
          {e.items.length > 0 && <ul className="space-y-1.5">{e.items.map((q) => <li key={q} className="flex gap-2 text-[15.5px] leading-snug"><Icon name="check" size={16} className="mt-1 shrink-0 text-gold" />{q}</li>)}</ul>}
          {e.note && <p className="mt-3 whitespace-pre-line rounded-xl bg-surface p-3 text-[15px] leading-snug">{e.note}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button kind={e.confessed ? 'ghost' : 'primary'} onClick={() => mark(id, e, !e.confessed)}>{e.confessed ? 'Quitar «confesado»' : <><Icon name="check" size={18} />Ya me he confesado</>}</Button>
            {confirm === id ? <Button kind="ghost" className="!text-danger" onClick={() => remove(id)}>Sí, borrarlo</Button> : <Button kind="ghost" onClick={() => setConfirm(id)}>Borrar</Button>}
          </div>
        </div>}
      </li>; })}</ul>}
    <Link to="/oracion/examen" className="mt-6 block"><Button className="w-full"><Icon name="candle" size={18} />Hacer un examen de conciencia</Button></Link>
    <p className="mt-6 text-[13px] leading-relaxed text-muted">{synced ? 'Se guardan en este dispositivo y en tu cuenta de Puter, para tenerlos en todos tus dispositivos.' : 'Se guardan solo en este dispositivo.'} Nadie más puede verlos. Lo que se dice en la confesión queda entre tú, el sacerdote y Dios: aquí solo guardas tu preparación.</p>
  </Page>;
}
