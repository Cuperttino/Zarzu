import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { goBack, navigate, navDir, shareImage, isIOS, repaint } from '../lib/app.ts';
import { reduced } from '../lib/motion.ts';
import { christmasKicker } from '../lib/advent.ts';
import { ICONS, SOLID } from '../data/icons.ts';
import { LOGO_CROSS, LOGO_FLAME, LOGO_WORD } from '../data/logo.ts';
import { petalPath, RoseCut } from './Rose.tsx';
import { ACCENTS, getState, saveProfile, toggleFavorite, useStore, type Favorite } from '../lib/store.ts';

/** Iconos propios (rosario, vela…) dibujados a juego con los de Phosphor. */
const P: Record<string, ReactNode> = {
  rosary: <>{[[4, 3.4], [4.7, 7], [6.700, 10], [9.300, 12.200], [14.700, 12.200], [17.300, 10], [19.300, 7], [20, 3.4]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.350" fill="currentColor" stroke="none" />)}<circle cx="12" cy="13.400" r="1.900" fill="currentColor" stroke="none" /><path d="M12 16.800v5.600M9.700 18.800h4.600" strokeWidth="2.100" /></>,
  chalice: <><circle cx="12" cy="4.800" r="2.300" /><path d="M7.500 9.500h9c0 3.800-1.700 5.800-4.500 5.800s-4.500-2-4.500-5.800ZM12 15.300v4.700M8.500 20.800h7" /></>,
  candle: <><path d="M9.300 11h5.400v9.500H9.300zM12 11V9.200M6.500 20.500h11" /><path d="M12 2.500c1.600 1.800 2.400 3 2.400 4.100a2.400 2.400 0 0 1-4.800 0c0-1.100.8-2.300 2.400-4.100Z" fill="currentColor" stroke="none" /></>,
  candleOff: <path d="M9.300 11h5.400v9.500H9.300zM12 11V8.500M6.500 20.500h11" />,
  saint: <><circle cx="12" cy="8.600" r="6.300" fill="currentColor" fillOpacity=".2" /><circle cx="12" cy="9.200" r="2.900" fill="currentColor" stroke="none" /><path d="M4.500 21.500c.9-3.600 3.700-5.400 7.500-5.400s6.600 1.800 7.500 5.400" /></>,
  sacred: <path d="M12 21s-7-4.200-7-9.300A3.900 3.900 0 0 1 12 9.400a3.900 3.900 0 0 1 7 2.300C19 16.800 12 21 12 21ZM12 2v5.500M9.800 4.200h4.400" />,
};
export function Icon({ name, size = 22, fill = false, className = '' }: { name: string; size?: number; fill?: boolean; className?: string }) {
  const html = (fill && SOLID[name]) || ICONS[name];
  if (html) return <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>{P[name]}</svg>;
}

/** Título de la pestaña del navegador (y lo que anuncia el lector de pantalla al entrar). */
export function useTitle(title: string) { useEffect(() => { document.title = title ? `${title} · Zarzu` : 'Zarzu: tu fe católica, un rato cada día'; }, [title]); }

export function Link({ to, children, className = '', label, style, current, area }: { to: string; children: ReactNode; className?: string; label?: string; style?: React.CSSProperties; current?: boolean; area?: string }) {
  return <a href={to} data-area={area} aria-label={label} aria-current={current ? 'page' : undefined} className={className} style={style} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); navigate(to); }}>{children}</a>;
}
export type Area = 'hoy' | 'rezar' | 'biblia' | 'iglesia' | 'yo';
/** Acceso destacado: plano liso con el icono en su pétalo. `area` le da el color de otro apartado. */
export function Tile({ to, icon, title, sub, area, className = '' }: { to: string; icon: string; title: ReactNode; sub?: ReactNode; area?: Area; className?: string }) {
  return <Link to={to} area={area} className={`press tile flex min-h-[8.5rem] flex-col justify-between rounded-2xl p-4 ${className}`}>
    <span className="niche"><Icon name={icon} size={23} /></span>
    <span className="mt-4 block"><span className="block text-[16.5px] font-bold leading-[1.15] tracking-[-.015em]">{title}</span>{sub && <span className="mt-1 block text-[13.5px] leading-snug text-muted">{sub}</span>}</span>
  </Link>;
}
/** ¿Pantalla de ordenador (1024 px o más)? Cambia al girar o redimensionar. */
export function useWide(): boolean {
  const q = '(min-width: 1024px)';
  return useSyncExternalStore((f) => { const m = matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(q).matches, () => false);
}

/** Una pantalla: banda del color del apartado con el título y, encima, la hoja con el contenido.
 *  En ordenador, las páginas de lectura van en una columna de ancho medio; las de cuadrículas o mapas («wide») ocupan todo el ancho. */
/** Entrada suave de una pantalla: los bloques que se ven al llegar suben unos píxeles, uno detrás de otro.
 *  Reglas para no repetir los fallos del iPhone: nunca se mueve la pantalla entera ni nada que lleve dentro algo fijo (barras, botones
 *  flotantes); nada arranca invisible, así que si Safari tardara en pintar se vería igual; de los bloques muy altos solo se mueven sus partes;
 *  y solo se ve la primera vez que se abre cada pantalla: al volver a ella (atrás o por la barra) aparece quieta, sin parecer una recarga. */
const visited = new Set<string>();
/** ¿Es la primera vez, desde que se abrió la app, que se ve esto? */
export function useFirst(key = typeof location === 'undefined' ? '' : location.pathname): boolean {
  const [first] = useState(() => navDir !== 'back' && !visited.has(key));
  useEffect(() => { visited.add(key); }, []); // eslint-disable-line
  return first;
}
export function useEntrance<T extends HTMLElement>(first: boolean): RefObject<T | null> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (!ref.current || !first || reduced() || !ref.current.animate) return;
    const h = innerHeight, blocks: HTMLElement[] = [];
    // Si un bloque es muy alto o lleva dentro algo fijo, no se mueve él sino sus partes.
    const pick = (box: Element, deep: number) => { for (const el of box.children) {
      if (blocks.length > 7) return;
      if (!(el instanceof HTMLElement) || el.matches(FLOATS)) continue;
      const r = el.getBoundingClientRect(); if (!r.height || r.top > h) continue;
      if (r.height > h * .9 || el.querySelector(FLOATS)) { if (deep < 3) pick(el, deep + 1); } else if (!getComputedStyle(el).display.startsWith('inline')) blocks.push(el);
    } };
    pick(ref.current, 0);
    blocks.forEach((el, n) => el.animate([{ opacity: isIOS() ? .55 : .3, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: n * 38, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  }, []);
  return ref;
}
const FLOATS = '[class~="fixed"], [class~="sticky"], [class*=":fixed"], [class*=":sticky"]';
export function Page({ title, back, right, children, subtitle, wide = false }: { title: string; back?: string; right?: ReactNode; subtitle?: string; children: ReactNode; wide?: boolean }) {
  useTitle(title);
  const enter = useFirst(), body = useEntrance<HTMLDivElement>(enter);
  const w = `mx-auto w-full max-w-2xl ${wide ? 'lg:max-w-5xl' : 'lg:max-w-3xl'}`;
  return <main className={enter ? 'entra' : ''}>
    <header className="band-bar safe-t sticky top-0 z-20 md:top-16">
      <div className={`${w} relative flex min-h-12 items-center justify-between gap-1 px-3 pb-1 md:px-6 lg:px-10`}>
        {back ? <button aria-label="Volver" className="press grid size-11 place-items-center rounded-full bg-[color-mix(in_srgb,var(--on-band)_10%,transparent)]" onClick={() => goBack(back)}><Icon name="back" size={20} /></button> : <Wordmark className="px-2 md:invisible" />}
        <span aria-hidden="true" className="page-mini pointer-events-none min-w-0 flex-1 truncate px-1 text-center text-[16px] font-bold" data-title={title} />
        <div className="flex shrink-0 items-center">{right}<ThemeTools /></div>
      </div>
    </header>
    <div className="band overflow-hidden pb-14 md:pb-16"><RoseCut className="band-rose" />
      <div className={`${w} relative px-5 pt-3 md:px-8 md:pt-6 lg:px-12`}>
        {!back && <StarGarland />}
        <h1 className={`display hyphens-auto [overflow-wrap:anywhere] ${title.length > 22 || title.split(' ').some((x) => x.length > 12) ? 'text-[1.65rem] md:text-[2.4rem]' : 'text-[2.1rem] md:text-[3rem]'}`}>{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] font-medium leading-snug opacity-80">{subtitle}</p>}
      </div>
    </div>
    {/* En ordenador la página es más ancha, pero los párrafos no pasan de un ancho cómodo de leer. */}
    <div className="sheet-top z-[1] -mt-8 pb-32 pt-7 md:pb-20 md:pt-10"><div ref={body} className={`${w} px-5 md:px-8 lg:px-12 lg:[&_p]:max-w-[70ch]`}>{children}</div></div>
  </main>;
}
/** Logo de Zarzu: la cruz dorada y la llama granate. `tone`: a color sobre blanco, sobre granate (llama clara) o en un solo color. */
export const Mark = ({ className = '', tone = 'color' }: { className?: string; tone?: 'color' | 'deep' | 'mono' }) => <svg viewBox="0 0 100 149.6" aria-hidden="true" className={className}>
  <path d={LOGO_CROSS} fill={tone === 'mono' ? 'currentColor' : tone === 'deep' ? '#e3b944' : '#d1a935'} fillOpacity={tone === 'mono' ? .6 : 1} /><path d={LOGO_FLAME} fill={tone === 'mono' ? 'currentColor' : tone === 'deep' ? '#fff4ec' : '#6b1423'} />
</svg>;
/** Estrella de Belén de ocho puntas (la del logo en Navidad). */
export const BethlehemStar = ({ size = 14, className = '' }: { size?: number; className?: string }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={className}>
  <path d="M12 0 L13.7 8.3 L18 6 L15.7 10.3 L24 12 L15.7 13.7 L18 18 L13.7 15.7 L12 24 L10.3 15.7 L6 18 L8.3 13.7 L0 12 L8.3 10.3 L6 6 L10.3 8.3 Z" />
</svg>;
/** Tema navideño: sobre el título de cada apartado, la estrella de Belén, un filete dorado y el rótulo del día. */
export const StarGarland = () => <div aria-hidden="true" className="xmas-only xmas-rule">
  <BethlehemStar size={13} className="xmas-rule-star" /><span className="mb-1 text-[13.5px] font-semibold">{christmasKicker()}</span>
</div>;
export const Wordmark = ({ className = '', tone = 'mono' }: { className?: string; tone?: 'deep' | 'mono' }) => <Link to="/" label="Zarzu, inicio" className={`flex items-center gap-2 ${className}`}><Mark tone={tone} className="h-9 w-auto" /><svg viewBox="0 0 100 31.3" fill="currentColor" aria-hidden="true" className="h-[1.45rem] w-auto"><path d={LOGO_WORD} /></svg></Link>;
export const LIT_SWATCH: Record<string, string> = { blanco: '#e9dcae', rojo: '#e0382a', verde: '#2fa463', morado: '#8a5bea', rosa: '#f08bb4' };
export const LitDot = ({ color, className = 'size-2.5' }: { color: string; className?: string }) => <span className={`inline-block shrink-0 rounded-full ${className}`} style={{ background: LIT_SWATCH[color] }} />;
/** Cinta de misal con el color litúrgico. */
export const Ribbon = ({ color, className = '' }: { color: string; className?: string }) => <span aria-hidden="true" className={`ribbon shrink-0 ${className}`} style={{ background: LIT_SWATCH[color] }} />;
export const Section = ({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`mt-11 ${className}`}>{(title || action) && <div className="mb-3.5 flex items-baseline justify-between gap-3">{title && <h2 className="text-[1.15rem]">{title}</h2>}{action}</div>}{children}</section>
);
export const Spinner = ({ label = 'Cargando…' }: { label?: string }) => <p role="status" className="flex items-center justify-center gap-2.5 py-8 text-sm text-muted"><span className="spinner" aria-hidden="true" />{label}</p>;
export const Notice = ({ tone = 'info', children, action }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode; action?: ReactNode }) => (
  <div role={tone === 'error' ? 'alert' : undefined} className={`rounded-xl px-4 py-3 text-[14.5px] leading-snug ${tone === 'info' ? 'bg-surface text-ink-2' : tone === 'warn' ? 'bg-warn/10 text-ink' : 'bg-danger/10 text-ink'}`}>
    {children}{action && <div className="mt-2">{action}</div>}
  </div>
);
const BTN = { primary: 'brut bg-pop text-tinta', ghost: 'brut bg-paper text-ink', gold: 'brut bg-sun text-tinta' };
export const Button = ({ kind = 'primary', className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof BTN }) => <button {...p} className={`press inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-full px-6 text-[16px] font-bold tracking-[-.01em] disabled:pointer-events-none disabled:opacity-45 ${BTN[kind]} ${className}`} />;
export const Chip = ({ active, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) => <button {...p} aria-pressed={p.role ? undefined : active} className={`press min-h-11 shrink-0 rounded-full px-4 text-[14.5px] font-semibold transition-colors duration-200 ${active ? 'bg-ink text-paper' : 'bg-surface text-ink-2 hover:bg-sand'}`} />;
export const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`min-h-[3.25rem] w-full rounded-2xl bg-surface px-4 text-[16px] text-ink outline-none transition-[box-shadow] placeholder:text-muted focus:shadow-[inset_0_0_0_2.5px_var(--ink)] ${p.className ?? ''}`} />;
/** Fila de lista. Dentro de un contenedor .list forma un grupo como los ajustes del móvil. */
export const Row = ({ to, icon, title, detail, onClick, area }: { to?: string; icon?: string; title: ReactNode; detail?: ReactNode; onClick?: () => void; area?: Area }) => {
  const inner = <>{icon && <span className="row-icon niche !size-11"><Icon name={icon} size={22} /></span>}<span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold leading-snug tracking-[-.01em]">{title}</span>{detail && <span className="block text-[13.5px] leading-snug text-muted">{detail}</span>}</span><Icon name="chevron" size={15} className="text-muted" /></>;
  const cls = 'row press flex min-h-[3.75rem] w-full items-center gap-3.5 py-2.5 text-left transition-colors';
  return to ? <Link to={to} area={area} className={cls}>{inner}</Link> : <button data-area={area} onClick={onClick} className={cls}>{inner}</button>;
};
/** Grupo de filas con título opcional. */
export const List = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => <div className={className}>{title && <h2 className="mb-1.5 text-[1.15rem]">{title}</h2>}<div className="list">{children}</div></div>;

export function useToast(): [ReactNode, (m: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 2600); return () => clearTimeout(t); }, [msg]);
  return [msg ? <div role="status" className="sheet fixed bottom-[calc(var(--dock)+.5rem)] left-1/2 z-50 w-max max-w-[88vw] -translate-x-1/2 rounded-full bg-sun px-5 py-3 text-[14.5px] font-bold text-tinta shadow-[var(--shadow-float)] md:bottom-8">{msg}</div> : null, setMsg];
}
export function FavoriteButton({ fav, className = '' }: { fav: Omit<Favorite, 'at'>; className?: string }) {
  const on = useStore((s) => s.favorites.some((f) => f.kind === fav.kind && f.id === fav.id));
  return <button aria-pressed={on} aria-label={on ? 'Quitar de favoritos' : 'Guardar en favoritos'} onClick={() => toggleFavorite(fav)} className={`press grid size-11 place-items-center rounded-full ${className}`}><span key={on ? 'on' : 'off'} className={on ? 'tab-pop' : ''}><Icon name="heart" size={22} fill={on} /></span></button>;
}
export function ShareButton({ text, reference, kicker, className = '' }: { text: string; reference: string; kicker?: string; className?: string }) {
  const [busy, setBusy] = useState(false); const [toast, show] = useToast();
  return <><button aria-label="Compartir como imagen" disabled={busy} onClick={async () => { setBusy(true); const r = await shareImage({ text, reference, kicker }).catch(() => null); setBusy(false); if (r === 'downloaded') show('Imagen guardada en descargas'); if (r === null) show('No se ha podido crear la imagen'); }} className={`press grid size-11 place-items-center rounded-full ${className}`}><Icon name="share" size={22} /></button>{toast}</>;
}
export const Paragraphs = ({ text }: { text: string }) => <>{text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}</>;

