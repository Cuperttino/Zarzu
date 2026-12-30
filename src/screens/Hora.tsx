// La Hora Zarzu de un grupo y el álbum de santos.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AureolaGuide } from '../components/AureolaGuide.tsx';
import { CromoFull, CromoMini } from '../components/Cromo.tsx';
import { Avatar, groupColors } from '../components/GroupCard.tsx';
import { SobreIcon } from '../components/HoraCards.tsx';
import { SobreDialog } from '../components/SobreDialog.tsx';
import { Button, Icon, Link, Notice, Page, Section, Spinner, Tile } from '../components/ui.tsx';
import { CuentaAtras, Vela } from '../components/Vela.tsx';
import { COLECCIONES, CROMOS, cromo } from '../data/cromos.ts';
import { tengo, TOTAL } from '../lib/album.ts';
import { navigate, repaint } from '../lib/app.ts';
import { avatarOf, cheerPushOn, enableCheerPush, groupDo, groupsStatus, onCheerPush, type GState } from '../lib/groups.ts';
import { enPeligro, haloOf, horaNow, METAS, misSobres, reloj, running, seguidas, useGroup, useTick, type Sobre } from '../lib/hora.ts';
import { config } from '../lib/supabase.ts';
import { useStore, type GroupRef } from '../lib/store.ts';

const Fuera = ({ code, title }: { code: string; title: string }) => <Page title={title} back="/grupos">{groupsStatus() === null ? <Spinner /> : <><Notice>Para esto tienes que estar en el grupo.</Notice><Button className="mt-4" onClick={() => navigate(`/grupos/unirse/${code}`)}>Unirme al grupo</Button></>}</Page>;

