// Bienvenida: el tour por la app (usuarios nuevos y desde Ajustes) y «Novedades de Zarzu» (usuarios que ya la usaban).
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Link, Mark, Page } from './ui.tsx';
import { LATEST, RELEASES, type Release } from '../data/novedades.ts';
import { longDate } from '../lib/dates.ts';
import { setState, useStore } from '../lib/store.ts';

interface Slide { icon: string; color: string; title: string; text: string; points: string[] }
const SLIDES: Slide[] = [
  { icon: 'mark', color: 'var(--deep)', title: 'Bienvenido a Zarzu', text: 'Tu fe, un rato cada día. En un minuto te enseñamos todo lo que puedes hacer.', points: [] },
  { icon: 'home', color: 'var(--pop)', title: 'Hoy', text: 'Tu vidriera: cada vez que rezas, se enciende un cristal.', points: ['«Empieza tu día»: 5 pasos en 3 minutos', 'El versículo del día', '«Dios te habla»: una tarjeta para hoy', 'Tu racha de días seguidos'] },
  { icon: 'headphones', color: 'var(--sol)', title: 'Evangelio y lecturas', text: 'Las lecturas de la misa de cada día.', points: ['Las lecturas y el evangelio del día, con un comentario', 'Un narrador que te lo lee en voz alta', 'Compártelo como imagen'] },
  { icon: 'pray', color: 'var(--lila)', title: 'Rezar', text: 'Para rezar paso a paso.', points: ['El rosario guiado y la coronilla', 'Las oraciones de siempre', 'Examen de conciencia', 'Novenas, como la de Navidad', 'Grupos de oración y la Hora Zarzu con tus amigos'] },
  { icon: 'book', color: 'var(--cielo)', title: 'La Biblia', text: 'La Biblia entera, también sin conexión.', points: ['Busca palabras o citas, como Jn 3,16', 'Guarda tus versículos favoritos', 'Un plan para leerla entera', 'Ponte un versículo de fondo de pantalla'] },
  { icon: 'church', color: 'var(--hoja)', title: 'Iglesia', text: 'Misas cerca de ti, con los horarios de misas.org, y mucho más.', points: ['Radar de misas y adoración del Santísimo', 'Fija tu parroquia y ve sus próximas misas', 'Sella tu pasaporte en cada iglesia que visites', 'El santo de cada día, el calendario y las noticias'] },
  { icon: 'user', color: 'var(--fuego)', title: 'Yo', text: 'Todo lo tuyo, en un sitio:', points: ['Tu diario espiritual y tus favoritos', 'Insignias y estadísticas', 'Recordatorios en tu calendario', 'Tus datos en todos tus dispositivos con Puter'] },
  { icon: 'search', color: 'var(--pop)', title: 'Todo a mano', text: '¿No encuentras algo? Toca «Todo», abajo a la derecha: están todas las funciones, con buscador.', points: [] },
];

