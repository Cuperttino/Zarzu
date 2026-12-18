// Grupos de oración: amigos que rezan juntos y se animan. Se entra con un código de 6 letras, sin cuentas.
import { useEffect, useRef, useState } from 'react';
import { Button, Icon, Input, Link, Notice, Page, Section, Spinner } from '../components/ui.tsx';
import { ago, cached, cheer, cheerPushOn, disableCheerPush, enableCheerPush, createGroup, feedText, groupSettings, groupState, groupsAvailable, joinGroup, leaveGroup, type GMember, type GState } from '../lib/groups.ts';
import { navigate } from '../lib/app.ts';
import { useCloud } from '../lib/puter.ts';
import { getState, useStore, type GroupRef } from '../lib/store.ts';
import { hash } from '../lib/verses.ts';

const COLORS = ['#2b3bff', '#b3004f', '#1d6b45', '#5b2a86', '#ff6a1f', '#0e6f82', '#a3742a', '#c8102e'];
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
  return <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full border-2 border-[var(--edge)] font-black text-white" style={{ width: size, height: size, background: COLORS[hash(name) % COLORS.length], fontSize: size * .38 }}>{ini}</span>;
}

/** Estado de un grupo: lo guardado al instante y lo nuevo cada 30 segundos mientras la pantalla está abierta. */
function useGroup(g: GroupRef | undefined) {
  const [st, setSt] = useState<GState | null>(() => (g ? cached(g.code) : null)), [err, setErr] = useState('');
  useEffect(() => {
    if (!g) return;
    let live = true;
    const load = () => groupState(g).then((d) => { if (live) { setSt(d); setErr(''); } }).catch((e: Error) => live && setErr(e.message));
    void load(); const t = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 30000);
    return () => { live = false; clearInterval(t); };
  }, [g?.code, g?.member]); // eslint-disable-line
  return { st, err, reload: () => g && groupState(g).then(setSt).catch(() => {}) };
}

/** Obliga a Safari (iPhone/iPad) a volver a pintar la pantalla: a veces, tras cambiar la página sin que la
 *  toques, se queda del color del fondo hasta el siguiente toque. Un desplazamiento de 1 px lo despierta. */
function repaint() {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const y = window.scrollY; window.scrollTo(window.scrollX, y + 1); window.scrollTo(window.scrollX, y);
    const root = document.documentElement; root.style.transform = 'translateZ(0)';
    requestAnimationFrame(() => { root.style.transform = ''; });
  }));
}

function Unavailable() {
  return <Page title="Grupos de oración" back="/oracion"><Notice>Los grupos de oración todavía no están activados en este servidor.</Notice></Page>;
}

