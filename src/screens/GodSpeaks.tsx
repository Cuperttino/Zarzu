/**
 * «Dios te habla»: como en los retiros, se saca una tarjeta al azar y se recibe un mensaje para rezarlo.
 * Una tarjeta al día; no se repite ninguna de las últimas treinta. No es adivinación: es una palabra para hoy.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ThemeTools, FavoriteButton, Icon, ShareButton, useTitle } from '../components/ui.tsx';
import { RoseCut } from '../components/Rose.tsx';
import { goBack, navigate } from '../lib/app.ts';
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

/** Pantalla propia: así se llega desde cualquier sitio y el botón de volver del móvil la cierra. */
export function GodSpeaksScreen() {
  // Se anota al salir, para que una insignia nueva no tape la tarjeta recién sacada.
  useEffect(() => () => {
    const c = cardById((getState().godSpeaks ?? []).find((g) => g.day === today())?.id);
    if (c) logActivity({ kind: 'prayer', ref: 'dios-te-habla', label: `Dios te habla: ${cardLabel(c)}` });
  }, []);
  useTitle('Dios te habla');
  return createPortal(<GodSpeaksDialog onClose={(to) => (to ? navigate(to, true) : goBack('/'))} />, document.body);
}

const FAN = [-12, -6, 0, 6, 12];

export function GodSpeaksDialog({ onClose }: { onClose: (to?: string) => void }) {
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
  const size = !card ? '' : card.text.length > 230 ? 'text-[1rem]' : card.text.length > 150 ? 'text-[1.15rem]' : card.text.length > 90 ? 'text-[1.35rem]' : card.text.length > 55 ? 'text-[1.6rem]' : 'text-[1.95rem]';

  return <div role="dialog" aria-modal="true" aria-label="Dios te habla" className="gs-room fixed inset-0 z-50 flex flex-col overflow-y-auto text-on-deep">
    <div className="safe-t mx-auto flex w-full max-w-xl items-center justify-between px-4">
      <h1 className="display text-[1.3rem]">Dios te habla</h1>
      <span className="ml-auto flex"><ThemeTools /></span>
      <button aria-label="Cerrar" className="grid size-11 place-items-center rounded-full hover:bg-white/10" onClick={() => onClose()}><Icon name="close" /></button>
    </div>

    <div className="mx-auto w-full max-w-xl px-6 text-center">
      <p className={`mt-6 text-[15.5px] leading-relaxed text-on-deep-2 transition-opacity duration-500 ${chosen !== null ? 'opacity-0' : ''}`} aria-hidden={chosen !== null}>Respira. Haz un momento de silencio.<br />Cuando quieras, saca tu tarjeta.</p>
    </div>

    <div className={`gs-stage relative mx-auto w-full max-w-xl ${flipped ? 'is-open' : ''}`}>
      {FAN.map((deg, i) => {
        const me = chosen === i, gone = chosen !== null && !me;
        return <button key={i} type="button" disabled={chosen !== null} onClick={() => pick(i)} aria-label={chosen === null ? `Sacar la tarjeta ${i + 1}` : undefined} aria-hidden={gone || undefined} tabIndex={gone ? -1 : undefined}
          className={`gs-card ${me ? 'is-chosen' : ''} ${gone ? 'is-gone' : ''} ${chosen === null ? 'is-idle' : ''}`}
          style={{ '--fan': `${deg}deg`, '--i': i, '--off': `${(i - 2) * 16}px` } as React.CSSProperties}>
          <span className={`gs-flip ${me && flipped ? 'is-flipped' : ''}`}>
            <span className="gs-face gs-back" aria-hidden="true"><RoseCut className="w-[72%] text-tinta" /></span>
            <span className="gs-face gs-front" aria-hidden="true">{me && card && <>
              <span className="text-[12.5px] font-bold text-[#7d5e64]">{card.kind === 's' ? 'Te dice un santo' : 'Dios te dice'}</span>
              <span className={`gs-text scripture mt-3 block flex-1 overflow-y-auto text-left leading-[1.3] text-tinta ${size}`}>{card.kind === 's' ? `«${card.text}»` : card.text}</span>
              <span className="mt-2 block text-left text-[11.5px] font-semibold leading-tight text-[#7d5e64]">{card.kind === 's' ? card.ref : 'Inspirado en'}</span>
              <span className="display block text-left text-[1.1rem] leading-tight text-tinta">{cardLabel(card)}</span>
            </>}</span>
          </span>
        </button>;
      })}
    </div>

    {flipped && card && <div ref={textRef} tabIndex={-1} aria-live="polite" className="gs-after mx-auto w-full max-w-xl px-6 pb-10 outline-none">
      <span className="sr-only">{card.text}. {card.kind === 's' ? `${card.who}, ${card.ref}` : `Inspirado en ${card.ref}`}</span>
      <p className="scripture text-center text-[1.2rem] italic leading-snug text-white/90">{prompt}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button onClick={() => { writeToJournal(card); onClose('/perfil/diario?escribir=1'); }} className="press inline-flex min-h-[3.25rem] items-center gap-2 rounded-full bg-pop px-5 text-[16px] font-bold text-tinta"><Icon name="pen" size={17} />Escribirlo en mi diario</button>
        <span className="flex rounded-full bg-white/10 p-1 text-white"><FavoriteButton fav={{ kind: 'quote', id: card.id, title: cardLabel(card), body: card.text, ...(bibleLink(card) ? { link: bibleLink(card)! } : {}) }} className="hover:!bg-white/15" /><ShareButton text={card.text} reference={cardLabel(card)} kicker="Dios te habla" className="hover:!bg-white/15" /></span>
      </div>
      {bibleLink(card) && <button onClick={() => { onClose(bibleLink(card)!); }} className="mx-auto mt-3 block min-h-10 text-[14.5px] font-bold text-white/80 underline underline-offset-4">Leer el pasaje en la Biblia</button>}
      <p className="mx-auto mt-6 max-w-sm text-center text-[13px] leading-relaxed text-white/55">No es adivinar el futuro: es una palabra para que la reces hoy. Mañana tendrás otra tarjeta.</p>
    </div>}
  </div>;
}