// ---------- La Hora Zarzu ----------
export function HoraScreen({ code }: { code: string }) {
  const g = useStore((s) => s.grupos.find((x) => x.code === code)), { st, err, apply, reload } = useGroup(g), [open, setOpen] = useState<Sobre | null>(null);
  useStore((s) => s.album); const h = running(st); useTick(!!h, st?.hora?.skew);
  // Al llegar a cero se vuelve a preguntar, para enseñar el resultado final.
  const was = useRef(false); useEffect(() => { if (was.current && !h) void reload(); was.current = !!h; }, [!!h]); // eslint-disable-line
  if (!g || groupsStatus() !== true) return <Fuera code={code} title="Hora Zarzu" />;
  if (!st?.hora) return <Page title="Hora Zarzu" back={`/grupos/${code}`}>{err ? <Notice>{err}</Notice> : <Spinner />}</Page>;
  const now = horaNow(st), last = st.hora.last, today = last?.day === st.hora.today, shown = h ?? (today ? last : null), here = shown?.here ?? {}, yo = !!here[st.me], n = Object.keys(here).length;
  const me = st.members.find((m) => m.id === st.me), color = groupColors(st), sobres = misSobres().filter((s) => s.code === code), fase = haloOf(st, st.me), s = seguidas(st, st.me), mine = st.hora.st[st.me], risk = enPeligro(st, st.me);
  const espera = shown ? shown.expected.filter((id) => !here[id]) : [], sort = [...st.members].sort((a, b) => (here[a.id] ?? '9').localeCompare(here[b.id] ?? '9'));
  return <Page title="Hora Zarzu" back={`/grupos/${code}`} subtitle={st.group.name}>
    {err && <p role="status" className="mb-3 text-[14px] text-warn">{err} Mientras, ves lo último guardado.</p>}
    <section aria-label={h ? 'La Hora Zarzu está en marcha' : 'La Hora Zarzu de hoy'} className="feature overflow-hidden rounded-[2rem] px-5 pb-6 pt-14 text-center">
      <Vela lit={!!h} left={h ? (h.end - now) / (h.end - h.start) : today ? .06 : 1} className="mx-auto h-56" />
      {h ? <>
        <div className="mt-6 text-pop"><CuentaAtras ms={h.end - now} /></div>
        <p className="mt-5 text-[15.5px] leading-snug">{yo ? <b className="font-semibold">Has llegado a las {reloj(Date.parse(here[st.me]) + 0)}. Tu aureola está encendida.</b> : `Reza lo que quieras antes de las ${reloj(h.end - (st.hora.skew ?? 0))}`}</p>
      </> : <>
        <h2 className="display mt-6 text-[1.4rem]">{today ? 'La de hoy ya ha pasado' : st.hora.no ? 'Hoy no ha habido' : 'Hoy, a una hora sorpresa'}</h2>
        <p className="mx-auto mt-2.5 max-w-[32ch] text-[15px] leading-snug text-on-deep-2">{today ? `Fue de ${reloj(last!.start)} a ${reloj(last!.end)}. ${n === 0 ? 'No llegó nadie.' : n === 1 ? 'Llegó una persona.' : last!.gold ? `Llegasteis ${n}, todos los que faltabais.` : `Llegasteis ${n}.`} Mañana, otra.` : st.hora.no ? 'Mañana habrá otra, a una hora sorpresa.' : 'Salta una vez al día, cuando menos te lo esperas, y dura 60 minutos.'}</p>
      </>}
    </section>

    {risk && <p role="status" className="mt-3 flex items-center gap-4 rounded-3xl bg-pop-soft p-4 text-[14.5px] leading-snug"><Icon name="candle" size={30} className="shrink-0 text-gold" /><span><b className="font-semibold">Faltaste a la última.</b> {h ? 'Tu aureola sigue encendida, pero si no rezas en esta se apagará.' : 'Tu aureola sigue encendida, pero si faltas a la próxima se apagará.'}</span></p>}
    {sobres.length > 0 && <button onClick={() => setOpen(sobres[0])} className="hora-viva press mt-3 flex w-full items-center gap-4 rounded-3xl p-4 text-left text-tinta"><SobreIcon gold={sobres[0].gold} size={64} /><span className="min-w-0 flex-1"><b className="block text-[17px] font-bold">{sobres[0].gold ? 'Abre tu sobre dorado' : sobres.length > 1 ? `Tienes ${sobres.length} sobres` : 'Abre tu sobre'}</b><span className="block text-[14px]">{sobres[0].gold ? 'Llegasteis todos: hay un cromo especial' : 'Dentro hay un santo para tu álbum'}</span></span><Icon name="chevron" size={18} /></button>}
    {config().prueba && <Prueba g={g} st={st} onState={apply} />}
    {h && !yo && <Section title="Reza lo que quieras"><div className="grid grid-cols-2 gap-2.5">
      <Tile to="/oracion/ave-maria" icon="heart" title="Un avemaría" sub="Medio minuto" /><Tile to="/oracion/padre-nuestro" icon="pray" title="Un padrenuestro" sub="Un minuto" /><Tile to="/liturgia" icon="book" title="El evangelio de hoy" sub="Tres minutos" /><Tile to="/oracion/rosario" icon="rosary" title="El rosario" sub="Veinte minutos" />
    </div><Link to="/oracion" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-gold">Otras oraciones<Icon name="chevron" size={15} /></Link></Section>}

    {shown && <Section title={h ? (n ? `Han llegado ${n}` : 'Aún no ha llegado nadie') : `Llegaron ${n}`}>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-6 pt-2 sm:grid-cols-6" style={{ '--halo-hueco': 'var(--paper)' } as React.CSSProperties}>{sort.map((m) => { const at = here[m.id]; const halo = at || !h ? haloOf(st, m.id) : 0; return <li key={m.id} className="flex min-w-0 flex-col items-center text-center">
        <span className={at || halo ? '' : 'opacity-45 grayscale'}><Avatar name={m.name} id={avatarOf(st, m.id)} size={54} color={color(m.id, m.name)} halo={halo} /></span>
        <span className={`mt-3.5 w-full truncate text-[13px] font-semibold ${at ? '' : 'text-muted'}`}>{m.id === st.me ? 'Tú' : m.name}</span><span className="text-[12px] text-muted tabular">{at ? reloj(Date.parse(at)) : h ? 'Aún no' : 'No llegó'}</span></li>; })}</ul>
      {h && n > 0 && !h.gold && shown.expected.length > 1 && <p className="mt-6 flex items-center gap-3 rounded-3xl bg-pop-soft p-4 text-[14.5px] leading-snug"><SobreIcon gold size={44} /><span>{espera.length === 1 ? <>Solo {espera[0] === st.me ? 'faltas tú' : <>falta <b className="font-semibold">{st.members.find((m) => m.id === espera[0])?.name}</b></>} para el sobre dorado.</> : `Si llegáis los ${espera.length} que faltáis, hay un sobre dorado para cada uno.`}</span></p>}
      {shown.gold && <p className="mt-6 flex items-center gap-3 rounded-3xl bg-pop-soft p-4 text-[14.5px] leading-snug"><SobreIcon gold size={44} /><span><b className="font-semibold">¡Estáis todos!</b> Hay un sobre dorado para cada uno.</span></p>}
    </Section>}

    <Section title="Tu aureola">
      {mine && <p className="-mt-1 mb-4 text-[14.5px] leading-snug text-muted">{fase ? s === 1 ? 'Llevas 1 Hora Zarzu.' : `Tu racha es de ${s} Horas Zarzu.` : 'Ahora está apagada.'} Has llegado a {mine.n} en total{mine.b > 1 ? `, y tu mejor racha fue de ${mine.b}` : ''}.</p>}
      <AureolaGuide name={me?.name ?? ''} avatar={avatarOf(st, st.me)} color={color(st.me, me?.name ?? '')} now={fase} s={s} /></Section>
    <AlbumLink />
    <Section title="Avisos"><HoraPush g={g} st={st} onState={apply} /></Section>
    <Section title="Cómo funciona"><ul className="space-y-3 text-[15px] leading-snug">{[
      'Cada día empieza a una hora distinta. No la sabe nadie hasta que salta.',
      'Tenéis 60 minutos. Cuenta cualquier oración, el rosario, el evangelio o un capítulo de la Biblia que abras en Zarzu.',
      'Al llegar se enciende tu aureola y ganas un sobre con un santo, siempre uno distinto.',
      'Si llegáis todos los que habéis rezado en la última semana, cada uno gana además un sobre dorado.',
      'Si faltas a una, tu aureola aguanta y te avisamos. Si faltas a dos seguidas, se apaga.',
      'Tu racha de días en Zarzu va aparte: faltar aquí no la toca.',
    ].map((t) => <li key={t} className="flex gap-3"><Icon name="check" size={18} className="mt-0.5 text-gold" />{t}</li>)}</ul></Section>
    {open && <SobreDialog sobre={open} onClose={() => setOpen(null)} />}
  </Page>;
}

