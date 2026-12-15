// Pasaporte de iglesias: un libro que se hojea, con un sello por cada iglesia en la que dices que has estado.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon, Link, Notice, Page } from '../components/ui.tsx';
import { Sello } from '../components/Sello.tsx';
import { addVisit, PER_PAGE, removeVisit, stampDate, stampedOn, stampLook, visitsOf } from '../lib/pasaporte.ts';
import { addDays, longDate, today, type ISODate } from '../lib/dates.ts';
import { navigate } from '../lib/app.ts';
import { useStore, type Visit } from '../lib/store.ts';

type PageDef = { kind: 'cover' } | { kind: 'holder' } | { kind: 'stamps'; n: number; visits: Visit[] } | { kind: 'back' };

function buildPages(visits: Visit[]): PageDef[] {
  const stampPages: PageDef[] = [];
  for (let i = 0; i < visits.length; i += PER_PAGE) stampPages.push({ kind: 'stamps', n: stampPages.length + 1, visits: visits.slice(i, i + PER_PAGE) });
  if (!stampPages.length || visits.length % PER_PAGE === 0) stampPages.push({ kind: 'stamps', n: stampPages.length + 1, visits: [] });
  return [{ kind: 'cover' }, { kind: 'holder' }, ...stampPages, { kind: 'back' }];
}

