// Abrir un sobre: se toca, se levanta la solapa, sale el cromo del revés y se da la vuelta.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon } from './ui.tsx';
import { CromoBack, CromoFull } from './Cromo.tsx';
import { navigate, repaint } from '../lib/app.ts';
import { abrir, tengo, TOTAL } from '../lib/album.ts';
import { misSobres, type Sobre } from '../lib/hora.ts';
import { reduced } from '../lib/motion.ts';
import { getState } from '../lib/store.ts';

export function SobreDialog({ sobre, onClose }: { sobre: Sobre; onClose: () => void }) {
  const [s, setS] = useState(sobre), [got, setGot] = useState<string | null>(null), [stage, setStage] = useState<'cerrado' | 'abre' | 'cromo'>('cerrado'), btn = useRef<HTMLButtonElement>(null), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { btn.current?.focus({ preventScroll: true }); document.body.style.overflow = 'hidden'; const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); document.body.style.overflow = ''; clearTimeout(t.current); repaint(); }; }, []); // eslint-disable-line
  const open = () => { if (stage !== 'cerrado') return; const id = abrir(s); if (!id) { onClose(); return; } setGot(id); if (reduced()) { setStage('cromo'); return; } setStage('abre'); t.current = setTimeout(() => setStage('cromo'), 1050); };
  const n = tengo(getState().album).size, next = stage === 'cromo' && n < TOTAL ? misSobres()[0] : undefined;
  return createPortal(<div role="dialog" aria-modal="true" aria-label={s.gold ? 'Sobre dorado' : 'Sobre de la Hora Zarzu'} className="fade-in fixed inset-0 z-[60] overflow-y-auto bg-deep text-on-deep">
    <div className="safe-t mx-auto flex min-h-full w-full max-w-md flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <div className="flex min-h-12 items-center justify-end"><button aria-label="Cerrar" onClick={onClose} className="press -mr-3 grid size-11 place-items-center rounded-full"><Icon name="close" size={22} /></button></div>
      {stage !== 'cromo' ? <div className="flex flex-1 flex-col items-center justify-center pb-10 text-center">
        <div className={`transition-opacity duration-200 ${stage === 'abre' ? 'opacity-0' : ''}`}><h2 className="display text-[1.55rem]">{s.gold ? '¡Habéis llegado todos!' : 'Tu sobre'}</h2><p className="mt-2 text-[15px] text-on-deep-2">De la Hora Zarzu de {s.group}</p></div>
        <button ref={btn} onClick={open} aria-label="Abrir el sobre" className={`sobre mt-24 ${stage === 'abre' ? 'sobre-abre' : ''} ${s.gold ? 'sobre-oro' : ''}`}><span className="sobre-fondo" /><span className="sobre-cromo"><CromoBack gold={s.gold} /></span><span className="sobre-frente" /><span className="sobre-solapa" /><span className="sobre-lacre"><Icon name="cross" size={26} /></span></button>
        <p className={`mt-12 text-[16px] font-semibold transition-opacity duration-200 ${stage === 'abre' ? 'opacity-0' : ''}`}>Toca el sobre para abrirlo</p>
      </div> : got && <div className="flex flex-1 flex-col items-center justify-center text-center">
        <p className="rise mb-4 inline-flex min-h-9 items-center rounded-full bg-pop px-4 text-[15px] font-bold text-tinta" role="status">{n >= TOTAL ? '¡Álbum completo!' : '¡Uno más para tu álbum!'}</p>
        <div className="cromo-vuelta"><CromoFull id={got} /></div>
        <p className="mt-5 text-[14.5px] text-on-deep-2">Tienes {n} de {TOTAL}</p>
        <div className="mt-5 grid w-full gap-2.5">{next ? <Button className="feature-btn" onClick={() => { setS(next); setGot(null); setStage('cerrado'); }}>{next.gold ? 'Abrir el sobre dorado' : 'Abrir el siguiente'}</Button>
          : <Button className="feature-btn" onClick={() => { onClose(); navigate('/perfil/album'); }}>Ver mi álbum</Button>}
          <button onClick={onClose} className="min-h-11 text-[15px] font-semibold text-on-deep-2">Cerrar</button></div>
      </div>}
    </div>
  </div>, document.body);
}