function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0), s = SLIDES[i], last = i === SLIDES.length - 1, touch = useRef<number | null>(null);
  const go = (n: number) => { if (n >= 0 && n < SLIDES.length) setI(n); };
  return createPortal(<div role="dialog" aria-modal="true" aria-label="Tour por la app" className="fixed inset-0 z-[70] flex flex-col overflow-y-auto transition-colors duration-500" style={{ background: s.color, color: s.icon === 'mark' ? 'var(--on-deep)' : 'var(--tinta)' }}
    onPointerDown={(e) => { touch.current = e.clientX; }} onPointerUp={(e) => { const x = touch.current; touch.current = null; if (x === null) return; const dx = e.clientX - x; if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1); }}>
    <div className="safe-b mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-6 pt-[max(3.2rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-1.5">{SLIDES.map((_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full bg-current transition-all ${k <= i ? '' : 'opacity-20'}`} />)}</div>
      <div className="mt-3 flex justify-end"><button onClick={onClose} className="press min-h-10 px-2 text-[15px] font-bold opacity-80">{last ? '' : 'Saltar'}</button></div>
      <div key={i} className="rise mt-6 flex flex-1 flex-col">
        {s.icon === 'mark' ? <Mark tone="deep" className="medal-in h-48 w-auto self-start" /> : <span className="medal-in grid size-36 place-items-center rounded-[50%_50%_50%_22%] bg-tinta" style={{ color: s.color }}><Icon name={s.icon} size={76} /></span>}
        <h2 className="display mt-8 text-[2.15rem]">{s.title}</h2>
        <p className="mt-4 text-[18px] font-medium leading-snug opacity-90">{s.text}</p>
        {s.points.length > 0 && <ul className="mt-6 space-y-3">{s.points.map((p) => <li key={p} className="flex items-start gap-3 text-[16.5px] leading-snug"><span className="mt-1.5 size-3 shrink-0 rounded-[50%_50%_50%_18%] bg-current" />{p}</li>)}</ul>}
      </div>
      <div className="mt-10 flex items-center gap-3">
        {i > 0 && <button onClick={() => go(i - 1)} aria-label="Anterior" className="press grid size-15 shrink-0 place-items-center rounded-full bg-tinta/10"><Icon name="back" size={22} /></button>}
        <button onClick={() => (last ? onClose() : go(i + 1))} className={`press display min-h-15 flex-1 rounded-full text-[1.15rem] ${s.icon === 'mark' ? 'bg-pop text-tinta' : 'bg-tinta text-white'}`}>{last ? 'Empezar' : i === 0 ? 'Ver el tour' : 'Siguiente'}</button>
      </div>
      <p className="mt-3 text-center text-[13.5px] font-medium">Puedes volver a verlo en Yo › Ajustes.</p>
    </div>
  </div>, document.body);
}

function ReleaseList({ r }: { r: Release }) {
  return <ul className="space-y-2.5">{r.items.map((it) => <li key={it.title}>
    <Link to={it.to} className="press flex items-start gap-3 rounded-2xl bg-surface p-3.5 hover:bg-surface">
      <span className="niche !size-12"><Icon name={it.icon} size={22} /></span>
      <span className="min-w-0 flex-1"><b className="block text-[16px] font-bold">{it.title}</b><span className="mt-0.5 block text-[14px] leading-snug text-muted">{it.text}</span></span>
    </Link>
  </li>)}</ul>;
}

/** Lo publicado desde la última vez que entró, para que quien lleva días sin abrir la app no se pierda nada. */
function WhatsNew({ seen, onClose }: { seen: string | null; onClose: () => void }) {
  const n = RELEASES.findIndex((x) => x.id === seen), rs = RELEASES.slice(0, Math.min(3, Math.max(1, n))), one = rs.length === 1 && rs[0].items.length === 1;
  return createPortal(<div className="fade-in fixed inset-0 z-[70] flex items-end justify-center bg-black/45 backdrop-blur-[4px] md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby="wn-t" onClick={onClose}>
    <div className="sheet max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-paper p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
      <h2 id="wn-t" className="display mt-4 text-[1.61rem] leading-[.95]">Lo nuevo de Zarzu</h2>
      <p className="mt-2 text-[14.5px] text-muted">{one ? 'Hemos cambiado esto. Tócalo para ir a verlo.' : 'Hemos añadido esto. Toca una para probarla.'}</p>
      <div className="mt-5 space-y-2.5" onClick={onClose}>{rs.map((r) => <ReleaseList key={r.id} r={r} />)}</div>
      <button onClick={onClose} className="press display mt-6 min-h-15 w-full rounded-full bg-pop text-[1.15rem] text-tinta">¡Genial!</button>
    </div>
  </div>, document.body);
}

/** Decide qué enseñar al abrir la app: el tour (recién llegado) o las novedades (ya la usaba). */
export function WelcomeLayer() {
  const onboarded = useStore((s) => s.onboarded), tour = useStore((s) => !!s.tourPending), seen = useStore((s) => s.newsSeen);
  if (!onboarded) return null;
  if (tour) return <Tour onClose={() => setState({ tourPending: false, newsSeen: LATEST })} />;
  if (seen !== LATEST) return <WhatsNew seen={seen} onClose={() => setState({ newsSeen: LATEST })} />;
  return null;
}
/** ¿Hay que enseñar algo antes (para que otras ventanas, como las insignias, esperen)? */
export const welcomeBusy = (s: { onboarded: boolean; tourPending?: boolean; newsSeen: string | null }) => s.onboarded && (!!s.tourPending || s.newsSeen !== LATEST);

/** Todas las novedades, en Ajustes. */
export function NewsScreenList() {
  return <Page title="Novedades" back="/perfil/ajustes" subtitle="Lo que se ha ido añadiendo a Zarzu">
    {RELEASES.map((r) => <section key={r.id} className="mt-6"><h2 className="mb-3 text-[1.05rem] first-letter:uppercase">{longDate(r.date)}</h2><ReleaseList r={r} /></section>)}
    <button onClick={() => { setState({ tourPending: true }); }} className="press mt-8 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-pop text-[16px] font-bold text-tinta"><Icon name="compass" size={19} />Ver el tour por la app</button>
  </Page>;
}