// ---------- Páginas ----------
/** Emblema del pasaporte (la llama de Zarzu), siempre igual aunque cambie el tema de la app. */
const Mark = ({ className = '' }: { className?: string }) => <svg viewBox="100 66 312 374" fill="currentColor" aria-hidden="true" className={className}><path d="M262 76c14 66 -30 92 -58 130 -12 -14 -18 -32 -18 -50 -40 36 -66 84 -66 138 0 86 62 142 136 142s136-58 136-142c0-92-72-150-130-218Z" /></svg>;
function Cover({ name }: { name: string }) {
  return <div className="pp-cover absolute inset-0 flex flex-col items-center justify-between rounded-[10px_16px_16px_10px] px-6 py-9 text-center">
    <div className="pp-foil text-[11px] font-bold tracking-[.32em]">ZARZU</div>
    <div className="flex flex-col items-center">
      <div className="pp-emblem grid size-28 place-items-center rounded-full"><Mark className="pp-foil-fill h-14 w-auto" /></div>
      <div className="pp-foil display mt-6 text-[2.5rem] leading-none tracking-[.04em]">PASAPORTE</div>
      <div className="pp-foil mt-2 text-[12.5px] font-bold tracking-[.38em]">DEL PEREGRINO</div>
    </div>
    <div className="pp-foil text-[10.5px] font-semibold tracking-[.28em]">{name ? name.toUpperCase() : 'IGLESIAS VISITADAS'}</div>
  </div>;
}
function Back() {
  return <div className="pp-cover absolute inset-0 flex flex-col items-center justify-end rounded-[16px_10px_10px_16px] px-6 py-9 text-center">
    <Mark className="pp-foil-fill h-8 w-auto opacity-80" />
    <p className="pp-foil mt-3 text-[10.5px] font-semibold tracking-[.26em]">SIGUE PEREGRINANDO</p>
  </div>;
}
function Paper({ children, n, label }: { children: ReactNode; n?: number; label: string }) {
  return <div className="pp-paper absolute inset-0 flex flex-col overflow-hidden rounded-[6px_14px_14px_6px] px-4 pb-3 pt-4">
    <div className="flex items-center justify-between text-[9.5px] font-bold tracking-[.22em] text-[#8a7a5a]"><span>{label}</span>{n !== undefined && <span>{String(n).padStart(2, '0')}</span>}</div>
    <div className="relative min-h-0 flex-1">{children}</div>
  </div>;
}
function Holder({ name, visits }: { name: string; visits: Visit[] }) {
  const churches = new Set(visits.map((v) => v.church.id)).size, towns = new Set(visits.map((v) => v.church.town).filter(Boolean)).size;
  const row = (k: string, v: string) => <div className="border-b border-[#d9ccad] py-2"><p className="text-[9px] font-bold tracking-[.2em] text-[#8a7a5a]">{k}</p><p className="mt-0.5 text-[15px] font-semibold text-[#2b2416]">{v}</p></div>;
  const mrz = `P<ZRZ<${(name || 'PEREGRINO').toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '<')}`.padEnd(36, '<').slice(0, 36);
  return <Paper label="TITULAR">
    <div className="flex h-full flex-col">
      <div className="mt-3 flex items-center gap-3">
        <div className="grid size-16 shrink-0 place-items-center rounded-xl border-2 border-[#c9b98f] bg-[#f3e8cc]"><Mark className="h-8 w-auto text-[#a35a00]" /></div>
        <div><p className="text-[9px] font-bold tracking-[.2em] text-[#8a7a5a]">NOMBRE</p><p className="display text-[1.7rem] leading-none text-[#2b2416]">{name || 'Peregrino'}</p></div>
      </div>
      <div className="mt-3">
        {row('SELLOS', String(visits.length))}
        {row('IGLESIAS DISTINTAS', String(churches))}
        {row('LUGARES', String(towns))}
        {row('PRIMER SELLO', visits[0] ? longDate(visits[0].date) : '—')}
        {row('ÚLTIMO SELLO', visits.length ? longDate(visits[visits.length - 1].date) : '—')}
      </div>
      <p className="mt-auto overflow-hidden whitespace-nowrap font-mono text-[10px] leading-snug text-[#6b5d3f]">{mrz}<br />{`ZARZU<<${String(visits.length).padStart(3, '0')}`.padEnd(36, '<')}</p>
    </div>
  </Paper>;
}
/** Posición de cada sello en la página: un poco desordenados, como en un pasaporte de verdad. */
const SLOT = [{ x: -4, y: 2 }, { x: 5, y: -3 }, { x: 3, y: 4 }, { x: -5, y: -2 }];
export function StampsPage({ n, visits, onOpen, hideId, size }: { n: number; visits: Visit[]; onOpen?: (v: Visit) => void; hideId?: string; size: number }) {
  return <Paper n={n + 2} label="VISADOS">
    <Mark className="pointer-events-none absolute left-1/2 top-1/2 h-36 w-auto -translate-x-1/2 -translate-y-1/2 text-[#f2e9d2] opacity-50" />
    <div className="relative grid h-full grid-cols-2 grid-rows-2 place-items-center">
      {Array.from({ length: PER_PAGE }, (_, k) => {
        const v = visits[k];
        return <div key={k} data-slot={k} className="relative grid size-full place-items-center">
          {v ? (v.id === hideId ? null : onOpen
            ? <button onClick={() => onOpen(v)} aria-label={`${v.church.name}, ${stampDate(v.date)}`} className="press rounded-full" style={{ transform: `translate(${SLOT[k].x}px, ${SLOT[k].y}px)` }}><Sello visit={v} size={size} /></button>
            : <Sello visit={v} size={size} style={{ translate: `${SLOT[k].x}px ${SLOT[k].y}px` }} />)
            : <span className="grid size-[70%] place-items-center rounded-full border-[1.5px] border-dashed border-[#d6c7a3] text-[9px] font-bold tracking-[.2em] text-[#c3b28a]">LIBRE</span>}
        </div>;
      })}
    </div>
  </Paper>;
}

