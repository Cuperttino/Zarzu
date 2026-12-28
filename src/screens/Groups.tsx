// Grupos de oración: amigos que rezan juntos y se animan. Se entra con un código de 6 letras, sin cuentas.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, Icon, Input, Link, Notice, Page, Section, Spinner } from '../components/ui.tsx';
import { ago, askPrayer, avatarOf, cached, cheer, cheerPushOn, cheerPushSupported, onCheerPush, prayFor, removeAsk, waiting, disableCheerPush, enableCheerPush, createGroup, feedText, groupSettings, groupState, groupsAvailable, groupsStatus, joinGroup, leaveGroup, type GIntention, type GMember, type GState } from '../lib/groups.ts';
import { navigate, repaint } from '../lib/app.ts';
import { useCloud } from '../lib/puter.ts';
import { getState, useStore, type GroupRef } from '../lib/store.ts';
import { Avatar, groupColors } from '../components/GroupCard.tsx';
import { AvatarPicker } from '../components/AvatarPicker.tsx';
import { AVATARS } from '../data/avatares.ts';
import { streakOf } from '../lib/dates.ts';
import { haloOf, useGroup } from '../lib/hora.ts';
import { GroupWindow, MiniWindow } from '../components/GroupWindow.tsx';
import { HoraGroupCard } from '../components/HoraCards.tsx';

/** Mientras llega la configuración (por ejemplo, al abrir una invitación de WhatsApp) se espera; solo se avisa si de verdad no hay grupos. */
function Unavailable() {
  return <Page title="Grupos de oración" back="/oracion">{groupsStatus() === null ? <Spinner /> : <Notice>Los grupos de oración no están disponibles ahora mismo. Inténtalo dentro de un rato.</Notice>}</Page>;
}

