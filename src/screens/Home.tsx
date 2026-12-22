import { CountdownStrip, MyParishCard, PopeIntention, SaintCongrats } from './Extras.tsx';
import { useEffect, useMemo, useState } from 'react';
import { cardLabel, useTodayCard } from './GodSpeaks.tsx';
import { RoseCut, RoseWindow, type Glass } from '../components/Rose.tsx';
import { NOVENA } from '../data/navidad.ts';
import { novenaDay } from '../lib/advent.ts';
import { AdventCard } from '../components/AdventCards.tsx';
import { LATEST } from '../data/novedades.ts';
import { BelenBanner } from '../components/Belen.tsx';
import { MisaCard } from '../components/Misa.tsx';
import { GroupsHomeCard } from '../components/GroupCard.tsx';
import { FavoriteButton, Icon, Input, Link, LIT_SWATCH, Mark, Ribbon, Section, ShareButton, StarGarland, ThemePicker, ThemeTools, useEntrance, useFirst, useTitle, Wordmark } from '../components/ui.tsx';
import { COLOR_LABEL, litDay, type LitDay } from '../lib/calendar.ts';
import { longDate, parse, streakOf, today } from '../lib/dates.ts';
import { dailyVerse, getState, logActivity, saveProfile, setState, useStore } from '../lib/store.ts';
import { hash, type Verse } from '../lib/verses.ts';
import { navigate, usePath, usePromise } from '../lib/app.ts';
import { setMotion } from '../lib/motion.ts';
import { config, rest, authAvailable } from '../lib/supabase.ts';
import { findBio } from '../data/saints.ts';
import { DAILY_MESSAGES, MORNING_REFLECTIONS } from '../data/reflections.ts';
import { mysteriesOfDay, MYSTERIES } from '../data/prayers.ts';
import { useGospel } from './Liturgy.tsx';
import { greeting, reflectionFor, saintOfDay } from '../lib/daily.ts';


function useDaily(d: string) {
  const editorial = usePromise(async () => {
    if (!authAvailable()) return [] as { kind: string; body: string }[];
    return rest<{ kind: string; body: string }[]>(`content_items?select=kind,body&published=is.true&publish_on=eq.${d}`).catch(() => []);
  }, [d, config().supabaseUrl], `editorial.${d}.${config().supabaseUrl}`);
  return {
    msg: editorial.data?.find((x) => x.kind === 'daily_message')?.body ?? DAILY_MESSAGES[hash(`m${d}`) % DAILY_MESSAGES.length],
    morning: editorial.data?.find((x) => x.kind === 'morning_reflection')?.body ?? MORNING_REFLECTIONS[hash(`r${d}`) % MORNING_REFLECTIONS.length],
    ann: editorial.data?.find((x) => x.kind === 'announcement')?.body,
  };
}

/** La entrada animada de Inicio solo se ve la primera vez en cada sesión; al volver, la pantalla aparece quieta. */
let introPlayed = false;