function HoraPush({ g, st, onState }: { g: GroupRef; st: GState; onState: (d: GState) => void }) {
  const push = useSyncExternalStore(onCheerPush, cheerPushOn), on = push && !st.hora!.quiet, [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const set = async (v: boolean) => { setBusy(true); setMsg(''); try { if (v && !push) { const e = await enableCheerPush(); if (e) { setMsg(e); return; } } onState(await groupDo(g, 'horaPush', { on: v })); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); repaint(); } };
  return <div><label className="flex items-center justify-between gap-3 text-[15.5px]"><span>Avisarme cuando empiece<span className="mt-0.5 block text-[13.5px] leading-snug text-muted">Como es por sorpresa, sin aviso es difícil enterarse</span></span><input type="checkbox" checked={on} disabled={busy} onChange={(e) => void set(e.target.checked)} className="size-6 shrink-0 accent-[var(--pop)]" /></label>
    {msg && <p className="mt-2 text-[14px] leading-snug text-danger" role="alert">{msg}</p>}</div>;
}

/** Solo en la rama de prueba: para no tener que esperar a que salte sola. */
function Prueba({ g, st, onState }: { g: GroupRef; st: GState; onState: (d: GState) => void }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), live = !!running(st);
  const go = async (what: string, ok: string, extra: object = {}) => { setBusy(true); setMsg(what === 'sorpresa' ? ok : ''); try { onState(await groupDo(g, 'horaTest', { what, ...extra })); setMsg(what === 'sorpresa' ? 'Ya ha saltado.' : ok); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); repaint(); } };
  const B = ({ children, ...p }: { children: ReactNode; onClick: () => void; disabled?: boolean }) => <Button kind="ghost" className="w-full !justify-start !text-left" aria-busy={busy} {...p}>{children}</Button>;
  return <Section title="Botones de prueba"><div className="rounded-3xl border-2 border-dashed border-line p-4">
    <p className="mb-3 text-[14px] leading-snug text-muted">Solo salen en la versión de prueba. Lo que hagas aquí no cambia la Hora Zarzu ni el álbum de la app publicada, y los avisos solo llegan a quien tiene abierta esta versión.</p>
    <div className="grid gap-2">
      <B onClick={() => go('ya', 'Ha empezado. Reza algo y verás tu aureola.')}><Icon name="play" size={18} />Empezar la Hora Zarzu ahora</B>
      <B onClick={() => go('sorpresa', 'Cierra Zarzu ya. En menos de un minuto te llegará el aviso.')}><Icon name="bell" size={18} />Que salte sola en menos de un minuto</B>
      <B disabled={!live} onClick={() => go('todos', 'Han llegado los demás.')}><Icon name="users" size={18} />Que lleguen los demás (sobre dorado)</B>
      <B disabled={!live} onClick={() => go('acabar', 'Ha terminado.')}><Icon name="close" size={18} />Terminarla</B>
      <B onClick={() => navigate('/perfil/album?todos=1')}><Icon name="image" size={18} />Desbloquear los 60 cromos para verlos</B>
    </div>
    <p className="mb-2 mt-4 text-[14px] font-medium text-muted">Ver mi aureola con estas seguidas</p>
    <div className="flex gap-2">{METAS.map((n) => <Button key={n} kind="ghost" className="flex-1 !px-0" onClick={() => go('fase', `Tu aureola, con ${n} ${n === 1 ? 'Hora Zarzu' : 'seguidas'}.`, { n })}>{n}</Button>)}</div>
    <p className="mb-2 mt-4 text-[14px] font-medium text-muted">Como si hubiera faltado a las últimas</p>
    <div className="flex gap-2">{[1, 2].map((n) => <Button key={n} kind="ghost" className="flex-1 !px-0" onClick={() => go('faltar', n === 1 ? 'Has faltado a una: la conservas, con aviso aquí y en Hoy.' : 'Has faltado a dos seguidas: se ha apagado.', { n })}>{n === 1 ? 'Faltar a una' : 'Faltar a dos'}</Button>)}</div>
    {msg && <p role="status" className="mt-3 text-[14.5px] font-semibold">{msg}</p>}
  </div></Section>;
}

