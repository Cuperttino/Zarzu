/**
 * «Dios te habla»: como en los retiros, se saca una tarjeta al azar y se recibe un mensaje para rezarlo.
 * Una tarjeta al día; no se repite ninguna de las últimas treinta. No es adivinación: es una palabra para hoy.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FavoriteButton, Icon, Mark, ShareButton } from '../components/ui.tsx';
import { navigate } from '../lib/app.ts';
import { today } from '../lib/dates.ts';
import { getState, logActivity, setState, useStore } from '../lib/store.ts';
import { hash } from '../lib/verses.ts';
import { GOD_CARDS, GOD_PROMPTS, type GodCard } from '../data/godSpeaks.ts';

const cardById = (id?: string) => GOD_CARDS.find((c) => c.id === id);
/** Lo que identifica la tarjeta: la cita en que se inspira o el santo que lo dijo. */
export const cardLabel = (c: GodCard) => (c.kind === 's' ? c.who! : c.ref);
const bibleLink = (c: GodCard) => (c.book ? `/biblia/${c.book}/${c.c}?v=${c.v}` : null);

/** La tarjeta de hoy, si ya se ha sacado. */
export function useTodayCard(): GodCard | undefined {
  const d = today();
  return useStore((s) => cardById((s.godSpeaks ?? []).find((g) => g.day === d)?.id));
}

function drawCard(): GodCard {
  const d = today(), past = getState().godSpeaks ?? [];
  const existing = cardById(past.find((g) => g.day === d)?.id);
  if (existing) return existing;
  const recent = new Set(past.slice(0, 30).map((g) => g.id));
  const pool = GOD_CARDS.filter((c) => !recent.has(c.id));
  const pick = (pool.length ? pool : GOD_CARDS)[Math.floor(Math.random() * (pool.length || GOD_CARDS.length))];
  setState({ godSpeaks: [{ day: d, id: pick.id }, ...past].slice(0, 120) });
  return pick;
}

/** Copia la tarjeta en la entrada de hoy del diario (una sola vez) para seguir escribiendo debajo. */
function writeToJournal(card: GodCard) {
  const d = today(), j = { ...getState().journal }, prev = j[d]?.text ?? '';
  if (prev.includes(card.text)) return;
  const quote = `Dios te habla (${cardLabel(card)}): «${card.text}»\n\n`;
  j[d] = { text: (prev.trim() ? `${prev.trimEnd()}\n\n${quote}` : quote).slice(0, 20000), updated: new Date().toISOString() };
  setState({ journal: j });
}

/** Acceso desde Inicio. */
export function GodSpeaksEntry() {
  const card = useTodayCard();
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)} className="brut press rise group mt-4 flex w-full items-center justify-between gap-3 overflow-hidden rounded-2xl bg-paper py-4 pl-5 pr-3 text-left" style={{ animationDelay: '180ms' }}>
      <span className="min-w-0">
        <span className="display block text-[2.1rem]">Dios te habla</span>
        <span className="mt-1 block text-[14px] leading-snug text-muted">{card ? <>Tu palabra de hoy:<br /><b className="text-ink">{cardLabel(card)}</b></> : <>Saca tu tarjeta y escucha<br />lo que te dice hoy</>}</span>
      </span>
      <span aria-hidden="true" className="gs-mini relative h-[4.6rem] w-[4.4rem] shrink-0">
        <span className="gs-mini-card bg-blue" style={{ rotate: '-14deg', translate: '-10px 2px' }} />
        <span className="gs-mini-card bg-sun" style={{ rotate: '-2deg' }} />
        <span className="gs-mini-card grid place-items-center bg-pop" style={{ rotate: '11deg', translate: '9px -2px' }}><Mark className="h-5 w-auto text-[#111]" /></span>
      </span>
    </button>
    {open && createPortal(<GodSpeaksDialog onClose={() => {
      setOpen(false);
      // Se anota al cerrar, para que una insignia nueva no tape la tarjeta recién sacada.
      const c = cardById((getState().godSpeaks ?? []).find((g) => g.day === today())?.id);
      if (c) logActivity({ kind: 'prayer', ref: 'dios-te-habla', label: `Dios te habla: ${cardLabel(c)}` });
    }} />, document.body)}
  </>;
}

const FAN = [-12, -6, 0, 6, 12];