// ---------- Lista: tus grupos, crear y unirse ----------
export function GroupsScreen({ joinCode }: { joinCode?: string }) {
  const grupos = useStore((s) => s.grupos), myName = useStore((s) => s.name), cloud = useCloud();
  const [mode, setMode] = useState<'none' | 'create' | 'join'>(joinCode ? 'join' : 'none');
  // Al abrir la lista se piden los números de cada grupo, para no enseñar los de la última vez.
  const [, fresh] = useState(0), codes = grupos.map((g) => g.code + g.member).join();
  useEffect(() => { if (!groupsAvailable()) return; let live = true; void Promise.all(getGroups().map((g) => groupState(g).catch(() => null))).then(() => live && fresh((n) => n + 1)); return () => { live = false; }; }, [codes]);
  const [gname, setGname] = useState(''), [who, setWho] = useState(myName), [code, setCode] = useState(joinCode ?? ''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  if (!groupsAvailable()) return <Unavailable />;
  const go = async () => {
    setBusy(true); setErr('');
    try { const g = mode === 'create' ? await createGroup(gname, who) : await joinGroup(code, who); navigate(`/grupos/${g.code}`); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return <Page title="Grupos de oración" back="/oracion" subtitle="Reza con tus amigos y animaos unos a otros">
    {grupos.length > 0 && <ul className="space-y-2.5">{grupos.map((g) => { const c = cached(g.code); return <li key={g.code}>
      <Link to={`/grupos/${g.code}`} className="brut press flex items-center gap-3 rounded-2xl bg-paper p-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-pop text-[#111]"><Icon name="flame" size={24} /></span>
        <span className="min-w-0 flex-1"><b className="block text-[17px] font-bold">{g.name}</b><span className="text-[13.5px] text-muted">{c ? `${c.members.length} ${c.members.length === 1 ? 'persona' : 'personas'} · ${c.week.count} esta semana` : 'Abrir'}</span></span>
        <Icon name="chevron" size={16} />
      </Link></li>; })}</ul>}
    {!grupos.length && mode === 'none' && <div className="rounded-2xl bg-surface p-5 text-[15.5px] leading-relaxed">
      <p className="display text-[1.8rem] leading-none">Rezar juntos anima</p>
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
      </div>
      {err && <p className="mt-3 text-[14.5px] font-semibold text-[#c8102e]" role="alert">{err}</p>}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Button disabled={busy || !who.trim() || (mode === 'create' ? !gname.trim() : code.trim().length < 6)} onClick={go}>{busy ? 'Un momento…' : mode === 'create' ? 'Crear el grupo' : 'Unirme'}</Button>
        <Button kind="ghost" onClick={() => { setMode('none'); setErr(''); }}>Cancelar</Button>
      </div>
    </Section>}
    <p className="mt-8 flex items-start gap-2 text-[14px] leading-snug">{cloud.user
      ? <><Icon name="check" size={17} className="mt-0.5 shrink-0 text-[#1d6b45]" /><span>Tus grupos se sincronizan con Puter: los tienes en todos tus dispositivos.</span></>
      : <><Icon name="globe" size={17} className="mt-0.5 shrink-0 text-muted" /><span>¿Usas Zarzu en otro móvil o en la tablet? <Link to="/perfil/ajustes" className="font-bold underline">Conecta Puter en Ajustes</Link> y tendrás tus grupos en todos.</span></>}</p>
    <p className="mt-6 text-[13px] leading-relaxed text-muted">En un grupo, los demás ven tu nombre, cuántas veces rezas y lo último que has rezado o leído. No hay chat ni mensajes, y puedes salir cuando quieras. Para entrar no hace falta cuenta: basta el código.</p>
  </Page>;
}

// ---------- Un grupo ----------
export function GroupScreen({ code }: { code: string }) {
  const g = useStore((s) => s.grupos.find((x) => x.code === code)), { st, err, reload } = useGroup(g);
  const [ask, setAsk] = useState(false), [share, setShare] = useState<boolean | null>(null), [copied, setCopied] = useState(false);
  if (!groupsAvailable()) return <Unavailable />;
  if (!g) return <GroupsScreen joinCode={code} />;
  if (!st) return <Page title={g.name} back="/grupos">{err ? <Notice>{err}</Notice> : <Spinner />}</Page>;
  const me = st.members.find((m) => m.id === st.me), pct = Math.min(1, st.week.count / st.week.goal), shareOn = share ?? me?.shareReading ?? true;
  const invite = async () => {
    const url = `${location.origin}/grupos/unirse/${st.group.code}`, text = `Únete a mi grupo de oración «${st.group.name}» en Zarzu. Código: ${st.group.code}`;
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch {}
  };
  return <Page wide title={st.group.name} back="/grupos">
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start lg:gap-10">
      <div>
        <div className="brut relative overflow-hidden rounded-2xl bg-blue p-5 text-white">
          <p className="text-[13px] font-bold uppercase tracking-wide text-sun">Esta semana</p>
          <p className="mt-1 flex items-baseline gap-2"><span className="display text-[4.2rem] leading-none text-sun">{st.week.count}</span><span className="text-[17px] font-semibold">{st.week.count === 1 ? 'vez hemos rezado' : 'veces hemos rezado'}</span></p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-sun transition-all duration-700" style={{ width: `${pct * 100}%` }} /></div>
          <p className="mt-2 text-[13.5px] text-[#dfe3ff]">{pct >= 1 ? '¡Meta de la semana cumplida! Seguid así.' : `Meta: ${st.week.goal} (una al día cada uno) · Desde que empezasteis: ${st.total}`}</p>
          <p className="mt-1 text-[12.5px] text-[#dfe3ff]/80">Cada oración, rosario, evangelio o capítulo de la Biblia suma uno.</p>
        </div>
        <Section title="Lo último">
          {!st.feed.length && <p className="text-[15px] text-muted">Todavía no hay nada. Reza algo en Zarzu y aparecerá aquí.</p>}
          <ul className="space-y-1">{st.feed.slice(0, 25).map((f, i) => <li key={i} className="flex items-start gap-3 rounded-xl py-2">
            <Avatar name={f.name} size={36} />
            <p className="min-w-0 flex-1 text-[15px] leading-snug"><Link to={`/grupos/${st.group.code}/${f.m}`} className="font-bold">{f.m === st.me ? 'Tú' : f.name}</Link> {feedText(f, st.me)}{f.type === 'cheer' && <Icon name="heart" size={14} className="ml-1 inline text-[#c8102e]" />}<span className="block text-[12.5px] text-muted">{ago(f.at)}</span></p>
          </li>)}</ul>
        </Section>
      </div>
      <div className="mt-2 lg:mt-0">
        <Section title={`${st.members.length} ${st.members.length === 1 ? 'persona' : 'personas'}`} className="lg:!mt-0">
          <ul className="space-y-2">{st.members.map((m) => <li key={m.id}><MemberRow m={m} code={st.group.code} me={m.id === st.me} /></li>)}</ul>
          <Button kind="ghost" className="mt-4 w-full" onClick={invite}><Icon name="share" size={18} />{copied ? 'Invitación copiada' : 'Invitar amigos'}</Button>
          <p className="mt-2 text-center text-[13px] text-muted">Código del grupo: <b className="font-mono text-[15px] tracking-[.25em] text-ink">{st.group.code}</b></p>
        </Section>
        <Section title="Ajustes">
          <CheerPush />
          <label className="mt-4 flex items-center justify-between gap-3 text-[15px]"><span>Que vean lo que leo de la Biblia</span>
            <input type="checkbox" checked={shareOn} onChange={(e) => { setShare(e.target.checked); void groupSettings(g, { shareReading: e.target.checked }).then(reload); }} className="size-6 accent-[var(--pop)]" /></label>
          <div className="mt-5">{!ask ? <Button kind="ghost" onClick={() => setAsk(true)}><Icon name="close" size={18} />Salir del grupo</Button>
            : <div className="flex flex-wrap items-center gap-2"><span className="text-[14.5px]">¿Seguro?</span><Button onClick={() => { void leaveGroup(g).then(() => navigate('/grupos')); }}>Sí, salir</Button><Button kind="ghost" onClick={() => setAsk(false)}>Cancelar</Button></div>}</div>
        </Section>
      </div>
    </div>
  </Page>;
}

/** Avisos en este dispositivo cuando alguien de tus grupos te anima. */
function CheerPush() {
  const [on, setOn] = useState(cheerPushOn), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const toggle = async (v: boolean) => {
    setBusy(true); setMsg('');
    if (v) { const e = await enableCheerPush(); setOn(!e); if (e) setMsg(e); } else { await disableCheerPush(); setOn(false); }
    setBusy(false);
  };
  return <div>
    <label className="flex items-center justify-between gap-3 text-[15px]"><span>Avisarme cuando me animen<span className="block text-[12.5px] text-muted">Una notificación en este dispositivo</span></span>
      <input type="checkbox" checked={on} disabled={busy} onChange={(e) => void toggle(e.target.checked)} className="size-6 accent-[var(--pop)]" /></label>
    {msg && <p className="mt-2 text-[13.5px] leading-snug text-[#c8102e]" role="alert">{msg}</p>}
  </div>;
}

function MemberRow({ m, code, me }: { m: GMember; code: string; me: boolean }) {
  return <Link to={`/grupos/${code}/${m.id}`} className="press hoverable flex items-center gap-3 rounded-2xl border-2 border-line p-3">
    <Avatar name={m.name} />
    <span className="min-w-0 flex-1"><b className="block truncate text-[15.5px] font-bold">{m.name}{me && <span className="font-medium text-muted"> (tú)</span>}</b>
      <span className="block truncate text-[13px] text-muted">{m.lastAt ? `${ago(m.lastAt)} · ${m.lastLabel}` : 'Aún no ha rezado en el grupo'}</span></span>
    <span className="text-right"><b className="block text-[18px] font-black tabular">{m.week}</b><span className="text-[11px] text-muted">semana</span></span>
  </Link>;
}

// ---------- Perfil de un miembro ----------
export function MemberScreen({ code, id }: { code: string; id: string }) {
  const g = useStore((s) => s.grupos.find((x) => x.code === code)), { st, reload } = useGroup(g);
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
    try { const r = await cheer(g, id); setCheered({ ok: true, text: r.notified ? 'Le acaba de llegar un aviso al móvil.' : 'Lo verá en el grupo.' }); void reload().then(repaint); }
    catch (e) { setCheered({ ok: false, text: (e as Error).message }); }
    finally { setBusy(false); sending.current = false; repaint(); }
  };
  const [book, ch] = m.reading?.ref.split('.') ?? [];
  return <Page title={isMe ? `${m.name} (tú)` : m.name} back={`/grupos/${code}`} subtitle={`En «${st.group.name}» desde ${new Date(m.joined).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`}>
    <div className="flex items-center gap-4"><Avatar name={m.name} size={72} />
      <div className="grid flex-1 grid-cols-3 gap-2 text-center">
        {[[m.week, 'esta semana'], [m.total, 'en total'], [m.streak, m.streak === 1 ? 'día seguido' : 'días seguidos']].map(([n, l]) => <div key={l as string} className="rounded-2xl bg-surface py-3"><b className="display block text-[2rem] leading-none">{n}</b><span className="text-[11.5px] text-muted">{l}</span></div>)}
      </div>
    </div>
    <Section title="Lo último que ha leído de la Biblia">
      {m.reading ? <div className="brut rounded-2xl bg-pop-soft p-4">
        <p className="display text-[2rem] leading-none">{m.reading.label}</p>
        <p className="mt-1 text-[13.5px] text-muted">{ago(m.reading.at)}</p>
        {!isMe && <Link to={`/biblia/${book}/${ch}`} className="press mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-[var(--edge)] bg-paper px-4 text-[15px] font-bold"><Icon name="book" size={18} />Leerlo tú también</Link>}
      </div> : <p className="text-[15px] text-muted">{m.shareReading ? 'Todavía no ha leído la Biblia en Zarzu desde que está en el grupo.' : 'Ha preferido no compartir lo que lee de la Biblia.'}</p>}
    </Section>
    <Section title="Lo último que ha rezado">
      {mine.length ? <ul className="divide-y divide-line">{mine.map((f, i) => <li key={i} className="flex justify-between gap-3 py-2.5 text-[15px]"><span>{feedText(f).replace(/^ha /, '').replace(/^./, (c) => c.toUpperCase())}</span><span className="shrink-0 text-[13px] text-muted">{ago(f.at)}</span></li>)}</ul>
        : <p className="text-[15px] text-muted">Nada todavía.</p>}
    </Section>
    {!isMe && <div className="mt-8">{cheered
      ? <div role="status" className="flex items-center gap-3 rounded-2xl border-2 border-line bg-surface p-4">
          <Icon name="heart" size={24} className={`shrink-0 ${cheered.ok ? 'text-[#c8102e]' : 'text-muted'}`} />
          <p className="text-[15px] leading-snug">{cheered.ok ? <><b>¡Has animado a {m.name}!</b> {cheered.text}</> : cheered.text}</p>
        </div>
      : <Button className="w-full !min-h-14 text-[17px]" aria-busy={busy} onClick={doCheer}><Icon name="heart" size={20} />{busy ? 'Enviando ánimo…' : `Animar a ${m.name}`}</Button>}</div>}
  </Page>;
}

/** Tarjeta pequeña del Inicio cuando estás en algún grupo. */
export function GroupsHomeCard() {
  const grupos = useStore((s) => s.grupos);
  if (!grupos.length || !groupsAvailable()) return null;
  const g = grupos[0], c = cached(g.code);
  return <Link to={grupos.length > 1 ? '/grupos' : `/grupos/${g.code}`} className="brut press rise mt-4 flex items-center gap-3 rounded-2xl bg-paper px-4 py-3" style={{ animationDelay: '240ms' }}>
    <span className="flex -space-x-2">{(c?.members ?? []).slice(0, 3).map((m) => <Avatar key={m.id} name={m.name} size={32} />)}{!c && <Icon name="flame" size={24} className="text-gold" />}</span>
    <span className="min-w-0 flex-1"><b className="block truncate text-[15.5px] font-bold">{grupos.length > 1 ? 'Tus grupos de oración' : g.name}</b>
      <span className="block truncate text-[13px] text-muted">{c ? `${c.week.count} ${c.week.count === 1 ? 'vez' : 'veces'} esta semana · ${c.members.find((m) => m.id !== c.me && m.lastAt) ? `${c.members.find((m) => m.id !== c.me && m.lastAt)!.name} ${ago(c.members.find((m) => m.id !== c.me && m.lastAt)!.lastAt)}` : 'entra a ver'}` : 'Entra a ver qué han rezado'}</span></span>
    <Icon name="chevron" size={16} className="text-muted/70" />
  </Link>;
}
export const getGroups = () => getState().grupos;