// ---------- El libro ----------
const TURN = 700;
function Book({ pages, name, visits, onOpen, start = 0 }: { pages: PageDef[]; name: string; visits: Visit[]; onOpen: (v: Visit) => void; start?: number }) {
  const [i, setI] = useState(() => Math.min(start, pages.length - 1)), [flip, setFlip] = useState<{ from: number; to: number } | null>(null);
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(320), touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { if (i > pages.length - 1) setI(pages.length - 1); }, [pages.length, i]);
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = (to: number) => {
    if (flip || to < 0 || to > pages.length - 1 || to === i) return;
    if (reduced) { setI(to); return; }
    setFlip({ from: i, to }); setTimeout(() => { setI(to); setFlip(null); }, TURN);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const render = (p: number) => {
    const d = pages[p];
    if (!d) return null;
    if (d.kind === 'cover') return <Cover name={name} />;
    if (d.kind === 'back') return <Back />;
    if (d.kind === 'holder') return <Holder name={name} visits={visits} />;
    return <StampsPage n={d.n} visits={d.visits} onOpen={onOpen} size={Math.round(w * 0.4)} />;
  };
  const fwd = flip ? flip.to > flip.from : false;
  const under = flip ? (fwd ? flip.to : flip.from) : i, leaf = flip ? (fwd ? flip.from : flip.to) : null;
  const leafBack = leaf === 0 ? 'pp-endpaper' : 'pp-paper-back';
  const label = (p: number) => { const d = pages[p]; return d.kind === 'cover' ? 'Portada' : d.kind === 'back' ? 'Contraportada' : d.kind === 'holder' ? 'Titular' : `Visados ${d.n}`; };
  return <div className="flex flex-col items-center">
    <div ref={box} className={`pp-book relative aspect-[0.7] w-[min(80vw,23rem)] select-none lg:w-[26rem] ${flip ? 'pp-flipping' : ''}`} aria-roledescription="libro" aria-label={`Pasaporte, ${label(i)}, página ${i + 1} de ${pages.length}`}
      onPointerDown={(e) => { touch.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => { const t = touch.current; touch.current = null; if (!t) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? i + 1 : i - 1); }}
      style={{ touchAction: 'pan-y' }}>
      <div className={`pp-stack ${pages[under]?.kind === 'cover' || pages[under]?.kind === 'back' ? 'pp-stack-closed' : ''}`} aria-hidden="true" />
      <div className="absolute inset-0">{render(under)}</div>
      {leaf !== null && <div className={`pp-leaf ${fwd ? 'pp-turn-fwd' : 'pp-turn-back'}`} style={{ animationDuration: `${TURN}ms` }}>
        <div className="pp-face pp-face-front">{render(leaf)}<div className="pp-shade" /></div>
        <div className={`pp-face pp-face-back ${leafBack}`}><div className="pp-shade" /></div>
      </div>}
    </div>
    <div className="mt-6 flex items-center gap-4">
      <button onClick={() => go(i - 1)} disabled={i === 0 || !!flip} aria-label="Página anterior" className="press grid size-12 place-items-center rounded-full border-2 border-[var(--edge)] bg-paper disabled:opacity-30"><Icon name="back" size={20} /></button>
      <div className="flex gap-1.5" aria-hidden="true">{pages.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === (flip ? flip.to : i) ? 'w-5 bg-ink' : 'w-1.5 bg-line'}`} />)}</div>
      <button onClick={() => go(i + 1)} disabled={i === pages.length - 1 || !!flip} aria-label="Página siguiente" className="press grid size-12 place-items-center rounded-full border-2 border-[var(--edge)] bg-pop text-[#111] disabled:opacity-30"><Icon name="back" size={20} className="rotate-180" /></button>
    </div>
    <p className="mt-2 text-[13px] text-muted">{i === 0 ? 'Desliza o pulsa la flecha para abrirlo' : `${label(i)} · ${i + 1} de ${pages.length}`}</p>
  </div>;
}

// ---------- Ficha de un sello ----------
function StampSheet({ v, all, onClose }: { v: Visit; all: Visit[]; onClose: () => void }) {
  const [ask, setAsk] = useState(false);
  const same = all.filter((x) => x.church.id === v.church.id);
  return createPortal(<div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-[3px] md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={v.church.name} onClick={onClose}>
    <div className="sheet w-full max-w-md rounded-t-3xl bg-paper p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
      <div className="grid place-items-center rounded-2xl bg-[#fbf4e2] py-5"><Sello visit={v} size={170} /></div>
      <h2 className="mt-5 text-[1.3rem] font-semibold leading-tight">{v.church.name}</h2>
      <p className="mt-1 text-[14px] text-muted">{[v.church.address, v.church.town].filter(Boolean).join(', ')}</p>
      <p className="mt-3 text-[15px]">Sellado el <b className="font-semibold">{longDate(v.date)}</b>.{same.length > 1 && <> Has sellado esta iglesia <b className="font-semibold">{same.length} veces</b>.</>}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${v.church.lat},${v.church.lon}`} target="_blank" rel="noopener"><Button kind="ghost"><Icon name="route" size={18} />Cómo llegar</Button></a>
        {!ask ? <Button kind="ghost" onClick={() => setAsk(true)}><Icon name="trash" size={18} />Quitar sello</Button>
          : <Button onClick={() => { removeVisit(v.id); onClose(); }}>Sí, quitar este sello</Button>}
      </div>
      <button onClick={onClose} className="press mt-4 w-full rounded-xl py-3 text-[15px] font-semibold text-muted">Cerrar</button>
    </div>
  </div>, document.body);
}