// ---------- Álbum ----------
export function AlbumLink({ className = 'mt-9' }: { className?: string }) {
  const album = useStore((s) => s.album), n = tengo(album).size;
  return <Link to="/perfil/album" className={`press tile flex items-center gap-4 rounded-3xl p-4 ${className}`}><span className="niche !size-14"><Icon name="saint" size={28} /></span><span className="min-w-0 flex-1"><b className="block text-[16.5px] font-semibold">Álbum de santos</b><span className="mt-0.5 block text-[13.5px] text-muted">{n >= TOTAL ? 'Completo: los tienes todos' : n ? `Tienes ${n} de ${TOTAL}` : 'Se llena con los sobres de la Hora Zarzu'}</span></span><Icon name="chevron" size={16} className="text-muted/70" /></Link>;
}
/** En la rama de prueba se pueden enseñar todos los cromos. Solo se ven: tu álbum no cambia. */
let verTodos = false;
export function AlbumScreen() {
  const [todos, setTodos] = useState(() => !!config().prueba && (verTodos ||= location.search.includes('todos=1'))), album = useStore((s) => s.album), grupos = useStore((s) => s.grupos), have = todos ? new Set(CROMOS.map((c) => c.id)) : tengo(album), full = have.size >= TOTAL, [see, setSee] = useState<string | null>(null), [open, setOpen] = useState<Sobre | null>(null), sobres = misSobres();
  return <Page wide title="Álbum de santos" back="/perfil" subtitle={`${have.size} de ${TOTAL} cromos`}>
    <div className="h-3 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-pop transition-[width] duration-700" style={{ width: `${(have.size / TOTAL) * 100}%` }} /></div>
    {sobres.length > 0 && <button onClick={() => setOpen(sobres[0])} className="hora-viva press mt-4 flex w-full items-center gap-4 rounded-3xl p-4 text-left text-tinta"><SobreIcon gold={sobres[0].gold} size={60} /><b className="flex-1 text-[16.5px] font-bold">{sobres.length > 1 ? `Abre tus ${sobres.length} sobres` : sobres[0].gold ? 'Abre tu sobre dorado' : 'Abre tu sobre'}</b><Icon name="chevron" size={18} /></button>}
    {!have.size && !sobres.length && <p className="mt-4 rounded-3xl bg-surface p-5 text-[15px] leading-relaxed">Está por estrenar. Cada vez que llegas a la Hora Zarzu de tu grupo, abres un sobre con un santo distinto. {grupos.length ? '' : <Link to="/grupos" className="font-semibold text-gold underline underline-offset-4">Entra en un grupo para empezar</Link>}</p>}
    {config().prueba && <Button kind="ghost" className="mt-4 w-full !border-2 !border-dashed !border-line" onClick={() => { verTodos = !todos; setTodos(verTodos); }}><Icon name={todos ? 'close' : 'image'} size={18} />{todos ? 'Volver a mi álbum' : 'Prueba: desbloquear los 60 cromos'}</Button>}
    {full && !todos && <p className="mt-4 rounded-3xl bg-pop-soft p-5 text-[15.5px] font-semibold leading-snug">¡Álbum completo! Tienes los {TOTAL} santos.</p>}
    {COLECCIONES.map((c) => { const n = c.cards.filter((x) => have.has(x.id)).length, done = n === c.cards.length; return <Section key={c.id} title={c.title} action={<span className={`text-[14px] font-semibold tabular ${done ? 'text-ok' : 'text-muted'}`}>{done ? 'Completa' : `${n} de ${c.cards.length}`}</span>}>
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-6">{c.cards.map((x) => <li key={x.id}><CromoMini id={x.id} got={have.has(x.id)} onClick={() => setSee(x.id)} /></li>)}</ul></Section>; })}
    {see && <CromoDialog id={see} onClose={() => setSee(null)} />}
    {open && <SobreDialog sobre={open} onClose={() => setOpen(null)} />}
  </Page>;
}
function CromoDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const c = cromo(id)!, box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', f); return () => { removeEventListener('keydown', f); repaint(); }; }, []); // eslint-disable-line
  return <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={c.name} className="fade-in fixed inset-0 z-50 overflow-y-auto bg-black/70 outline-none" onClick={onClose}><div className="flex min-h-full flex-col items-center justify-center gap-4 px-6 py-8">
    <div className="cromo-vuelta" onClick={(e) => e.stopPropagation()}><CromoFull id={id} /></div>
    <div className="flex w-full max-w-[19rem] flex-col gap-2" onClick={(e) => e.stopPropagation()}>
      {!['maria', 'miguel', 'gabriel', 'rafael'].includes(id) && <Button kind="ghost" onClick={() => { onClose(); navigate(`/descubrir/santos/${encodeURIComponent(c.id === 'edith' ? 'Santa Teresa Benedicta de la Cruz' : c.id === 'kolbe' ? 'San Maximiliano María Kolbe' : c.name)}`); }}>Conocer su vida</Button>}
      <button onClick={onClose} className="min-h-11 text-[15px] font-semibold text-white">Cerrar</button></div>
  </div></div>;
}