/** Lo que enciende cada cristal del rosetón, a partir de lo que ya se anota al rezar o leer. */
function useGlasses(d: string, openDay: () => void): { glasses: Glass[]; rows: { id: string; to?: string; onClick?: () => void; icon: string; title: string; detail: string; color: string; done: boolean }[] } {
  const all = useStore((s) => s.activity), journal = useStore((s) => s.journal[d]?.text), novena = useStore((s) => s.novena?.[d.slice(0, 4)]);
  const act = useMemo(() => all.filter((a) => a.day === d), [all, d]);
  const gospel = useGospel(d), card = useTodayCard(), nd = novenaDay(d), myst = MYSTERIES[mysteriesOfDay(parse(d).getDay())], last = useStore((s) => s.lastRead);
  const has = (f: (a: (typeof act)[number]) => boolean) => act.some(f), special = /^(dios-te-habla|coronilla|corona-|novena-)/;
  const rows = [
    { id: 'dia', onClick: openDay, icon: 'home', title: 'Tu día', detail: '5 pasos en 3 minutos', color: 'var(--fuego)', done: has((a) => a.ref === `dia-${d}`) },
    { id: 'evangelio', to: '/liturgia', icon: 'book', title: 'Evangelio de hoy', detail: gospel?.reference ?? 'Las lecturas de la misa', color: 'var(--cielo)', done: has((a) => a.kind === 'gospel') },
    { id: 'dios', to: '/oracion/dios-te-habla', icon: 'chat', title: 'Dios te habla', detail: card ? `Tu palabra de hoy: ${cardLabel(card)}` : 'Saca tu tarjeta y escucha lo que te dice hoy', color: 'var(--sol)', done: !!card },
    { id: 'rosario', to: '/oracion/rosario', icon: 'rosary', title: 'Rosario', detail: myst.name.replace('Misterios ', 'Hoy, misterios '), color: 'var(--lila)', done: has((a) => a.kind === 'rosary') },
    nd ? { id: 'novena', to: `/adviento/novena/${nd}`, icon: 'star', title: 'Novena de Navidad', detail: `Día ${nd} de 9: ${NOVENA[nd - 1].title}`, color: 'var(--fuego)', done: !!novena?.includes(nd) }
      // El resto del año, el cristal de la novena se enciende solo por entrar en Zarzu ese día. No cuenta como rezo: ni racha ni grupos.
      : { id: 'entrar', to: '/perfil/estadisticas', icon: 'door', title: 'Entrar hoy en Zarzu', detail: '', color: 'var(--fuego)', done: true },
    { id: 'biblia', to: last ? `/biblia/${last.book}/${last.c}` : '/biblia', icon: 'books', title: 'Un capítulo de la Biblia', detail: last ? 'Sigue por donde ibas' : 'Empieza por donde quieras', color: 'var(--hoja)', done: has((a) => a.kind === 'reading' && !a.ref.startsWith('dia-')) },
    { id: 'oracion', to: '/oracion', icon: 'pray', title: 'Una oración', detail: 'Las de siempre, para rezar ahora', color: 'var(--sol)', done: has((a) => a.kind === 'prayer' && !special.test(a.ref)) },
    { id: 'diario', to: '/perfil/diario', icon: 'pen', title: 'Mi diario', detail: '¿Qué te ha dicho Dios hoy?', color: 'var(--lila)', done: !!journal?.trim() },
  ];
  return { rows, glasses: rows.map((r) => ({ id: r.id, label: r.title, color: r.color, done: r.done, icon: <Icon name={r.icon} size={30} />, open: r.onClick ?? (() => navigate(r.to!)) })) };
}