// ---------- Pantalla ----------
export function PassportScreen() {
  const p = useStore((s) => s.pasaporte), name = useStore((s) => s.name);
  const visits = useMemo(() => visitsOf(p ?? {}), [p]), pages = useMemo(() => buildPages(visits), [visits]);
  const [open, setOpen] = useState<Visit | null>(null);
  const startAt = Number(new URLSearchParams(location.search).get('p') ?? 0);
  return <Page title="Pasaporte" back="/perfil" subtitle="Las iglesias en las que has estado, sello a sello">
    <div className="mt-2"><Book pages={pages} name={name} visits={visits} onOpen={setOpen} start={startAt} /></div>
    {!visits.length && <div className="mx-auto mt-8 max-w-md"><Notice><b>Aún no tienes sellos.</b> Busca una iglesia en el radar y, cuando hayas estado, pulsa «Sellar pasaporte» en su ficha.</Notice></div>}
    <div className="mx-auto mt-8 max-w-md">
      <Link to="/descubrir/misas" className="brut press flex items-center gap-3 rounded-2xl bg-pop-soft p-4">
        <Icon name="stamp" size={24} className="text-gold" /><span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold">Sellar una iglesia</b><span className="text-[13px] text-muted">Búscala en el radar y abre su ficha</span></span><Icon name="chevron" size={16} />
      </Link>
      <p className="mt-4 text-[13px] leading-relaxed text-muted">El pasaporte solo se sella cuando tú dices que has estado en una iglesia: no usa tu ubicación. Se guarda en tu cuenta y se sincroniza entre tus dispositivos.</p>
    </div>
    {open && <StampSheet v={open} all={visits} onClose={() => setOpen(null)} />}
  </Page>;
}

// ---------- Sellar: confirmación y ceremonia ----------
let audio: AudioContext | null = null;
function unlockAudio() { try { audio ??= new AudioContext(); if (audio.state === 'suspended') void audio.resume(); } catch { audio = null; } }
/** Golpe seco del sello sobre el papel, sintetizado (no hace falta ningún archivo de sonido). */
function thud() {
  const c = audio; if (!c) return;
  const t = c.currentTime, out = c.createGain(); out.gain.value = .55; out.connect(c.destination);
  const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + .12);
  g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(out); o.start(t); o.stop(t + .18);
  const len = Math.floor(c.sampleRate * .09), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 3);
  const n = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain(); n.buffer = buf; f.type = 'lowpass'; f.frequency.value = 900; ng.gain.value = .5;
  n.connect(f).connect(ng).connect(out); n.start(t);
}
/** Vibración: en Android con vibrate; en iPhone (iOS 18 o posterior) con el truco del interruptor nativo. */
function haptic() {
  try { if (navigator.vibrate) { navigator.vibrate(26); return; } } catch {}
  try { const l = document.getElementById('pp-haptic') as HTMLLabelElement | null; l?.click(); } catch {}
}

function RubberStamp({ ink }: { ink: string }) {
  return <svg viewBox="0 0 140 170" className="block h-full w-full" aria-hidden="true">
    <defs>
      <linearGradient id="pp-wood" x1="0" x2="1"><stop offset="0" stopColor="#6e4423" /><stop offset=".45" stopColor="#b47a45" /><stop offset=".7" stopColor="#9a6233" /><stop offset="1" stopColor="#5a361a" /></linearGradient>
      <radialGradient id="pp-knob" cx=".38" cy=".32" r=".75"><stop offset="0" stopColor="#d9a26a" /><stop offset=".55" stopColor="#9a6233" /><stop offset="1" stopColor="#4d2d14" /></radialGradient>
      <linearGradient id="pp-metal" x1="0" x2="1"><stop offset="0" stopColor="#6b6b6b" /><stop offset=".4" stopColor="#e8e8e8" /><stop offset=".7" stopColor="#a9a9a9" /><stop offset="1" stopColor="#555" /></linearGradient>
    </defs>
    <ellipse cx="70" cy="30" rx="27" ry="25" fill="url(#pp-knob)" />
    <path d="M58 50 Q 70 58 82 50 L 80 92 L 60 92 Z" fill="url(#pp-wood)" />
    <rect x="44" y="90" width="52" height="10" rx="3" fill="url(#pp-metal)" />
    <path d="M18 104 Q 18 98 26 98 L 114 98 Q 122 98 122 104 L 122 140 L 18 140 Z" fill="url(#pp-wood)" />
    <rect x="18" y="122" width="104" height="5" fill="#000" opacity=".15" />
    <rect x="14" y="140" width="112" height="12" rx="2" fill="#2a2a2a" />
    <rect x="16" y="152" width="108" height="9" rx="2.500" fill={ink} />
    <rect x="16" y="152" width="108" height="3" rx="1.500" fill="#fff" opacity=".2" />
  </svg>;
}

