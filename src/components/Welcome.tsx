// Bienvenida: el tour por la app (usuarios nuevos y desde Ajustes) y «Novedades de Zarzu» (usuarios que ya la usaban).
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Link, Mark, Page } from './ui.tsx';
import { LATEST, RELEASES, type Release } from '../data/novedades.ts';
import { longDate } from '../lib/dates.ts';
import { setState, useStore } from '../lib/store.ts';

interface Slide { icon: string; color: string; ink: string; title: string; text: string; points: string[] }
const SLIDES: Slide[] = [
  { icon: 'mark', color: '#ffc83d', ink: '#111', title: 'Bienvenido a Zarzu', text: 'Tu fe, un rato cada día. En un minuto te enseñamos todo lo que puedes hacer.', points: [] },
  { icon: 'home', color: '#2b3bff', ink: '#fff', title: 'Tu día', text: 'Cada mañana, en el Inicio:', points: ['«Empieza tu día»: 5 pasos en 3 minutos', 'El versículo del día', '«Dios te habla»: una tarjeta para hoy', 'Tu racha de días seguidos'] },
  { icon: 'headphones', color: '#b3004f', ink: '#fff', title: 'Evangelio y lecturas', text: 'Las lecturas de la misa de cada día.', points: ['Las lecturas y el evangelio del día, con un comentario', 'Un narrador que te lo lee en voz alta', 'Compártelo como imagen'] },
  { icon: 'book', color: '#1d6b45', ink: '#fff', title: 'La Biblia', text: 'La Biblia entera, también sin conexión.', points: ['Busca palabras o citas, como Jn 3,16', 'Guarda tus versículos favoritos', 'Un plan para leerla entera', 'Ponte un versículo de fondo de pantalla'] },
  { icon: 'rosary', color: '#5b2a86', ink: '#fff', title: 'Oración', text: 'Para rezar paso a paso.', points: ['El rosario guiado y la coronilla', 'Las oraciones de siempre', 'Examen de conciencia', 'Novenas, como la de Navidad'] },
  { icon: 'target', color: '#111111', ink: '#fff', title: 'Misas cerca de ti', text: 'Con los horarios de misas.org.', points: ['Radar de misas y adoración del Santísimo', 'Fija tu parroquia y ve sus próximas misas', 'Sella tu pasaporte en cada iglesia que visites'] },
  { icon: 'compass', color: '#ff6a1f', ink: '#111', title: 'Descubrir', text: 'Para conocer más tu fe.', points: ['El santo de cada día', 'El calendario litúrgico', 'Noticias de la Iglesia'] },
  { icon: 'user', color: '#ffc83d', ink: '#111', title: 'Lo tuyo', text: 'En tu perfil:', points: ['Tu diario espiritual y tus favoritos', 'Insignias y estadísticas', 'Recordatorios en tu calendario', 'Tus datos en todos tus dispositivos con Puter'] },
];

function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0), s = SLIDES[i], last = i === SLIDES.length - 1, touch = useRef<number | null>(null);
  const go = (n: number) => { if (n >= 0 && n < SLIDES.length) setI(n); };
  return createPortal(<div role="dialog" aria-modal="true" aria-label="Tour por la app" className="fixed inset-0 z-[70] flex flex-col overflow-y-auto transition-colors duration-500" style={{ background: s.color, color: s.ink }}
    onPointerDown={(e) => { touch.current = e.clientX; }} onPointerUp={(e) => { const x = touch.current; touch.current = null; if (x === null) return; const dx = e.clientX - x; if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1); }}>
    <div className="safe-b mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-6 pt-[max(3.2rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-1.5">{SLIDES.map((_, k) => <span key={k} className="h-1 flex-1 rounded-full transition-all" style={{ background: s.ink, opacity: k <= i ? .9 : .22 }} />)}</div>
      <div className="mt-3 flex justify-end"><button onClick={onClose} className="press min-h-10 px-2 text-[15px] font-bold opacity-80">{last ? '' : 'Saltar'}</button></div>
      <div key={i} className="rise mt-6 flex flex-1 flex-col">
        <span className="grid size-24 place-items-center rounded-[1.6rem] border-[3px]" style={{ borderColor: s.ink, background: s.ink === '#fff' ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.06)' }}>
          {s.icon === 'mark' ? <Mark className="h-12 w-auto" /> : <Icon name={s.icon} size={48} />}
        </span>
        <h2 className="display mt-8 text-[3.4rem] leading-[.92]">{s.title}</h2>
        <p className="mt-4 text-[18px] font-medium leading-snug opacity-90">{s.text}</p>
        {s.points.length > 0 && <ul className="mt-6 space-y-3">{s.points.map((p) => <li key={p} className="flex items-start gap-3 text-[16.5px] leading-snug"><span className="mt-1.5 size-2.5 shrink-0 rotate-45" style={{ background: s.ink }} />{p}</li>)}</ul>}
      </div>
      <div className="mt-10 flex items-center gap-3">
        {i > 0 && <button onClick={() => go(i - 1)} aria-label="Anterior" className="press grid size-14 shrink-0 place-items-center rounded-xl border-2" style={{ borderColor: s.ink }}><Icon name="back" size={22} /></button>}
        <button onClick={() => (last ? onClose() : go(i + 1))} className="press min-h-14 flex-1 rounded-xl text-[1.35rem] font-black [font-stretch:68%]" style={{ background: s.ink, color: s.color }}>{last ? 'Empezar' : i === 0 ? 'Ver el tour' : 'Siguiente'}</button>
      </div>
      <p className="mt-3 text-center text-[12.5px] font-medium opacity-75">Puedes volver a verlo en Perfil › Ajustes.</p>
    </div>
  </div>, document.body);
}

