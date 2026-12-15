// Fondo de pantalla con un versículo: el del evangelio del domingo, el de hoy o uno de tus guardados.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Chip, Icon, Notice, Page, Section, Spinner } from '../components/ui.tsx';
import { bestSentence, drawWallpaper, guessDevice, sentencesOf, shareWallpaper, WALL_DESIGNS, WALL_SIZE, type WallDesign, type WallDevice } from '../lib/wallpaper.ts';
import { litDay } from '../lib/calendar.ts';
import { addDays, longDate, parse, today } from '../lib/dates.ts';
import { usePromise } from '../lib/app.ts';
import { dailyVerse, useStore } from '../lib/store.ts';
import { useGospel } from './Liturgy.tsx';

type Source = 'domingo' | 'hoy' | 'guardados' | 'este';
/** Fecha como en la pantalla de bloqueo: «Jueves, 11 de diciembre». */
const lockDate = () => { const t = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); return t[0].toUpperCase() + t.slice(1); };
const sundayOf = (d: string) => addDays(d, -parse(d).getDay());

export function WallpaperScreen() {
  const params = new URLSearchParams(location.search), given = params.get('text') ? { text: params.get('text')!, reference: params.get('ref') ?? '' } : null;
  const [source, setSource] = useState<Source>(given ? 'este' : 'domingo');
  const [design, setDesign] = useState<WallDesign>('noche'), [device, setDevice] = useState<WallDevice>(() => (params.get('formato') === 'historia' ? 'historia' : guessDevice()));
  const story = device === 'historia';
  const sunday = sundayOf(today()), gospel = useGospel(sunday), verse = usePromise(() => dailyVerse(), []);
  const saved = useStore((s) => s.favorites).filter((f) => f.kind === 'verse' && f.body);
  const sentences = useMemo(() => (gospel ? sentencesOf(gospel.text) : []), [gospel]);
  const [pick, setPick] = useState<string | null>(null), [fav, setFav] = useState(0), [msg, setMsg] = useState('');
  useEffect(() => { if (!pick && sentences.length) setPick(bestSentence(sentences)); }, [sentences, pick]);
  const chosen = source === 'este' ? given
    : source === 'domingo' ? (pick && gospel ? { text: pick, reference: gospel.reference } : null)
    : source === 'hoy' ? (verse.data ? { text: verse.data.text, reference: verse.data.ref } : null)
    : saved[fav] ? { text: saved[fav].body!, reference: saved[fav].title } : null;
  const litColor = litDay(today()).color;
  const canvas = useRef<HTMLCanvasElement>(null);
  const opts = chosen ? { device, design, text: chosen.text, reference: chosen.reference, litColor } : null;
  useEffect(() => { if (canvas.current && opts) void drawWallpaper(canvas.current, opts); }, [device, design, chosen?.text, chosen?.reference, litColor]); // eslint-disable-line
  const save = async () => { if (!opts) return; setMsg(''); const r = await shareWallpaper(opts).catch(() => null); setMsg(r === 'downloaded' ? 'Imagen guardada en descargas.' : r === null ? 'No se ha podido crear la imagen.' : r === 'shared' ? 'done' : ''); };
  const { w, h } = WALL_SIZE[device];
  return <Page wide title={story ? 'Versículo para historias' : 'Fondo de pantalla'} back="/biblia" subtitle={story ? 'Para Instagram, TikTok o el estado de WhatsApp' : 'Un versículo para tu pantalla de bloqueo'}>
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-12">
      <div className="lg:order-2 lg:sticky lg:top-6">
        <div className={`relative mx-auto overflow-hidden border-[7px] border-[#111] bg-[#111] shadow-[var(--shadow-float)] ${device === 'tablet' ? 'w-[min(80vw,21rem)] rounded-[1.6rem]' : 'w-[min(62vw,15.5rem)] rounded-[2.3rem]'}`} style={{ aspectRatio: `${w} / ${h}` }}>
          <canvas ref={canvas} className="block size-full" role="img" aria-label="Vista previa del fondo de pantalla" />
          {/* Así se verá el reloj de la pantalla de bloqueo (solo en la vista previa) */}
          {story ? <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3"><div className="flex gap-1"><span className="h-[3px] flex-1 rounded-full bg-white/90" /><span className="h-[3px] flex-1 rounded-full bg-white/35" /></div>
            <div className="mt-2 flex items-center gap-1.5"><span className="size-5 rounded-full border border-white/70 bg-white/25" /><span className="text-[10px] font-bold text-white">tu_cuenta</span></div></div>
          : <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 text-center ${design === 'papel' || (design === 'liturgico' && litColor === 'blanco') ? 'text-[#2a2214]/80' : 'text-white/90'}`} style={{ top: device === 'movil' ? '9%' : '12%' }}>
            <p className="text-[11px] font-semibold">{lockDate()}</p>
            <p className="font-[Archivo] text-[3.6rem] font-bold leading-none tracking-tight" style={{ fontStretch: '80%' }}>9:41</p>
          </div>}
          {device === 'movil' && <span aria-hidden="true" className="absolute left-1/2 top-2.5 size-3 -translate-x-1/2 rounded-full bg-black" />}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">{(['movil', 'tablet', 'historia'] as const).map((d) => <Chip key={d} active={device === d} onClick={() => setDevice(d)}>{d === 'movil' ? 'Fondo de móvil' : d === 'tablet' ? 'Fondo de tablet' : 'Historia'}</Chip>)}</div>
      </div>
      <div className="lg:order-1">
        <Section title="Versículo">
          <div className="flex flex-wrap gap-2">
            {given && <Chip active={source === 'este'} onClick={() => setSource('este')}>Este versículo</Chip>}
            <Chip active={source === 'domingo'} onClick={() => setSource('domingo')}>Evangelio del domingo</Chip>
            <Chip active={source === 'hoy'} onClick={() => setSource('hoy')}>Versículo de hoy</Chip>
            <Chip active={source === 'guardados'} onClick={() => setSource('guardados')}>Mis guardados</Chip>
          </div>
          {source === 'domingo' && (!gospel ? <Spinner /> : <>
            <p className="mt-4 text-[13.5px] text-muted">{gospel.reference} · evangelio del {longDate(sunday)}. Elige la frase que quieras:</p>
            <ul className="mt-2 space-y-2">{sentences.map((s) => <li key={s}><button onClick={() => setPick(s)} aria-pressed={pick === s} className={`press w-full rounded-2xl border-2 p-3.5 text-left ${pick === s ? 'border-[var(--edge)] bg-pop-soft' : 'border-line hover:bg-surface'}`}><span className="reading block text-[15.5px] leading-snug">{s}</span></button></li>)}</ul>
          </>)}
          {source === 'hoy' && (verse.data ? <p className="reading mt-4 rounded-2xl bg-surface p-4 text-[15.5px] leading-snug">{verse.data.text} <b className="font-sans text-[13px] text-gold">{verse.data.ref}</b></p> : <Spinner />)}
          {source === 'guardados' && (saved.length ? <ul className="mt-4 space-y-2">{saved.map((f, i) => <li key={f.id}><button onClick={() => setFav(i)} aria-pressed={fav === i} className={`press w-full rounded-2xl border-2 p-3.5 text-left ${fav === i ? 'border-[var(--edge)] bg-pop-soft' : 'border-line hover:bg-surface'}`}><span className="reading block text-[15.5px] leading-snug">{f.body}</span><span className="mt-1 block text-[13px] font-semibold text-gold">{f.title}</span></button></li>)}</ul>
            : <div className="mt-4"><Notice>Aún no tienes versículos guardados. Toca el corazón de un versículo para guardarlo.</Notice></div>)}
          {source === 'este' && given && <p className="reading mt-4 rounded-2xl bg-surface p-4 text-[15.5px] leading-snug">{given.text} <b className="font-sans text-[13px] text-gold">{given.reference}</b></p>}
        </Section>
        <Section title="Diseño"><div className="flex flex-wrap gap-2">{WALL_DESIGNS.map((d) => <Chip key={d.id} active={design === d.id} onClick={() => setDesign(d.id)}>{d.label}</Chip>)}</div>
          {design === 'liturgico' && <p className="mt-2 text-[13px] text-muted">Del color del tiempo litúrgico de hoy: cambia con el Adviento, la Navidad, la Cuaresma y la Pascua.</p>}</Section>
        <Button className="mt-8 w-full !min-h-14 text-[17px]" disabled={!opts} onClick={save}><Icon name={story ? 'share' : 'download'} size={20} />{story ? 'Compartir la historia' : 'Guardar el fondo'}</Button>
        {msg && msg !== 'done' && <p className="mt-2 text-[14px] text-muted" role="status">{msg}</p>}
        <div className="mt-5">{story ? <Notice><b>Para subirla:</b> pulsa «Compartir la historia» y elige Instagram, TikTok o WhatsApp. Si no aparecen, guarda la imagen y súbela desde la app.</Notice> : <Notice><b>Para ponerlo de fondo:</b> pulsa «Guardar el fondo» y guarda la imagen en tu galería. Luego ábrela y elige «Usar como fondo de pantalla» (en algunos móviles está en el menú de compartir o en «Más»).</Notice>}</div>
        <p className="mt-4 text-[13px] text-muted">Cada domingo hay un evangelio nuevo: vuelve aquí para estrenar fondo cada semana.</p>
      </div>
    </div>
  </Page>;
}