// ---------- Lista: tus grupos, crear y unirse ----------
export function GroupsScreen({ joinCode }: { joinCode?: string }) {
  const grupos = useStore((s) => s.grupos), myName = useStore((s) => s.name), cloud = useCloud();
  const [mode, setMode] = useState<'none' | 'create' | 'join'>(joinCode ? 'join' : 'none');
  // Al abrir la lista se piden los números de cada grupo, para no enseñar los de la última vez.
  const [, fresh] = useState(0), codes = grupos.map((g) => g.code + g.member).join();
  useEffect(() => { if (!groupsAvailable()) return; let live = true; void Promise.all(getGroups().map((g) => groupState(g).catch(() => null))).then(() => live && fresh((n) => n + 1)); return () => { live = false; }; }, [codes]);
  const [offerAvatar] = useState(() => getState().avatar === null); // si ya tienes uno, no se vuelve a preguntar
  const [gname, setGname] = useState(''), [who, setWho] = useState(myName), [code, setCode] = useState(joinCode ?? ''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  // Quien llega con una invitación pone su nombre en la bienvenida: se aprovecha aquí para no pedírselo dos veces.
  useEffect(() => { if (myName) setWho((w) => w || myName); }, [myName]);
  if (groupsStatus() !== true) return <Unavailable />;
  const go = async () => {
    setBusy(true); setErr('');
    try { const g = mode === 'create' ? await createGroup(gname, who) : await joinGroup(code, who); navigate(`/grupos/${g.code}`); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return <Page title="Grupos de oración" back="/oracion" subtitle="Reza con tus amigos y animaos unos a otros">
    {grupos.length > 0 && <ul className="space-y-2.5">{grupos.map((g) => { const c = cached(g.code); return <li key={g.code}>
      <Link to={`/grupos/${g.code}`} className="brut press flex items-center gap-3 rounded-2xl bg-paper p-4">
        {c ? <MiniWindow st={c} size={54} /> : <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-pop text-tinta"><Icon name="flame" size={24} /></span>}
        <span className="min-w-0 flex-1"><b className="block text-[17px] font-bold">{g.name}</b><span className="text-[13.5px] text-muted">{c ? `${c.members.length} ${c.members.length === 1 ? 'persona' : 'personas'} · ${c.week.count} esta semana` : 'Abrir'}</span>{waiting(c).length > 0 && <span className="block text-[13.5px] font-semibold text-gold">{waiting(c).length === 1 ? '1 intención por la que rezar' : `${waiting(c).length} intenciones por las que rezar`}</span>}</span>
        <Icon name="chevron" size={16} />
      </Link></li>; })}</ul>}
    {!grupos.length && mode === 'none' && <div className="rounded-2xl bg-surface p-5 text-[15.5px] leading-relaxed">
      <p className="display text-[1.12rem] leading-none">Rezar juntos anima</p>
      <p className="mt-2 text-ink-2">Crea un grupo con tus amigos, tu familia o tu grupo de la parroquia. Cada vez que alguien reza o lee la Biblia en Zarzu, suma para todos y los demás lo ven.</p>
    </div>}
    {mode === 'none' && <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
      <Button onClick={() => setMode('create')} className="!min-h-14 text-[17px]"><Icon name="plus" size={20} />Crear un grupo</Button>
      <Button kind="ghost" onClick={() => setMode('join')} className="!min-h-14 text-[17px]"><Icon name="user" size={20} />Unirme con un código</Button>
    </div>}
    {mode !== 'none' && <Section title={mode === 'create' ? 'Nuevo grupo' : 'Unirme a un grupo'}>
      <div className="grid gap-3">
        {mode === 'create'
          ? <label className="block"><span className="text-[13px] font-medium text-muted">Nombre del grupo</span><Input value={gname} maxLength={40} onChange={(e) => setGname(e.target.value)} placeholder="Grupo joven, Familia, Catequesis…" /></label>
          : <label className="block"><span className="text-[13px] font-medium text-muted">Código del grupo</span><Input value={code} maxLength={6} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ej. K7M2QX" className="font-mono uppercase tracking-[.3em]" /></label>}
        <label className="block"><span className="text-[13px] font-medium text-muted">Tu nombre en el grupo</span><Input value={who} maxLength={30} onChange={(e) => setWho(e.target.value)} placeholder="Como te conocen tus amigos" /></label>
        {offerAvatar && <div><p className="mb-2.5 text-[13px] font-medium text-muted">Tu avatar</p><AvatarPicker name={who} /></div>}
      </div>
      {err && <p className="mt-3 text-[14.5px] font-semibold text-danger" role="alert">{err}</p>}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Button disabled={busy || !who.trim() || (mode === 'create' ? !gname.trim() : code.trim().length < 6)} onClick={go}>{busy ? 'Un momento…' : mode === 'create' ? 'Crear el grupo' : 'Unirme'}</Button>
        <Button kind="ghost" onClick={() => { setMode('none'); setErr(''); }}>Cancelar</Button>
      </div>
    </Section>}
    <p className="mt-8 flex items-start gap-2 text-[14px] leading-snug">{cloud.user
      ? <><Icon name="check" size={17} className="mt-0.5 shrink-0 text-ok" /><span>Tus grupos se sincronizan con Puter: los tienes en todos tus dispositivos.</span></>
      : <><Icon name="globe" size={17} className="mt-0.5 shrink-0 text-muted" /><span>¿Usas Zarzu en otro móvil o en la tablet? <Link to="/perfil/ajustes" className="font-bold underline">Conecta Puter en Ajustes</Link> y tendrás tus grupos en todos.</span></>}</p>
    <p className="mt-6 text-[13px] leading-relaxed text-muted">En un grupo, los demás ven tu nombre, cuántas veces rezas, lo último que has rezado o leído y las intenciones que escribas. No hay chat, y puedes salir cuando quieras. Para entrar no hace falta cuenta: basta el código.</p>
  </Page>;
}

// ---------- Un grupo ----------
export function GroupScreen({ code }: { code: string }) {
  const g = useStore((s) => s.grupos.find((x) => x.code === code)), { st, err, reload, apply } = useGroup(g);
  const myAvatar = useStore((s) => s.avatar); // al cambiarlo se repinta la lista
  const [ask, setAsk] = useState(false), [share, setShare] = useState<boolean | null>(null), [copied, setCopied] = useState(false);
  if (groupsStatus() !== true) return <Unavailable />;
  if (!g) return <GroupsScreen joinCode={code} />;
  if (!st) return <Page title={g.name} back="/grupos">{err ? <Notice>{err}</Notice> : <Spinner />}</Page>;
  const me = st.members.find((m) => m.id === st.me), pct = Math.min(1, st.week.count / st.week.goal), shareOn = share ?? me?.shareReading ?? true, color = groupColors(st);
  const invite = async () => {
    const url = `${location.origin}/grupos/unirse/${st.group.code}`, text = `Únete a mi grupo de oración «${st.group.name}» en Zarzu. Código: ${st.group.code}`;
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch {}
  };
  return <Page wide title={st.group.name} back="/grupos">
    {err && <p role="status" className="mb-3 text-[14px] text-warn">{err} Mientras, ves lo último guardado.</p>}
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start lg:gap-10">
      <div>
        <section className="feature rounded-3xl p-5" aria-label="La vidriera de hoy">
          <h2 className="mb-3 text-[1.2rem]">La vidriera de hoy</h2>
          <GroupWindow st={st} />
          <div className="mt-6 rounded-2xl bg-deep-2 p-4">
            <p className="flex items-baseline justify-between gap-3 text-[14.5px]"><span><b className="text-[17px] font-semibold">{st.week.count}</b> {st.week.count === 1 ? 'vez' : 'veces'} esta semana</span><span className="text-on-deep-2">Meta: {st.week.goal}</span></p>
            <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-black/25"><div className="h-full rounded-full bg-pop transition-all duration-700" style={{ width: `${pct * 100}%` }} /></div>
            <p className="mt-2.5 text-[13px] leading-snug text-on-deep-2">{pct >= 1 ? '¡Meta de la semana cumplida! ' : ''}Cada oración, rosario, evangelio o capítulo de la Biblia enciende un cristal y suma uno. Desde que empezasteis: {st.total}.</p>
          </div>
        </section>
        <HoraGroupCard st={st} />
        {myAvatar === null && !me?.avatar && <Link to={`/grupos/${st.group.code}/${st.me}`} className="press tile mt-3 flex items-center gap-3.5 rounded-3xl p-4">
          <span aria-hidden="true" className="flex -space-x-3">{['paloma', 'maria', 'vela'].map((id) => <Avatar key={id} name="" id={id} size={40} />)}</span>
          <span className="min-w-0 flex-1"><b className="block text-[15.5px] font-semibold">Elige tu avatar</b><span className="block text-[13px] text-muted">Hay {AVATARS.length} para salir con algo más que tu inicial</span></span><Icon name="chevron" size={16} className="text-muted/70" />
        </Link>}
        <Intentions g={g} st={st} onState={apply} />
        <Section title="Lo último">
          {!st.feed.length && <p className="text-[15px] text-muted">Todavía no hay nada. Reza algo en Zarzu y aparecerá aquí.</p>}
          <ul className="space-y-1">{st.feed.slice(0, 25).map((f, i) => <li key={i} className="flex items-start gap-3 rounded-xl py-2">
            <Avatar name={f.name} id={avatarOf(st, f.m)} size={36} color={color(f.m, f.name)} />
            <p className="min-w-0 flex-1 text-[15px] leading-snug"><Link to={`/grupos/${st.group.code}/${f.m}`} className="font-bold">{f.m === st.me ? 'Tú' : f.name}</Link> {feedText(f, st.me)}{f.type === 'cheer' && <Icon name="heart" size={14} className="ml-1 inline text-danger" />}<span className="block text-[12.5px] text-muted">{ago(f.at)}</span></p>
          </li>)}</ul>
        </Section>
      </div>
      <div className="mt-2 lg:mt-0">
        <Section title={`${st.members.length} ${st.members.length === 1 ? 'persona' : 'personas'}`} className="lg:!mt-0">
          <p className="-mt-1 mb-3 flex items-center gap-1.5 text-[13.5px] text-muted"><Icon name="flame" size={16} fill className="text-[color:var(--flame)]" />Días seguidos de cada uno en Zarzu</p>
          <ul className="space-y-2">{st.members.map((m) => <li key={m.id}><MemberRow m={m} code={st.group.code} me={m.id === st.me} color={color(m.id, m.name)} avatar={avatarOf(st, m.id)} halo={haloOf(st, m.id)} /></li>)}</ul>
          <Button kind="ghost" className="mt-4 w-full" onClick={invite}><Icon name="share" size={18} />{copied ? 'Invitación copiada' : 'Invitar amigos'}</Button>
          <p className="mt-2 text-center text-[13px] text-muted">Código del grupo: <b className="font-mono text-[15px] tracking-[.25em] text-ink">{st.group.code}</b></p>
        </Section>
        <Section title="Ajustes">
          <Link to={`/grupos/${st.group.code}/${st.me}`} className="mb-4 flex min-h-11 items-center justify-between gap-3 text-[15px]"><span>Cambiar mi avatar</span><Avatar name={me?.name ?? ''} id={avatarOf(st, st.me)} size={36} color={color(st.me, me?.name ?? '')} /></Link>
          <CheerPush />
          <Link to={`/grupos/${st.group.code}/hora`} className="mt-3 flex min-h-11 items-center justify-between gap-3 text-[15px]"><span>Avisos de la Hora Zarzu</span><Icon name="chevron" size={16} className="text-muted/70" /></Link>
          <label className="mt-4 flex items-center justify-between gap-3 text-[15px]"><span>Que vean lo que leo de la Biblia</span>
            <input type="checkbox" checked={shareOn} onChange={(e) => { setShare(e.target.checked); void groupSettings(g, { shareReading: e.target.checked }).then(reload); }} className="size-6 accent-[var(--pop)]" /></label>
          <div className="mt-5">{!ask ? <Button kind="ghost" onClick={() => setAsk(true)}><Icon name="close" size={18} />Salir del grupo</Button>
            : <div className="flex flex-wrap items-center gap-2"><span className="text-[14.5px]">¿Seguro?</span><Button onClick={() => { void leaveGroup(g).then(() => navigate('/grupos')); }}>Sí, salir</Button><Button kind="ghost" onClick={() => setAsk(false)}>Cancelar</Button></div>}</div>
        </Section>
      </div>
    </div>
  </Page>;
}

// ---------- Intenciones ----------
const names = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`);
/** Lo que cada uno pide que recen los demás. «Rezo por esto» avisa a quien lo pidió. */
function Intentions({ g, st, onState }: { g: GroupRef; st: GState; onState: (d: GState) => void }) {
  const list = st.intentions ?? [], mine = list.filter((x) => x.m === st.me).length, firstMine = list.find((x) => x.m === st.me);
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), lock = useRef(false);
  const send = async () => {
    if (lock.current || text.trim().length < 3) return; lock.current = true; (document.activeElement as HTMLElement | null)?.blur(); setBusy(true); setErr('');
    try { onState(await askPrayer(g, text)); setText(''); setOpen(false); } catch (e) { setErr((e as Error).message); } finally { lock.current = false; setBusy(false); repaint(); }
  };
  return <Section title="Intenciones">
    {!list.length && !open && <p className="text-[15px] leading-snug text-muted">¿Hay algo por lo que quieras que recen? Pídelo aquí y verás quién reza por ello.</p>}
    {list.length > 0 && <ul className="space-y-2.5">{list.map((x) => <Intention key={x.id} x={x} g={g} st={st} onState={onState} offer={x === firstMine} />)}</ul>}
    {open ? <form className="mt-4 rounded-3xl bg-surface p-4" onSubmit={(e) => { e.preventDefault(); void send(); }}>
      <label className="block text-[15px] font-semibold" htmlFor="intencion">¿Por qué quieres que recen?</label>
      <textarea id="intencion" value={text} maxLength={160} rows={3} onChange={(e) => setText(e.target.value)} placeholder="Rezad por mi abuela" className="mt-2 w-full resize-none rounded-2xl bg-paper p-3.5 text-[16px] leading-snug text-ink" />
      <p className="mt-1.5 text-[13px] leading-snug text-muted">La verá todo el grupo durante 30 días, o hasta que la quites. Cuida lo que cuentas de otras personas.</p>
      {err && <p className="mt-2 text-[14.5px] font-semibold text-danger" role="alert">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-2.5"><Button disabled={text.trim().length < 3} aria-busy={busy}>{busy ? 'Un momento…' : 'Pedir oración'}</Button><Button type="button" kind="ghost" onClick={() => { setOpen(false); setErr(''); }}>Cancelar</Button></div>
    </form> : mine < 3 && <Button kind="ghost" className="mt-4 w-full" onClick={() => setOpen(true)}><Icon name="plus" size={18} />Pedir oración</Button>}
  </Section>;
}
function Intention({ x, g, st, onState, offer }: { x: GIntention; g: GroupRef; st: GState; onState: (d: GState) => void; offer: boolean }) {
  const own = x.m === st.me, others = x.prays.filter((id) => id !== st.me).map((id) => st.members.find((m) => m.id === id)?.name).filter((n): n is string => !!n), iPrayed = x.prays.includes(st.me);
  const [busy, setBusy] = useState(false), [note, setNote] = useState(''), [ask, setAsk] = useState(false), lock = useRef(false), push = useSyncExternalStore(onCheerPush, cheerPushOn);
  const run = async (f: () => Promise<void>) => {
    if (lock.current) return; lock.current = true; (document.activeElement as HTMLElement | null)?.blur(); setBusy(true); setNote('');
    try { await f(); } catch (e) { setNote((e as Error).message); } finally { lock.current = false; setBusy(false); repaint(); }
  };
  const pray = () => run(async () => { const r = await prayFor(g, x.id); onState(r.st); setNote(r.notified ? `A ${x.name} le acaba de llegar un aviso.` : `${x.name} lo verá en el grupo.`); });
  return <li className="rounded-3xl bg-surface p-4">
    <div className="flex items-start gap-3"><Avatar name={x.name} id={avatarOf(st, x.m)} size={40} color={groupColors(st)(x.m, x.name)} />
      <div className="min-w-0 flex-1"><p className="text-[13px] text-muted">{own ? 'Tú' : x.name}, {ago(x.at)}</p><p className="mt-0.5 break-words text-[17px] font-medium leading-snug">{x.text}</p></div></div>
    <p className="mt-3 text-[13.5px] leading-snug text-muted">{own
      ? others.length ? <><b className="font-semibold text-ink">{names(others)}</b> {others.length === 1 ? 'ha rezado' : 'han rezado'} por esto.</> : 'Todavía no ha rezado nadie. Lo verás aquí.'
      : others.length || iPrayed ? <>Rezan por esto: <b className="font-semibold text-ink">{names([...others, ...(iPrayed ? ['tú'] : [])])}</b></> : 'Todavía no ha rezado nadie.'}</p>
    {own ? <div className="mt-3 flex flex-wrap items-center gap-2">
      {offer && !push && cheerPushSupported() && <Button kind="ghost" onClick={() => run(async () => { const e = await enableCheerPush(); setNote(e ?? 'Hecho. Te avisaremos en este dispositivo.'); })}><Icon name="bell" size={17} />Avisarme cuando recen</Button>}
      {ask ? <><span className="text-[14.5px]">¿Quitarla?</span><Button onClick={() => run(async () => onState(await removeAsk(g, x.id)))}>Sí, quitar</Button><Button kind="ghost" onClick={() => setAsk(false)}>No</Button></> : <button onClick={() => setAsk(true)} className="min-h-11 px-2 text-[14.5px] font-medium text-muted underline underline-offset-4">Quitar</button>}
    </div> : x.mine ? <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1"><span className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ok"><Icon name="check" size={18} />Hoy rezas por esto</span><Link to="/oracion/padre-nuestro" className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-gold">Rezar un padrenuestro<Icon name="chevron" size={14} /></Link></div>
      : <Button className="mt-3 w-full" aria-busy={busy} onClick={pray}><Icon name="pray" size={19} />{busy ? 'Un momento…' : 'Rezo por esto'}</Button>}
    {note && <p role="status" className="mt-2 text-[13.5px] leading-snug text-muted">{note}</p>}
  </li>;
}

/** Avisos en este dispositivo cuando alguien de tus grupos te anima o reza por ti. */
function CheerPush() {
  const on = useSyncExternalStore(onCheerPush, cheerPushOn), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const toggle = async (v: boolean) => {
    setBusy(true); setMsg('');
    if (v) { const e = await enableCheerPush(); if (e) setMsg(e); } else await disableCheerPush();
    setBusy(false);
  };
  return <div>
    <label className="flex items-center justify-between gap-3 text-[15px]"><span>Avisarme cuando me animen o recen por mí<span className="block text-[12.5px] text-muted">Una notificación en este dispositivo</span></span>
      <input type="checkbox" checked={on} disabled={busy} onChange={(e) => void toggle(e.target.checked)} className="size-6 accent-[var(--pop)]" /></label>
    {msg && <p className="mt-2 text-[13.5px] leading-snug text-danger" role="alert">{msg}</p>}
  </div>;
}

/** La racha de Zarzu de alguien: días seguidos rezando o leyendo, la misma que ve en su app. */
export function RachaPill({ n, big }: { n: number; big?: boolean }) {
  return <span className={`inline-flex items-center justify-center gap-1 rounded-full font-extrabold tabular ${big ? 'h-11 px-4 text-[19px]' : 'h-9 min-w-[3.6rem] pl-2 pr-3 text-[16.5px]'} ${n ? 'bg-pop-soft' : 'bg-sand text-muted'}`}><Icon name="flame" size={big ? 22 : 18} fill={n > 0} className={n ? 'text-[color:var(--flame)]' : ''} />{n}</span>;
}
function MemberRow({ m, code, me, color, avatar, halo }: { m: GMember; code: string; me: boolean; color: string; avatar?: string; halo: number }) {
  const racha = me ? Math.max(m.racha ?? m.streak, myStreak()) : m.racha ?? m.streak;
  return <Link to={`/grupos/${code}/${m.id}`} label={`${m.name}${me ? ' (tú)' : ''}. Racha: ${racha} ${racha === 1 ? 'día' : 'días'}. ${m.week} ${m.week === 1 ? 'vez' : 'veces'} esta semana`} className="press hoverable flex items-center gap-3 rounded-2xl bg-surface p-3">
    <Avatar name={m.name} id={avatar} color={color} halo={halo} />
    <span className="min-w-0 flex-1"><b className="block truncate text-[15.5px] font-bold">{m.name}{me && <span className="font-medium text-muted"> (tú)</span>}</b>
      <span className="block truncate text-[13px] text-muted">{m.lastAt ? `${ago(m.lastAt)} · ${m.lastLabel}` : 'Aún no ha rezado en el grupo'}</span></span>
    <span className="shrink-0 text-right"><RachaPill n={racha} /><span className="mt-1 block text-[11.5px] text-muted">{m.week} esta semana</span></span>
  </Link>;
}

// ---------- Perfil de un miembro ----------
export function MemberScreen({ code, id }: { code: string; id: string }) {
  const g = useStore((s) => s.grupos.find((x) => x.code === code)), { st, reload } = useGroup(g); useStore((s) => s.avatar);
  const [cheered, setCheered] = useState<{ ok: boolean; text: string } | null>(null), [busy, setBusy] = useState(false), sending = useRef(false);
  if (!g) return <GroupsScreen joinCode={code} />;
  const m = st?.members.find((x) => x.id === id);
  if (!st) return <Page title="Perfil" back={`/grupos/${code}`}><Spinner /></Page>;
  if (!m) return <Page title="Perfil" back={`/grupos/${code}`}><Notice>Esta persona ya no está en el grupo.</Notice></Page>;
  const mine = st.feed.filter((f) => f.m === id && f.type === 'act' && f.kind !== 'created' && f.kind !== 'joined').slice(0, 10), isMe = id === st.me;
  // En el iPhone, desactivar el botón que acabas de tocar mientras la página cambia podía dejar la pantalla
  // sin pintar hasta el siguiente toque. Ahora el botón no se desactiva (se evita el doble toque con `sending`),
  // se cambia por un mensaje fijo al terminar y se fuerza a Safari a volver a pintar.
  const doCheer = async () => {
    if (sending.current) return; sending.current = true; (document.activeElement as HTMLElement | null)?.blur(); setBusy(true);
    try { const r = await cheer(g, id); setCheered({ ok: true, text: r.notified ? 'Le acaba de llegar un aviso al móvil.' : 'Lo verá en el grupo.' }); void Promise.resolve(reload()).then(repaint); }
    catch (e) { setCheered({ ok: false, text: (e as Error).message }); }
    finally { setBusy(false); sending.current = false; repaint(); }
  };
  const [book, ch] = m.reading?.ref.split('.') ?? [], racha = isMe ? Math.max(m.racha ?? m.streak, myStreak()) : m.racha ?? m.streak;
  return <Page title={isMe ? `${m.name} (tú)` : m.name} back={`/grupos/${code}`} subtitle={`En «${st.group.name}» desde ${new Date(m.joined).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`}>
    <div className="flex items-center gap-6 pt-3" style={{ '--halo-hueco': 'var(--paper)' } as React.CSSProperties}><Avatar name={m.name} id={avatarOf(st, m.id)} size={72} color={groupColors(st)(m.id, m.name)} halo={haloOf(st, m.id)} />
      <div className="grid flex-1 grid-cols-3 gap-2 text-center">
        {[[m.week, 'esta semana'], [m.total, 'en total'], [racha, racha === 1 ? 'día de racha' : 'días de racha']].map(([n, l]) => <div key={l as string} className="rounded-2xl bg-surface py-3"><b className="display block text-[1.24rem] leading-none">{n}</b><span className="text-[11.5px] text-muted">{l}</span></div>)}
      </div>
    </div>
    {isMe && <Section title="Tu avatar"><p className="-mt-1 mb-4 text-[14.5px] leading-snug text-muted">Toca uno y lo verán en todos tus grupos.</p><AvatarPicker name={m.name} color={groupColors(st)(m.id, m.name)} current={m.avatar} /></Section>}
    <Section title={isMe ? 'Lo último que has leído de la Biblia' : 'Lo último que ha leído de la Biblia'}>
      {m.reading ? <div className="brut rounded-2xl bg-pop-soft p-4">
        <p className="display text-[1.24rem] leading-none">{m.reading.label}</p>
        <p className="mt-1 text-[13.5px] text-muted">{ago(m.reading.at)}</p>
        {!isMe && <Link to={`/biblia/${book}/${ch}`} className="press mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-paper px-4 text-[15px] font-bold"><Icon name="book" size={18} />Leerlo tú también</Link>}
      </div> : <p className="text-[15px] text-muted">{isMe ? 'Todavía no has leído la Biblia en Zarzu desde que estás en el grupo.' : m.shareReading ? 'Todavía no ha leído la Biblia en Zarzu desde que está en el grupo.' : 'Ha preferido no compartir lo que lee de la Biblia.'}</p>}
    </Section>
    <Section title={isMe ? 'Lo último que has rezado' : 'Lo último que ha rezado'}>
      {mine.length ? <ul className="divide-y divide-line">{mine.map((f, i) => <li key={i} className="flex justify-between gap-3 py-2.5 text-[15px]"><span>{feedText(f).replace(/^ha /, '').replace(/^./, (c) => c.toUpperCase())}</span><span className="shrink-0 text-[13px] text-muted">{ago(f.at)}</span></li>)}</ul>
        : <p className="text-[15px] text-muted">Nada todavía.</p>}
    </Section>
    {!isMe && <div className="mt-8">{cheered
      ? <div role="status" className="flex items-center gap-3 rounded-2xl border-2 border-line bg-surface p-4">
          <Icon name="heart" size={24} className={`shrink-0 ${cheered.ok ? 'text-danger' : 'text-muted'}`} />
          <p className="text-[15px] leading-snug">{cheered.ok ? <><b>¡Has animado a {m.name}!</b> {cheered.text}</> : cheered.text}</p>
        </div>
      : <Button className="w-full !min-h-14 text-[17px]" aria-busy={busy} onClick={doCheer}><Icon name="heart" size={20} />{busy ? 'Enviando ánimo…' : `Animar a ${m.name}`}</Button>}</div>}
  </Page>;
}

/** Tu racha tal como la ves en Hoy. */
const myStreak = () => streakOf(new Set(getState().activity.map((a) => a.day)));
export const getGroups = () => getState().grupos;