function ReleaseList({ r }: { r: Release }) {
  return <ul className="space-y-2.5">{r.items.map((it) => <li key={it.title}>
    <Link to={it.to} className="press flex items-start gap-3 rounded-2xl border-2 border-line bg-paper p-3.5 hover:bg-surface">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pop-soft text-gold"><Icon name={it.icon} size={22} /></span>
      <span className="min-w-0 flex-1"><b className="block text-[16px] font-bold">{it.title}</b><span className="mt-0.5 block text-[14px] leading-snug text-muted">{it.text}</span></span>
    </Link>
  </li>)}</ul>;
}

function WhatsNew({ onClose }: { onClose: () => void }) {
  const r = RELEASES[0];
  return createPortal(<div className="fade-in fixed inset-0 z-[70] flex items-end justify-center bg-black/45 backdrop-blur-[4px] md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby="wn-t" onClick={onClose}>
    <div className="sheet max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-paper p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
      <span className="sticker slap inline-block rounded-full bg-sun px-3 py-1 text-[13px] font-black text-[#111]">Novedades</span>
      <h2 id="wn-t" className="display mt-4 text-[2.6rem] leading-[.95]">Lo nuevo de Zarzu</h2>
      <p className="mt-2 text-[14.5px] text-muted">Hemos añadido esto. Toca una para probarla.</p>
      <div className="mt-5" onClick={onClose}><ReleaseList r={r} /></div>
      <button onClick={onClose} className="brut press mt-6 min-h-14 w-full rounded-xl bg-pop text-[1.35rem] font-black text-[#111] [font-stretch:68%]">¡Genial!</button>
    </div>
  </div>, document.body);
}

/** Decide qué enseñar al abrir la app: el tour (recién llegado) o las novedades (ya la usaba). */
export function WelcomeLayer() {
  const onboarded = useStore((s) => s.onboarded), tour = useStore((s) => !!s.tourPending), seen = useStore((s) => s.newsSeen);
  if (!onboarded) return null;
  if (tour) return <Tour onClose={() => setState({ tourPending: false, newsSeen: LATEST })} />;
  if (seen !== LATEST) return <WhatsNew onClose={() => setState({ newsSeen: LATEST })} />;
  return null;
}
/** ¿Hay que enseñar algo antes (para que otras ventanas, como las insignias, esperen)? */
export const welcomeBusy = (s: { onboarded: boolean; tourPending?: boolean; newsSeen: string | null }) => s.onboarded && (!!s.tourPending || s.newsSeen !== LATEST);

/** Todas las novedades, en Ajustes. */
export function NewsScreenList() {
  return <Page title="Novedades" back="/perfil/ajustes" subtitle="Lo que se ha ido añadiendo a Zarzu">
    {RELEASES.map((r) => <section key={r.id} className="mt-6"><p className="mb-3 text-[13px] font-bold uppercase tracking-wide text-gold">{longDate(r.date)}</p><ReleaseList r={r} /></section>)}
    <button onClick={() => { setState({ tourPending: true }); }} className="brut press mt-8 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-pop py-3 text-[16.5px] font-extrabold text-[#111]"><Icon name="compass" size={19} />Ver el tour por la app</button>
  </Page>;
}