/** Cambia entre modo claro y oscuro. Con View Transitions, el nuevo modo se abre en círculo desde el botón. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  useStore((s) => s.settings.theme);
  const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const flip = (e: React.MouseEvent<HTMLButtonElement>) => {
    const settings = getState().settings, next = dark ? 'light' : 'dark';
    const apply = () => saveProfile({ settings: { ...settings, theme: next } });
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> } };
    if (!doc.startViewTransition || isIOS() || reduced()) { apply(); repaint(); return; }
    const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.dataset.nav = 'theme';
    const vt = doc.startViewTransition(apply);
    vt.finished.catch(() => {}); vt.updateCallbackDone.catch(() => {});
    vt.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  };
  return <button onClick={flip} aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} className={`press grid h-11 w-10 place-items-center rounded-full ${className}`}>
    <span key={dark ? 'd' : 'l'} className="theme-spin"><Icon name={dark ? 'sun' : 'moon'} size={19} /></span>
  </button>;
}

/** Al cambiar de tema, los colores se funden en lugar de saltar. */
let softening: ReturnType<typeof setTimeout> | undefined;
function softColors() { if (reduced()) return; const c = document.documentElement.classList; c.add('theming'); clearTimeout(softening); softening = setTimeout(() => c.remove('theming'), 480); }
/** La lista de temas, con sus colores. */
function ThemeList({ onPick }: { onPick: () => void }) {
  const accent = useStore((s) => s.settings.accent) ?? 'rosa';
  return <div role="radiogroup" aria-label="Tema de la app" className="p-1.5">{ACCENTS.map((a) => { const on = a.id === accent; return <button key={a.id} type="button" role="radio" aria-checked={on} aria-label={`${a.label}: ${a.detail}`} onClick={() => { softColors(); saveProfile({ settings: { ...getState().settings, accent: a.id } }); onPick(); }}
    className={`press flex min-h-[3.75rem] w-full items-center gap-3.5 rounded-2xl px-2 py-1.5 text-left ${on ? 'bg-paper' : 'hoverable'}`}><ThemeSwatch id={a.id} /><ThemeName a={a} />{on && <Icon name="check" size={18} className="mr-2 text-gold" />}</button>; })}</div>;
}
const ThemeName = ({ a }: { a: (typeof ACCENTS)[number] }) => <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold leading-tight">{a.label}</span><span className="mt-0.5 block text-[13px] leading-snug text-muted">{a.detail}</span></span>;
const useEscape = (on: boolean, close: () => void) => useEffect(() => { if (!on) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [on]); // eslint-disable-line

/** Selector de tema de Ajustes y la bienvenida: un desplegable que enseña el que tienes puesto. */
export function ThemePicker() {
  const accent = useStore((s) => s.settings.accent), cur = ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0], [open, setOpen] = useState(false), btn = useRef<HTMLButtonElement>(null), id = useId();
  const close = () => { setOpen(false); btn.current?.focus({ preventScroll: true }); };
  useEscape(open, close);
  return <div className="overflow-hidden rounded-3xl bg-surface text-ink">
    <button ref={btn} type="button" aria-expanded={open} aria-controls={id} aria-label={`Tema: ${cur.label}. ${open ? 'Cerrar' : 'Cambiar'}`} onClick={() => setOpen(!open)} className="flex min-h-[4.25rem] w-full items-center gap-3.5 px-3.5 py-2.5 text-left">
      <ThemeSwatch id={cur.id} /><ThemeName a={cur} /><Icon name="chevron" size={17} className={`mr-1.5 text-muted transition-transform duration-200 ${open ? '-rotate-90' : 'rotate-90'}`} />
    </button>
    {open && <div id={id} className="open-in border-t border-line"><ThemeList onPick={close} /></div>}
  </div>;
}

