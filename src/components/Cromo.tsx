// Un cromo del álbum de santos, en pequeño (el álbum) y en grande (al abrir el sobre o tocarlo).
import { useEffect, useState, type CSSProperties } from 'react';
import { Icon, Mark } from './ui.tsx';
import { cromo } from '../data/cromos.ts';
import { anchura, foto, fotoGuardada } from '../lib/album.ts';

/** La foto entera, sin cortar cabezas, sobre la misma foto difuminada. Mientras llega (o sin conexión), el dibujo de un santo. */
function Foto({ id, w, cover }: { id: string; w: number; cover?: boolean }) {
  const c = cromo(id)!, [src, setSrc] = useState<string | null>(() => fotoGuardada(id)), [ok, setOk] = useState(false), [bad, setBad] = useState(false);
  useEffect(() => { if (src) return; let live = true; void foto(c).then((u) => live && setSrc(u)); return () => { live = false; }; }, [id]); // eslint-disable-line
  return <span className="cromo-foto"><Icon name="saint" size={cover ? 40 : 92} className="opacity-60" />
    {src && !bad && <span className={`absolute inset-0 transition-opacity duration-500 ${ok ? '' : 'opacity-0'}`}>
      {!cover && <img src={anchura(src, w)} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-110 object-cover blur-lg brightness-90" />}
      <img src={anchura(src, w)} alt={cover ? '' : c.name} loading={cover ? 'lazy' : 'eager'} decoding="async" onLoad={() => setOk(true)} onError={() => setBad(true)} className={`relative size-full ${cover ? 'object-cover object-[50%_18%]' : 'object-contain'}`} /></span>}
  </span>;
}
const colors = (id: string): CSSProperties => { const c = cromo(id)!; return { '--c1': c.set.c[0], '--c2': c.set.c[1] } as CSSProperties; };

export function CromoFull({ id }: { id: string }) {
  const c = cromo(id)!, gold = c.set.id === 'oro';
  return <article className={`cromo cromo-full ${gold ? 'cromo-oro' : ''}`} style={colors(id)}>
    <div className="cromo-in"><p className="flex items-center justify-between text-[12px] font-semibold"><span className="tabular">N.º {c.n}</span><span className="flex items-center gap-1.5"><Icon name={c.set.icon} size={15} />{c.set.title}</span></p>
      <Foto id={id} w={960} />
      <h3 className="display mt-3 text-[1.12rem] !leading-[1.12]">{c.name}</h3>
      <p className="mt-1.5 text-[12.5px] font-medium opacity-75">{c.when}. {c.feast}</p>
      <p className="mt-2 text-[14px] leading-[1.4]">{c.text}</p></div>
    {gold && <i aria-hidden="true" className="cromo-brillo" />}
  </article>;
}
export function CromoBack({ gold }: { gold?: boolean }) {
  return <div className={`cromo cromo-full cromo-dorso ${gold ? 'cromo-oro' : ''}`} style={{ '--c1': gold ? '#f0c04a' : 'var(--deep-2)', '--c2': gold ? '#9a6206' : 'var(--deep)' } as CSSProperties}><Mark tone="deep" className="h-32 w-auto" /></div>;
}
/** Sin `got` se ve el hueco con su número. */
export function CromoMini({ id, got, onClick }: { id: string; got: boolean; onClick: () => void }) {
  const c = cromo(id)!, Tag = got ? 'button' : 'span';
  return <Tag onClick={got ? onClick : undefined} aria-label={got ? c.name : `Cromo ${c.n}, te falta`} role={got ? undefined : 'img'} className={`cromo cromo-mini ${got ? 'press' : 'cromo-hueco'} ${c.set.id === 'oro' && got ? 'cromo-oro' : ''}`} style={colors(id)}>
    <span className="cromo-in">{got ? <Foto id={id} w={330} cover /> : <span className="display grid h-full place-items-center text-[1.05rem] opacity-70">{c.n}</span>}{got && <span className="cromo-nombre">{c.name}</span>}</span>
  </Tag>;
}