export function Home() {
  const [intro] = useState(() => !introPlayed);
  useEffect(() => { introPlayed = true; }, []);
  const d = today(), lit = litDay(d), name = useStore((s) => s.name), activity = useStore((s) => s.activity);
  const verse = usePromise(() => dailyVerse(d), [d], `verse.${d}`);
  const { msg, morning, ann } = useDaily(d);
  const wantsDay = usePath().includes('dia=1');
  const [stories, setStories] = useState(wantsDay);
  useEffect(() => { if (wantsDay) setStories(true); }, [wantsDay]);
  const saint = saintOfDay(d, lit), v = verse.data;
  const streak = streakOf(new Set(activity.map((a) => a.day)));
  const { glasses, rows } = useGlasses(d, () => setStories(true));
  const done = rows[0].done, lights = rows.filter((r) => r.done).length, only = lights === 1 && rows.some((r) => r.id === 'entrar');
  const lightsText = lights === 0 ? 'Cada vez que rezas hoy, se enciende un cristal.' : only ? 'Un cristal por entrar hoy. Reza y enciende los demás.' : lights === glasses.length ? 'Tu vidriera de hoy está entera. Gracias a Dios.' : `${lights} de ${glasses.length} cristales encendidos.`;

  const enter = useFirst(), left = useEntrance<HTMLDivElement>(enter), right = useEntrance<HTMLDivElement>(enter);

  useTitle('');
  return <main className={`${intro ? 'intro' : 'calm'} ${enter ? 'entra' : ''}`}>
    <section aria-label="Hoy" className="hero relative overflow-hidden rounded-b-[2.25rem] bg-deep pb-8 text-on-deep md:pb-14"><div className="mx-auto w-full max-w-2xl px-5 md:px-8 lg:max-w-6xl lg:px-12">
      <header className="safe-t flex min-h-14 items-center justify-between">
        <Wordmark tone="deep" className="md:invisible" />
        <div className="flex items-center"><ThemeTools />
          <Link to="/perfil/estadisticas" label={`Racha: ${streak} ${streak === 1 ? 'día' : 'días'}`} className="press ml-1.5 flex h-11 items-center gap-1.5 rounded-full bg-deep-2 pl-3 pr-4 text-[16px] font-bold tabular"><Icon name="flame" size={20} fill className={streak ? 'text-flame' : 'text-on-deep-2'} />{streak}</Link></div>
      </header>
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-10">
        <div>
          <StarGarland />
          <h1 className="display mt-3 text-[1.9rem] md:text-[2.8rem] lg:text-[3.6rem]">{greeting()}{name ? <>,<br />{name}</> : ''}</h1>
          <Link to="/liturgia" label={`${lit.title}. ${lit.seasonLabel}. Color ${COLOR_LABEL[lit.color].toLowerCase()}`} className="press mt-3 block text-[15px] leading-snug text-on-deep-2"><span className="block first-letter:uppercase">{longDate(d)}</span><span className="flex items-baseline gap-2 font-semibold text-on-deep"><Ribbon color={lit.color} className="self-center" />{lit.title}</span></Link>
          <p className="mt-6 hidden max-w-[34ch] text-[17px] leading-relaxed text-on-deep-2 lg:block">{lightsText}</p>
          <StartButton className="mt-6 hidden lg:flex" disabled={!v} done={done} onClick={() => setStories(true)} />
        </div>
        <div>
          <div className="mx-auto mt-6 max-w-[22rem] lg:mt-0 lg:max-w-[30rem]"><RoseWindow glasses={glasses} bead={LIT_SWATCH[lit.color]} onCentre={() => v && setStories(true)}
            centre={<svg x="143" y="134" width="54" height="72"><Mark className="size-full" /></svg>} /></div>
          <p className="mt-4 text-center text-[14.5px] text-on-deep-2 lg:hidden">{lightsText}</p>
          <StartButton className="mt-4 lg:hidden" disabled={!v} done={done} onClick={() => setStories(true)} />
        </div>
      </div>
    </div></section>

    <div className="mx-auto w-full max-w-2xl px-5 pb-36 md:px-8 md:pb-20 lg:max-w-6xl lg:px-12"><div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-14">
      <div ref={left} className="min-w-0">
        <SaintCongrats />
        {ann && <p className="mt-6 rounded-2xl bg-surface p-4 text-[15px] leading-snug">{ann}</p>}
        <MisaCard />
        <GroupsHomeCard />
        <Section title="Para rezar hoy"><div className="list -mt-1">{rows.filter((r) => r.id !== 'dia' && r.id !== 'entrar').map((r) => <Link key={r.id} to={r.to!} className="row press flex min-h-[4.5rem] items-center gap-3.5 py-2.5">
          <span className="niche !size-12" style={{ background: r.color }}><Icon name={r.icon} size={24} /></span>
          <span className="min-w-0 flex-1"><b className="block text-[16.5px] font-semibold leading-tight tracking-[-.01em]">{r.title}</b><span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{r.detail}</span></span>
          {r.done ? <span className="done-in grid size-7 place-items-center rounded-full bg-ok text-paper"><Icon name="check" size={14} /><span className="sr-only">Hecho</span></span> : <Icon name="chevron" size={15} className="text-muted" />}
        </Link>)}</div></Section>
        <AdventCard />
        <BelenBanner />
      </div>
      <div ref={right} className="min-w-0">
        <Section title="Versículo de hoy" action={<Link to="/biblia/versiculos" className="text-[14.5px] font-semibold text-gold">Anteriores</Link>}>
          {verse.loading && <p className="pulse-soft h-56 rounded-2xl" />}
          {verse.error && <p className="text-[15px] text-muted">No se ha podido cargar el versículo. Abre la app con conexión.</p>}
          {v && <>
            <div data-area="biblia" className="rounded-3xl bg-area p-6 pb-4 text-tinta">
              <blockquote className={`scripture font-medium leading-[1.36] before:content-['«'] after:content-['»'] ${v.text.length > 200 ? 'text-[1.2rem]' : 'text-[1.42rem]'}`}>{v.text}</blockquote>
              <div className="mt-4 flex items-center justify-between gap-2"><Link to={`/biblia/${v.book}/${v.c}?v=${v.v}`} className="text-[16px] font-bold underline decoration-2 underline-offset-4">{v.ref}</Link>
                <span className="-mr-2 flex"><FavoriteButton fav={{ kind: 'verse', id: v.id, title: v.ref, body: v.text, link: `/biblia/${v.book}/${v.c}?v=${v.v}` }} /><ShareButton text={v.text} reference={v.ref} kicker="Versículo de hoy" /></span></div>
            </div>
            <p className="mt-4 text-[15.5px] leading-relaxed text-ink-2">{reflectionFor(v)}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to={`/biblia/fondo?text=${encodeURIComponent(v.text)}&ref=${encodeURIComponent(v.ref)}`} className="press flex min-h-14 items-center gap-2.5 rounded-2xl bg-surface px-3.5 text-[14px] font-semibold leading-tight"><Icon name="image" size={22} className="text-gold" />Ponlo de fondo de pantalla</Link>
              <Link to={`/biblia/fondo?formato=historia&text=${encodeURIComponent(v.text)}&ref=${encodeURIComponent(v.ref)}`} className="press flex min-h-14 items-center gap-2.5 rounded-2xl bg-surface px-3.5 text-[14px] font-semibold leading-tight"><Icon name="share" size={22} className="text-gold" />Súbelo a tus historias</Link>
            </div>
          </>}
        </Section>
        <Section title="Para empezar hoy">
          <p className="text-[15.5px] leading-relaxed text-ink-2">{morning}</p>
          <p className="scripture mt-4 text-[1.3rem] italic leading-snug">{msg}</p>
        </Section>
        <MyParishCard />
        <PopeIntention />
      </div></div>
      {saint && <Link to={`/descubrir/santos/${encodeURIComponent(saint)}`} area="iglesia" className="press mt-11 flex items-center gap-4 rounded-3xl bg-area p-5 text-tinta"><Icon name="saint" size={42} /><span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">Hoy recordamos a</span><b className="display mt-1 block text-[1.15rem] !leading-tight">{saint}</b></span><Icon name="chevron" size={18} /></Link>}
      <CountdownStrip />
      <Link to="/todo" className="press mt-11 flex min-h-16 items-center justify-center gap-3 rounded-full bg-surface text-[16px] font-bold"><Icon name="search" size={20} />Ver todo lo que puedes hacer</Link>
      <p className="mt-12 flex items-center justify-center gap-2 text-center text-[13.5px] font-medium text-muted"><Icon name="cross" size={16} />Alabado sea Jesucristo</p>
    </div>

    {stories && v && <DayStories date={d} verse={v} msg={msg} morning={morning} saint={saint} lit={lit} done={done} onClose={() => { setStories(false); if (wantsDay) navigate('/', true); }} />}
  </main>;
}
const StartButton = ({ done, className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { done: boolean }) => <button {...p} className={`press flex min-h-[4rem] w-full items-center justify-between gap-3 rounded-full bg-pop pl-7 pr-2.5 text-tinta disabled:opacity-60 lg:w-auto lg:min-w-80 ${className}`}>
  <span className="display text-[1.2rem]">{done ? 'Vuelve a tu día' : 'Empieza tu día'}</span><span className="flex h-11 items-center gap-1.5 rounded-full bg-tinta px-4 text-[13.5px] font-semibold text-white">{done ? <><Icon name="check" size={14} />Hecho</> : <><Icon name="play" size={14} />3 min</>}</span>
</button>;

/** «Tu día»: pantallas de letra grande. Toca a la derecha para avanzar y a la izquierda para volver. */
function DayStories({ date, verse: v, msg, morning, saint, lit, done, onClose }: { date: string; verse: Verse; msg: string; morning: string; saint: string | null; lit: LitDay; done: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const gospel = useGospel(date);
  const bio = saint ? findBio(saint) : undefined;
  const finalStreak = streakOf(new Set([date, ...getState().activity.map((a) => a.day)]));
  const slides: { label: string; body: React.ReactNode }[] = [
    { label: 'Versículo de hoy', body: <><Big small={v.text.length > 170}>{v.text}</Big><p className="mt-5 text-[15px] font-semibold">{v.ref}</p><p className="mt-2 text-[15.5px] leading-relaxed opacity-80">{reflectionFor(v)}</p><div className="-ml-2 mt-2 flex"><FavoriteButton fav={{ kind: 'verse', id: v.id, title: v.ref, body: v.text }} /><ShareButton text={v.text} reference={v.ref} kicker="Versículo de hoy" /></div></> },
    { label: 'Evangelio de hoy', body: gospel ? <><Big>{gospel.reference}</Big><p className="scripture mt-4 text-[1.15rem] leading-[1.55] opacity-80">{gospel.text.replace(/\s+/g, ' ').slice(0, 380)}{gospel.text.length > 380 ? '…' : ''}</p><Go to="/liturgia" close={onClose}>Leer las lecturas</Go></> : <><Big>La Palabra de hoy te espera</Big><p className="mt-3 text-[15.5px] opacity-80">{__PREVIEW__ ? 'Las lecturas se activan en la app publicada.' : 'Ábrela con conexión para leerla.'}</p><Go to="/liturgia" close={onClose}>Abrir las lecturas</Go></> },
    { label: 'Hoy recordamos a', body: <><Big>{saint ?? lit.title}</Big>{bio && <p className="mt-4 text-[15.5px] leading-relaxed opacity-80">{bio.bio}</p>}{saint && <Go to={`/descubrir/santos/${encodeURIComponent(saint)}`} close={onClose}>Conocer su vida</Go>}</> },
    { label: 'Para hoy', body: <><Big>{msg}</Big><p className="mt-4 text-[15.5px] leading-relaxed opacity-80">{morning}</p></> },
    { label: 'Hecho', body: <div className="pop"><Mark tone="deep" className="medal-in h-28 w-auto" /><p className="mt-5 display text-[5rem] tabular">{finalStreak}</p><p className="mt-1 text-[17px] font-medium opacity-80">{finalStreak === 1 ? 'día de racha' : 'días de racha'}</p><p className="mt-6 max-w-[30ch] text-[15.5px] leading-relaxed opacity-80">Antes de seguir con tu día, reza un momento. Basta con decir: aquí estoy.</p><Go to="/oracion/padre-nuestro" close={onClose}>Rezar un Padre nuestro</Go><button onClick={onClose} className="mt-2 block min-h-11 text-[14.5px] font-medium opacity-80">Terminar</button></div> },
  ];
  const last = slides.length - 1;
  useEffect(() => { if (i === last && !done) logActivity({ kind: 'reading', ref: `dia-${date}`, label: 'Tu día' }); }, [i, last, done, date]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') setI((x) => Math.min(last, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); }; addEventListener('keydown', f); document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', f); document.body.style.overflow = ''; }; }, [last, onClose]);
  const s = slides[i];
  return <div role="dialog" aria-modal="true" aria-label="Tu día" style={{ background: ["var(--cielo)", "var(--sol)", "var(--hoja)", "var(--lila)", "var(--deep)"][i % 5], color: i === last ? "var(--on-deep)" : "var(--tinta)", transition: "background-color .45s ease" }} className={`fixed inset-0 z-50 flex flex-col overflow-hidden ${i === last ? 'is-deep' : ''}`} onClick={(e) => { if ((e.target as HTMLElement).closest('a,button')) return; const r = e.currentTarget.getBoundingClientRect(); if (e.clientX - r.left < r.width * 0.3) setI(Math.max(0, i - 1)); else setI(Math.min(last, i + 1)); }}>
    <div className="safe-t relative mx-auto flex w-full max-w-xl items-center gap-1.5 pl-5 pr-2">
      {slides.map((_, n) => <span key={n} className="h-1.5 flex-1 overflow-hidden rounded-full bg-current/20"><span className={`block h-full rounded-full bg-current transition-[width] duration-500 ${n <= i ? 'w-full' : 'w-0'}`} /></span>)}
      <button aria-label="Cerrar" className="grid size-11 place-items-center" onClick={onClose}><Icon name="close" /></button>
    </div>
    <div key={i} className="slide relative mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col overflow-y-auto px-6 pb-3"><div className="my-auto py-4">{i < last && <p className="mb-5 text-[16px] font-bold">{s.label}</p>}{s.body}</div></div>
    {i < last && <p className="relative pb-5 text-center text-xs font-medium opacity-70">Toca para seguir</p>}
  </div>;
}
const Big = ({ children, small }: { children: React.ReactNode; small?: boolean }) => <p className={`scripture leading-[1.22] ${small ? 'text-[1.5rem]' : 'text-[1.95rem]'} font-medium`}>{children}</p>;
const Go = ({ to, close, children }: { to: string; close: () => void; children: React.ReactNode }) => <button onClick={() => { close(); navigate(to); }} className="press mt-7 inline-flex min-h-[3.25rem] w-fit items-center gap-2 rounded-full bg-tinta px-6 text-[16px] font-bold text-white in-[.is-deep]:bg-pop in-[.is-deep]:text-tinta">{children}<Icon name="chevron" size={16} /></button>;