/** Botón pequeño de arriba a la derecha con la lista de temas colgando de él. La lista va dentro de la propia barra, no fija en
 *  la pantalla: al deslizar se mueve siempre con su botón (en Hoy la barra se va hacia arriba; en las demás se queda). */
export function ThemeMenu() {
  const [at, setAt] = useState<{ right: number; tip: number; max: number } | null>(null), btn = useRef<HTMLButtonElement>(null), box = useRef<HTMLSpanElement>(null);
  const close = () => { setAt(null); btn.current?.focus({ preventScroll: true }); };
  useEscape(!!at, close);
  useEffect(() => {
    if (!at) return;
    // Un toque fuera la cierra y no hace nada más. Deslizar no cuenta como toque: el móvil manda «pointercancel», no «pointerup».
    const up = (e: PointerEvent) => { if (box.current?.contains(e.target as Node)) return; const eat = (c: Event) => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 350); setAt(null); };
    const width = innerWidth, off = () => { if (innerWidth !== width) setAt(null); };
    document.addEventListener('pointerup', up); addEventListener('resize', off);
    return () => { document.removeEventListener('pointerup', up); removeEventListener('resize', off); };
  }, [at]);
  const toggle = () => {
    if (at) return close();
    const r = btn.current!.getBoundingClientRect(), vw = document.documentElement.clientWidth, w = Math.min(280, vw - 24), edge = Math.min(vw - 12, Math.max(r.right + 40, w + 12));
    const dock = btn.current!.closest('[role="dialog"]') ? 0 : document.querySelector('.dock-wrap')?.getBoundingClientRect().height ?? 0;
    setAt({ right: r.right - edge, tip: edge - (r.left + r.right) / 2 - 7, max: Math.max(220, innerHeight - r.bottom - dock - 20) });
  };
  return <span ref={box} className="relative inline-flex">
    <button ref={btn} type="button" onClick={toggle} aria-label="Cambiar de tema" aria-haspopup="dialog" aria-expanded={!!at} className="press grid h-11 w-10 place-items-center rounded-full"><Icon name="palette" size={20} /></button>
    {at && <div role="dialog" aria-label="Elige tu tema" className="theme-menu menu-in absolute top-full z-10 mt-1.5 w-[min(17.5rem,calc(100vw-1.5rem))] text-ink drop-shadow-xl" style={{ right: at.right, transformOrigin: `calc(100% - ${at.tip + 7}px) 0` }}>
      <span aria-hidden="true" className="absolute -top-1.5 size-3.5 rotate-45 rounded-[3px] bg-surface" style={{ right: at.tip }} />
      <div className="relative overflow-y-auto overscroll-contain rounded-3xl bg-surface shadow-[inset_0_0_0_1px_var(--line)]" style={{ maxHeight: at.max }}><ThemeList onPick={close} /></div>
    </div>}
  </span>;
}
/** Tema y modo claro u oscuro, arriba a la derecha en todas las pantallas. */
export const ThemeTools = () => <><ThemeMenu /><ThemeToggle /></>;
/** Muestra de un tema: la vidriera con sus colores de verdad (los mismos bloques de styles.css). */
const GLASS = ['fuego', 'cielo', 'lila', 'sol', 'hoja', 'pop', 'fuego', 'cielo'];
const ThemeSwatch = ({ id }: { id: string }) => <span data-accent={id} aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-[50%_50%_50%_22%]" style={{ background: 'var(--deep)' }}>
  <svg viewBox="16 16 308 308" className="size-9">{GLASS.map((g, i) => <path key={i} d={petalPath(i, 8, 50, 112, 9)} fill={`var(--${g})`} />)}<circle cx="170" cy="170" r="40" fill="var(--on-deep)" /></svg>
</span>;
