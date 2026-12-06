// Botón «Escuchar» y barra del narrador (voz neuronal en el dispositivo, gratis).
import { Icon } from './ui.tsx';
import { skip, speak, stop, toggle, useNarrator } from '../lib/narrator.ts';

/** Botón para escuchar un texto. Si ya es el que suena, pausa o reanuda. */
export function ListenButton({ id, title, text, className = '' }: { id: string; title: string; text: string; className?: string }) {
  const n = useNarrator(), on = n.id === id;
  const label = on && n.status === 'playing' ? 'Pausar' : on && n.status === 'loading' ? 'Preparando…' : on && n.status === 'paused' ? 'Seguir escuchando' : 'Escuchar';
  return <button onClick={() => speak(id, title, text)} aria-pressed={on && n.status === 'playing'}
    className={`press inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-[var(--edge)] px-4 text-[14.5px] font-bold transition-colors ${on ? 'bg-pop text-pop-ink' : 'bg-paper hover:bg-surface'} ${className}`}>
    {on && n.status === 'loading' ? <span className="spinner !size-4" aria-hidden="true" /> : <Icon name={on && n.status === 'playing' ? 'pause' : 'headphones'} size={18} />}{label}
  </button>;
}

/** Barra fija mientras suena el narrador: título, progreso, pausa, frase anterior/siguiente y cerrar. */
export function NarratorBar() {
  const n = useNarrator();
  if (n.status === 'idle') return null;
  return <div role="region" aria-label="Narrador" className="sheet fixed inset-x-3 bottom-[4.8rem] z-20 mx-auto max-w-md rounded-2xl border-2 border-[var(--edge)] bg-paper px-3 pb-2.5 pt-2 shadow-[var(--shadow-float)] md:bottom-6">
    <div className="flex items-center gap-1.5">
      <button aria-label="Frase anterior" className="grid size-10 place-items-center rounded-full hover:bg-surface" onClick={() => skip(-1)}><Icon name="rewind" size={18} /></button>
      <button aria-label={n.status === 'playing' ? 'Pausar' : 'Reproducir'} className="grid size-11 place-items-center rounded-full bg-pop text-pop-ink" onClick={toggle} disabled={n.status === 'loading' || n.status === 'error'}>
        {n.status === 'loading' ? <span className="spinner !size-4" aria-hidden="true" /> : <Icon name={n.status === 'playing' ? 'pause' : 'play'} size={20} />}</button>
      <button aria-label="Frase siguiente" className="grid size-10 place-items-center rounded-full hover:bg-surface" onClick={() => skip(1)}><Icon name="forward" size={18} /></button>
      <div className="min-w-0 flex-1 px-1">
        <p className="truncate text-[14px] font-semibold leading-tight">{n.title}</p>
        <p className={`truncate text-[12px] leading-tight ${n.status === 'error' ? 'text-danger' : 'text-muted'}`} aria-live="polite">{n.note || (n.status === 'paused' ? 'En pausa' : 'Narrador de Zarzu')}</p>
      </div>
      <button aria-label="Cerrar el narrador" className="grid size-10 place-items-center rounded-full hover:bg-surface" onClick={stop}><Icon name="close" size={18} /></button>
    </div>
    <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface"><i className="block h-full bg-pop transition-[width] duration-300" style={{ width: `${Math.round(n.progress * 100)}%` }} /></div>
  </div>;
}