const SampleRose = () => <RoseWindow id="muestra" glasses={['fuego', 'cielo', 'sol', 'lila', 'fuego', 'hoja', 'sol', 'lila'].map((c, i) => ({ id: `m${i}`, label: '', color: `var(--${c})`, done: true, icon: null, open: () => {} }))} bead="var(--pop)" onCentre={() => {}} centre={<svg x="143" y="134" width="54" height="72"><Mark className="size-full" /></svg>} />;
export function Onboarding() {
  const seen = useStore((s) => s.onboarded), [name, setName] = useState(''), [ask, setAsk] = useState(false);
  useEffect(() => { try { if (localStorage.getItem('zarzu.session')) setState({ onboarded: true }); } catch { /* sin almacenamiento */ } }, []);
  if (seen) return null;
  // Solo se pregunta a quien entra por primera vez; quien ya usaba Zarzu tiene animaciones y puede quitarlas en Ajustes.
  const done = (motion: boolean) => { setMotion(motion); if (name.trim()) saveProfile({ name: name.trim().slice(0, 40) }); setState({ onboarded: true, tourPending: true, newsSeen: LATEST }); };
  if (ask) return <div className="fixed inset-0 z-50 overflow-y-auto bg-deep text-on-deep" role="dialog" aria-modal="true" aria-labelledby="ob-anim">
    <div className="safe-b mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-6 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="pointer-events-none mx-auto my-auto w-full max-w-[16.5rem] py-6" aria-hidden="true" inert><SampleRose /></div>
      <h2 id="ob-anim" className="display text-[2rem]">¿Quieres animaciones?</h2>
      <p className="mt-3 text-[16px] leading-relaxed text-on-deep-2">Son movimientos suaves, como el brillo de esta vidriera. Si tu móvil es antiguo o va lento, quítalas y Zarzu irá más ligera.</p>
      <button autoFocus onClick={() => done(true)} className="press display mt-7 min-h-[4rem] w-full rounded-full bg-pop text-[1.1rem] text-tinta">Sí, con animaciones</button>
      <button onClick={() => done(false)} className="press mt-3 min-h-[3.5rem] w-full rounded-full bg-deep-2 text-[16.5px] font-semibold">No, sin animaciones</button>
      <p className="mt-4 text-center text-[13px] text-on-deep-2">Puedes cambiarlo cuando quieras en Ajustes.</p>
    </div>
  </div>;
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-deep text-on-deep" role="dialog" aria-modal="true" aria-labelledby="ob">
    <form className="safe-b mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))]" onSubmit={(e) => { e.preventDefault(); setAsk(true); }}>
      <div className="relative -mx-6 -mt-6 h-[13.5rem] overflow-hidden" aria-hidden="true"><RoseCut className="absolute left-1/2 top-[-12rem] w-[26rem] -translate-x-1/2 text-deep-2" /><Mark tone="deep" className="medal-in absolute left-1/2 top-[1.6rem] h-40 w-auto -translate-x-1/2" /></div>
      <h2 id="ob" className="display text-[2.35rem]">Tu fe, un rato cada día.</h2>
      <ul className="mt-5 space-y-2.5 text-[15px]">{[['book', 'El Evangelio y las lecturas de cada día', 'biblia'], ['rosary', 'El rosario y las oraciones, paso a paso', 'rezar'], ['target', 'Misas y adoración cerca de ti, con horarios', 'iglesia']].map(([icon, text, area]) => <li key={icon} data-area={area} className="flex items-center gap-3.5 font-medium"><span className="niche !bg-area"><Icon name={icon} size={22} /></span>{text}</li>)}</ul>
      <div className="mt-auto pt-7">
        <p className="mb-2 text-[15px] font-semibold">Elige tu tema</p>
        <div className="mb-5"><ThemePicker /></div>
        <label htmlFor="ob-name" className="text-[15px] font-semibold">¿Cómo te llamas? (opcional)</label>
        <Input id="ob-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" autoComplete="given-name" className="mt-2 !bg-on-deep !text-tinta placeholder:!text-tinta/60" aria-label="Tu nombre" />
        <button className="press display mt-3 min-h-[4rem] w-full rounded-full bg-pop text-[1.2rem] text-tinta">Empezar</button>
        <p className="mt-4 text-center text-[13px] text-on-deep-2">Sin cuenta y sin anuncios. Tus datos se quedan en este dispositivo.</p>
      </div>
    </form>
  </div>;
}