export function GodSpeaksDialog({ onClose }: { onClose: () => void }) {
  const already = useTodayCard();
  const [card, setCard] = useState<GodCard | undefined>(already);
  const [chosen, setChosen] = useState<number | null>(already ? 2 : null);
  const [flipped, setFlipped] = useState(!!already);
  const textRef = useRef<HTMLDivElement>(null);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  useEffect(() => { if (flipped) textRef.current?.focus({ preventScroll: true }); }, [flipped]);

  const pick = (i: number) => {
    if (chosen !== null) return;
    navigator.vibrate?.(12);
    setCard(drawCard()); setChosen(i);
    setTimeout(() => { setFlipped(true); navigator.vibrate?.([10, 40, 18]); }, reduced ? 0 : 620);
  };

  const prompt = GOD_PROMPTS[hash(today()) % GOD_PROMPTS.length];
  const size = !card ? '' : card.text.length > 230 ? 'text-[1.08rem]' : card.text.length > 150 ? 'text-[1.25rem]' : card.text.length > 90 ? 'text-[1.45rem]' : card.text.length > 55 ? 'text-[1.75rem]' : 'text-[2.15rem]';

  return <div role="dialog" aria-modal="true" aria-label="Dios te habla" className="gs-room grain fixed inset-0 z-50 flex flex-col overflow-y-auto text-white">
    <div className="safe-t mx-auto flex w-full max-w-xl items-center justify-between px-4">
      <span className="sticker slap rounded-full !border-white bg-sun px-3 py-1 text-[14px] font-black text-[#111] !shadow-none">Dios te habla</span>
      <button aria-label="Cerrar" className="grid size-11 place-items-center rounded-full hover:bg-white/10" onClick={onClose}><Icon name="close" /></button>
    </div>

    <div className="mx-auto w-full max-w-xl px-6 text-center">
      <p className={`mt-6 text-[15.5px] leading-relaxed text-white/75 transition-opacity duration-500 ${chosen !== null ? 'opacity-0' : ''}`} aria-hidden={chosen !== null}>Respira. Haz un momento de silencio.<br />Cuando quieras, saca tu tarjeta.</p>
    </div>

    <div className={`gs-stage relative mx-auto w-full max-w-xl ${flipped ? 'is-open' : ''}`}>
      {FAN.map((deg, i) => {
        const me = chosen === i, gone = chosen !== null && !me;
        return <button key={i} type="button" disabled={chosen !== null} onClick={() => pick(i)} aria-label={chosen === null ? `Sacar la tarjeta ${i + 1}` : undefined} aria-hidden={gone || undefined} tabIndex={gone ? -1 : undefined}
          className={`gs-card ${me ? 'is-chosen' : ''} ${gone ? 'is-gone' : ''} ${chosen === null ? 'is-idle' : ''}`}
          style={{ '--fan': `${deg}deg`, '--i': i, '--off': `${(i - 2) * 16}px` } as React.CSSProperties}>
          <span className={`gs-flip ${me && flipped ? 'is-flipped' : ''}`}>
            <span className="gs-face gs-back" aria-hidden="true"><Mark className="h-14 w-auto text-[#111]" /><span className="display mt-3 text-[1.5rem] text-[#111]">Zarzu</span></span>
            <span className="gs-face gs-front" aria-hidden="true">{me && card && <>
              <span className="text-[12.5px] font-bold text-[#6b6b6b]">{card.kind === 's' ? 'Te dice un santo' : 'Dios te dice'}</span>
              <span className={`gs-text scripture mt-3 block flex-1 overflow-y-auto text-left leading-[1.3] text-[#111] ${size}`}>{card.kind === 's' ? `«${card.text}»` : card.text}</span>
              <span className="mt-2 block text-left text-[11.5px] font-semibold leading-tight text-[#6b6b6b]">{card.kind === 's' ? card.ref : 'Inspirado en'}</span>
              <span className="display block text-left text-[1.5rem] text-[#111]">{cardLabel(card)}</span>
            </>}</span>
          </span>
        </button>;
      })}
    </div>

    {flipped && card && <div ref={textRef} tabIndex={-1} aria-live="polite" className="gs-after mx-auto w-full max-w-xl px-6 pb-10 outline-none">
      <span className="sr-only">{card.text}. {card.kind === 's' ? `${card.who}, ${card.ref}` : `Inspirado en ${card.ref}`}</span>
      <p className="scripture text-center text-[1.2rem] italic leading-snug text-white/90">{prompt}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button onClick={() => { writeToJournal(card); onClose(); navigate('/perfil/diario?escribir=1'); }} className="press inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#111] bg-pop px-4 text-[16px] font-extrabold text-[#111] shadow-[3px_3px_0_#fff]"><Icon name="pen" size={17} />Escribirlo en mi diario</button>
        <span className="flex rounded-xl bg-white/10 text-white"><FavoriteButton fav={{ kind: 'quote', id: card.id, title: cardLabel(card), body: card.text, ...(bibleLink(card) ? { link: bibleLink(card)! } : {}) }} className="hover:!bg-white/15" /><ShareButton text={card.text} reference={cardLabel(card)} kicker="Dios te habla" className="hover:!bg-white/15" /></span>
      </div>
      {bibleLink(card) && <button onClick={() => { onClose(); navigate(bibleLink(card)!); }} className="mx-auto mt-3 block min-h-10 text-[14.5px] font-bold text-white/80 underline decoration-pop decoration-2 underline-offset-4">Leer el pasaje en la Biblia</button>}
      <p className="mx-auto mt-6 max-w-sm text-center text-[13px] leading-relaxed text-white/55">No es adivinar el futuro: es una palabra para que la reces hoy. Mañana tendrás otra tarjeta.</p>
    </div>}
  </div>;
}