function Ceremony({ v, onClose }: { v: Visit; onClose: () => void }) {
  const p = useStore((s) => s.pasaporte), visits = useMemo(() => visitsOf(p ?? {}), [p]);
  const idx = Math.max(0, visits.findIndex((x) => x.id === v.id)), pageN = Math.floor(idx / PER_PAGE), slot = idx % PER_PAGE;
  const pageVisits = visits.slice(pageN * PER_PAGE, pageN * PER_PAGE + PER_PAGE);
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(320), [stage, setStage] = useState<'drop' | 'done'>('drop'), [pos, setPos] = useState<{ x: number; y: number; s: number } | null>(null);
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    const el = box.current; if (!el) return;
    setW(el.clientWidth);
    requestAnimationFrame(() => { const s = el.querySelector(`[data-slot="${slot}"]`) as HTMLElement | null; if (!s) return; const a = el.getBoundingClientRect(), b = s.getBoundingClientRect(); setPos({ x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, s: b.width }); });
  }, [slot]);
  useEffect(() => {
    if (!pos) return;
    if (reduced) { setStage('done'); return; }
    const t1 = setTimeout(() => { thud(); haptic(); }, 920), t2 = setTimeout(() => setStage('done'), 1750);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [pos, reduced]);
  const size = Math.round(w * 0.4);
  return createPortal(<div className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-[#0c0a14]/80 px-6 backdrop-blur-[6px]" role="dialog" aria-modal="true" aria-label="Sellando el pasaporte">
    <label id="pp-haptic" className="pointer-events-none absolute size-px overflow-hidden opacity-0" aria-hidden="true"><input type="checkbox" {...{ switch: '' }} tabIndex={-1} /></label>
    <div ref={box} className={`pp-ceremony-page relative aspect-[0.7] w-[min(82vw,22rem)] ${pos && !reduced ? 'pp-page-shake' : ''}`}>
      <StampsPage n={pageN + 1} visits={pageVisits} hideId={v.id} size={size} />
      {pos && <>
        <div className="pp-mark absolute" style={{ left: pos.x, top: pos.y, translate: '-50% -50%', ...(reduced ? { animation: 'none', opacity: 1 } : {}) }}><Sello visit={v} size={size} /></div>
        {!reduced && <>
          {Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2 + .3, r = size * (.52 + (k % 3) * .06); return <span key={k} className="pp-speck absolute rounded-full" style={{ left: pos.x, top: pos.y, width: 2 + (k % 3), height: 2 + (k % 3), background: stampLookInk(v), ['--dx' as string]: `${Math.cos(a) * r}px`, ['--dy' as string]: `${Math.sin(a) * r}px` }} />; })}
          <div className="pp-tool-shadow absolute rounded-[50%]" style={{ left: pos.x, top: pos.y, width: size * .95, height: size * .32, translate: '-50% -10%' }} />
          <div className="pp-tool absolute" style={{ left: pos.x, top: pos.y, width: size * 1.3, height: size * 1.3 * 170 / 140, translate: '-50% -88%' }}><RubberStamp ink={stampLookInk(v)} /></div>
        </>}
      </>}
    </div>
    <div className={`mt-7 text-center text-white transition-all duration-500 ${stage === 'done' ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
      <p className="display text-[2.4rem] leading-none text-sun">¡Sellado!</p>
      <p className="mx-auto mt-2 max-w-xs text-[15px] leading-snug text-white/85">{v.church.name} · {longDate(v.date)}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <button onClick={() => { onClose(); navigate(`/perfil/pasaporte?p=${pageN + 2}`); }} className="press inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#111] bg-sun px-5 text-[15.5px] font-extrabold text-[#111] shadow-[3px_3px_0_#111]"><Icon name="passport" size={19} />Ver mi pasaporte</button>
        <button onClick={onClose} className="press inline-flex min-h-12 items-center rounded-xl px-5 text-[15.5px] font-bold text-white/90">Hecho</button>
      </div>
    </div>
  </div>, document.body);
}
const stampLookInk = (v: Visit) => stampLook(v.church.id, v.id).ink;

function ConfirmSheet({ church, onCancel, onConfirm }: { church: Visit['church']; onCancel: () => void; onConfirm: (d: ISODate) => void }) {
  const [when, setWhen] = useState<'hoy' | 'ayer' | 'otro'>('hoy'), [other, setOther] = useState(addDays(today(), -2));
  const date = when === 'hoy' ? today() : when === 'ayer' ? addDays(today(), -1) : other, already = stampedOn(church.id, date);
  const chip = (k: typeof when, l: string) => <button onClick={() => setWhen(k)} aria-pressed={when === k} className={`press min-h-11 rounded-full border-2 px-4 text-[15px] font-semibold ${when === k ? 'border-[var(--edge)] bg-pop text-[#111]' : 'border-line'}`}>{l}</button>;
  return createPortal(<div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[3px] md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby="pp-q" onClick={onCancel}>
    <div className="sheet w-full max-w-md rounded-t-3xl bg-paper p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-pop-soft text-gold"><Icon name="stamp" size={26} /></span>
        <div><h2 id="pp-q" className="display text-[1.9rem] leading-none">¿Has estado aquí?</h2></div></div>
      <p className="mt-4 text-[17px] font-semibold leading-snug">{church.name}</p>
      <p className="text-[14px] text-muted">{[church.address, church.town].filter(Boolean).join(', ')}</p>
      <p className="mt-5 text-[13px] font-medium text-muted">¿Cuándo?</p>
      <div className="mt-2 flex flex-wrap gap-2">{chip('hoy', 'Hoy')}{chip('ayer', 'Ayer')}{chip('otro', 'Otro día')}</div>
      {when === 'otro' && <input type="date" value={other} max={today()} onChange={(e) => e.target.value && setOther(e.target.value)} className="mt-3 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-[16px]" />}
      <button disabled={already} onClick={() => onConfirm(date)} className="press mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[var(--edge)] bg-pop text-[17px] font-extrabold text-[#111] shadow-[3px_3px_0_var(--edge)] disabled:opacity-50">
        <Icon name="stamp" size={20} />{already ? 'Ya está sellada ese día' : 'Sí, he estado. Sellar'}</button>
      <button onClick={onCancel} className="press mt-2 w-full rounded-xl py-3 text-[15px] font-semibold text-muted">Cancelar</button>
      <p className="mt-2 text-center text-[12.5px] text-muted">Sella solo las iglesias en las que hayas estado de verdad.</p>
    </div>
  </div>, document.body);
}

/** Botón de la ficha de una iglesia: abre la confirmación y, al aceptar, la animación del sello. */
export function SealButton({ church }: { church: Visit['church'] }) {
  const [ask, setAsk] = useState(false), [cer, setCer] = useState<Visit | null>(null);
  const todayDone = useStore((s) => Object.values(s.pasaporte ?? {}).some((v) => !v.removed && v.church.id === church.id && v.date === today()));
  const count = useStore((s) => Object.values(s.pasaporte ?? {}).filter((v) => !v.removed && v.church.id === church.id).length);
  return <>
    <button onClick={() => (todayDone ? navigate('/perfil/pasaporte') : setAsk(true))}
      className={`press mt-3 ml-2 inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-[14.5px] font-medium ${todayDone ? 'border-transparent bg-pop-soft text-gold' : 'border-line'}`}>
      <Icon name={todayDone ? 'check' : 'stamp'} size={17} />{todayDone ? 'Sellada hoy · ver pasaporte' : count ? `Sellar pasaporte (${count})` : 'Sellar pasaporte'}
    </button>
    {ask && <ConfirmSheet church={church} onCancel={() => setAsk(false)} onConfirm={(d) => { unlockAudio(); const v = addVisit(church, d); setAsk(false); if (v) setCer(v); }} />}
    {cer && <Ceremony v={cer} onClose={() => setCer(null)} />}
  </>;
}

