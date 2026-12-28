import { Activity, Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Button, Icon, Link, Spinner, useTitle, Wordmark, type Area } from './components/ui.tsx';
import { markUpdateReady, navigate, prime, setPrepare, usePath } from './lib/app.ts';
import { enterScreen } from './lib/transition.ts';
import { configReady, consumeAuthRedirect } from './lib/supabase.ts';
import { initSync, paintStatusBar, pull } from './lib/store.ts';
import { initPuterSync } from './lib/puter.ts';
import { NarratorBar } from './components/Narrator.tsx';
import { Home, Onboarding } from './screens/Home.tsx';
import { WelcomeLayer } from './components/Welcome.tsx';
import { BadgeCelebration } from './screens/Badges.tsx';
import { loadIndex, refreshOffline } from './lib/bible.ts';
import { part, preload, usePart, type Part } from './lib/lazy.ts';
import './lib/groups.ts';
import { SobreToast } from './components/HoraCards.tsx';

// Pantallas que se descargan aparte (ver lib/lazy.ts).
const S = {
  liturgy: part(() => import('./screens/Liturgy.tsx')), bible: part(() => import('./screens/Bible.tsx')), plan: part(() => import('./screens/Plan.tsx')),
  prayer: part(() => import('./screens/Prayer.tsx')), discover: part(() => import('./screens/Discover.tsx')), groups: part(() => import('./screens/Groups.tsx')),
  profile: part(() => import('./screens/Profile.tsx')), advent: part(() => import('./screens/Advent.tsx')), radar: part(() => import('./screens/Radar.tsx')),
  temples: part(() => import('./screens/Temples.tsx')), passport: part(() => import('./screens/Pasaporte.tsx')), wallpaper: part(() => import('./screens/Wallpaper.tsx')),
  rezo: part(() => import('./screens/Rezo.tsx')), music: part(() => import('./screens/Music.tsx')), badges: part(() => import('./screens/Badges.tsx')),
  extras: part(() => import('./screens/Extras.tsx')), todo: part(() => import('./screens/Todo.tsx')), god: part(() => import('./screens/GodSpeaks.tsx')), hora: part(() => import('./screens/Hora.tsx')), welcome: part(() => import('./components/Welcome.tsx')),
};
type View = { part: Part<unknown>; el: () => ReactNode } | null;
const view = <T,>(p: Part<T>, el: (m: T) => ReactNode): View => ({ part: p, el: () => el(p.now()!) });
const segments = (p: string) => p.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });

/** Qué pantalla corresponde a cada dirección. `null`: el Inicio. `undefined`: no existe. */
function match(path: string): View | undefined {
  const [p, qs] = path.split('?'), seg = segments(p), q = new URLSearchParams(qs);
  switch (seg[0]) {
    case undefined: return null;
    case 'todo': return view(S.todo, (m) => <m.TodoScreen />);
    case 'liturgia': return view(S.liturgy, (m) => <m.LiturgyScreen date={seg[1]} />);
    case 'biblia':
      if (seg[1] === 'buscar') return view(S.bible, (m) => <m.BibleSearch initial={q.get('q') ?? ''} />);
      if (seg[1] === 'versiculos') return view(S.bible, (m) => <m.VerseHistory />);
      if (seg[1] === 'fondo') return view(S.wallpaper, (m) => <m.WallpaperScreen />);
      if (seg[1] === 'plan') return view(S.plan, (m) => <m.PlanScreen />);
      if (seg[1] && seg[2]) return view(S.bible, (m) => <m.BibleReader code={seg[1]} chapter={+seg[2]} verse={q.get('v') ? +q.get('v')! : undefined} />);
      if (seg[1]) return view(S.bible, (m) => <m.BibleBook code={seg[1]} />);
      return view(S.bible, (m) => <m.BibleHome />);
    case 'oracion':
      if (seg[1] === 'dios-te-habla') return view(S.god, (m) => <m.GodSpeaksScreen />);
      if (seg[1] === 'rezo-por-ti') return view(S.rezo, (m) => <m.RezoScreen />);
      return view(S.prayer, (m) => {
        switch (seg[1]) {
          case undefined: return <m.PrayerHome />;
          case 'rosario': return <m.RosaryScreen />;
          case 'coronilla': return <m.ChapletScreen />;
          case 'examen': return seg[2] === 'anteriores' ? <m.ExamenHistoryScreen /> : <m.ExamenScreen />;
          default: return <m.PrayerDetail id={seg[1]} />;
        }
      });
    case 'descubrir':
      if (seg[1] === 'musica') return view(S.music, (m) => <m.MusicScreen />);
      if (seg[1] === 'templos') return view(S.temples, (m) => <m.TemplesScreen />);
      if (seg[1] === 'misas') return view(S.radar, (m) => <m.RadarScreen />);
      return view(S.discover, (m) => {
        switch (seg[1]) {
          case 'noticias': return <m.NewsScreen />;
          case 'calendario': return <m.CalendarScreen />;
          case 'santos': return seg[2] ? <m.SaintDetail name={seg[2]} /> : <m.SaintsScreen />;
          case 'frases': return <m.QuotesScreen />;
          case 'reflexiones': return seg[2] ? <m.ThemedDetail id={seg[2]} /> : <m.ThemedList />;
          default: return <m.DiscoverHome />;
        }
      });
    case 'perfil':
      if (seg[1] === 'album') return view(S.hora, (m) => <m.AlbumScreen />);
      if (seg[1] === 'pasaporte') return view(S.passport, (m) => <m.PassportScreen />);
      if (seg[1] === 'novedades') return view(S.welcome, (m) => <m.NewsScreenList />);
      if (seg[1] === 'insignias') return view(S.badges, (m) => <m.BadgesScreen />);
      if (seg[1] === 'santo') return view(S.extras, (m) => <m.MySaintScreen />);
      if (seg[1] === 'diario') return view(S.extras, (m) => <m.JournalScreen />);
      return view(S.profile, (m) => {
        switch (seg[1]) {
          case 'entrar': return <m.AuthScreen />;
          case 'ajustes': return <m.SettingsScreen />;
          case 'favoritos': return <m.FavoritesScreen />;
          case 'estadisticas': return <m.StatsScreen />;
          case 'historial': return <m.HistoryScreen />;
          case 'admin': return <m.AdminScreen />;
          case 'clave': return <m.PasswordScreen />;
          default: return <m.ProfileHome />;
        }
      });
    case 'grupos':
      if (seg[1] && seg[2] === 'hora') return view(S.hora, (m) => <m.HoraScreen code={seg[1].toUpperCase()} />);
      return view(S.groups, (m) => {
        const code = seg[1]?.toUpperCase();
        if (seg[1] === 'unirse') return <m.GroupsScreen joinCode={seg[2]?.toUpperCase()} />;
        if (code && seg[2]) return <m.MemberScreen code={code} id={seg[2]} />;
        return code ? <m.GroupScreen code={code} /> : <m.GroupsScreen />;
      });
    case 'adviento':
      return view(S.advent, (m) => {
        if (seg[1] === 'novena') return seg[2] ? <m.NovenaDayScreen n={+seg[2]} /> : <m.NovenaScreen />;
        return seg[1] === 'felicitar' ? <m.GreetingScreen /> : <m.AdventScreen />;
      });
    case 'privacidad': return view(S.profile, (m) => <m.PrivacyScreen />);
    default: return undefined;
  }
}
setPrepare((path) => { const v = match(path); return v && !v.part.now() ? v.part.load() : null; });

const Message = ({ kicker, title, text, children }: { kicker?: string; title: string; text?: string; children: ReactNode }) => {
  useTitle(title);
  return <main className="mx-auto max-w-md px-6 py-24 text-center">{kicker && <p className="text-sm font-medium text-muted">{kicker}</p>}<h1 className="display mt-3 text-[1.8rem]">{title}</h1>{text && <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{text}</p>}<div className="mt-7 flex flex-wrap justify-center gap-2.5">{children}</div></main>;
};
function Loading({ v }: { v: NonNullable<View> }) {
  const { mod, failed } = usePart(v.part);
  if (mod) return v.el();
  if (failed) return <Message title="No se ha podido abrir" text="Parece que no hay conexión. Comprueba tu internet y vuelve a intentarlo."><Button onClick={() => location.reload()}>Volver a intentar</Button></Message>;
  return <main className="px-5 pt-16"><Spinner /></main>;
}
function Router({ path }: { path: string }): ReactNode {
  const v = match(path);
  if (v === null) return <Home />;
  if (!v) return <Message kicker="Error 404" title="Esta página no existe"><Button onClick={() => navigate('/')}>Volver al inicio</Button></Message>;
  // Siempre por <Loading>, esté o no la parte: si se alternase con la pantalla directa, al repintar la app se montaría otra vez y se perdería lo que estuvieras haciendo.
  return <Loading v={v} />;
}

/** Red de seguridad: si una pantalla falla, se avisa y se puede seguir; antes la app entera se quedaba en blanco. */
class Safe extends Component<{ children: ReactNode; quiet?: boolean }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.quiet ? null : <Message title="Algo ha fallado" text="Esta pantalla no se ha podido mostrar. Tus datos están a salvo en tu dispositivo.">
      <Button onClick={() => location.reload()}>Volver a intentar</Button><Button kind="ghost" onClick={() => location.assign('/')}>Ir al inicio</Button>
    </Message>;
  }
}

const TABS: { to: string; icon: string; label: string; area: Area; match: (s: string) => boolean }[] = [
  { to: '/', icon: 'home', label: 'Hoy', area: 'hoy', match: (s) => s === '' || s === 'liturgia' }, { to: '/oracion', icon: 'pray', label: 'Rezar', area: 'rezar', match: (s) => s === 'oracion' || s === 'grupos' || s === 'adviento' },
  { to: '/biblia', icon: 'book', label: 'Biblia', area: 'biblia', match: (s) => s === 'biblia' }, { to: '/descubrir', icon: 'church', label: 'Iglesia', area: 'iglesia', match: (s) => s === 'descubrir' },
  { to: '/perfil', icon: 'user', label: 'Yo', area: 'yo', match: (s) => s === 'perfil' || s === 'privacidad' },
];

/** Las animaciones de entrada escalonadas solo se ven en la primera pantalla al abrir la app.
 *  Al cambiar de apartado la pantalla aparece entera de golpe (con el deslizamiento), sin huecos que se rellenan después. */
let booted = false;
function Screen({ path, children }: { path: string; children: ReactNode }) {
  const [first] = useState(() => !booted);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { booted = true; }, [path]);
  useLayoutEffect(() => { if (box.current) enterScreen(box.current); }, []); // eslint-disable-line
  return <div ref={box} className={`nav-anim min-w-0 ${first ? '' : 'calm'}`}>{children}</div>;
}

const TAB_PATHS = ['/oracion', '/biblia', '/descubrir', '/perfil', '/todo'], TAB_PARTS = [S.prayer, S.bible, S.discover, S.profile, S.todo];
/** Ensayo de las pestañas: nada más abrir la app, y solo cuando el móvil está libre, se monta cada una una vez fuera de la página
 *  (no se ve, no ejecuta efectos y no cuenta como visita) y se tira. Así, al entrar de verdad, ya no hay que preparar nada y no da tirones. */
function Warm() {
  const [i, setI] = useState(-1), [box] = useState(() => document.createElement('div'));
  useEffect(() => {
    // Primero, lo de la barra de abajo (se puede tocar enseguida); después, el resto.
    const t = setTimeout(async () => { for (const f of ['16px Unbounded', '16px Onest', '16px Literata', 'italic 16px Literata']) void document.fonts?.load(f).catch(() => {}); await preload(TAB_PARTS); setI(0); void prime('biblia.indice', loadIndex); await new Promise((r) => setTimeout(r, 2500)); await preload(); void refreshOffline(); }, 350); return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (i < 0 || i >= TAB_PATHS.length) return; const t = setTimeout(() => setI(i + 1), 450); return () => clearTimeout(t); }, [i]);
  const to = TAB_PATHS[i]; if (!to) return null;
  const v = match(to); return v?.part.now() ? createPortal(<Activity key={to} mode="hidden">{v.el()}</Activity>, box) : null;
}

function App() {
  const path = usePath();
  const [, force] = useState(0);
  useEffect(() => {
    void configReady().then(async () => {
      const type = await consumeAuthRedirect().catch(() => null);
      force((n) => n + 1);
      if (type === 'recovery') navigate('/perfil/clave', true);
      await pull().catch((e) => console.warn(e));
    });
    if ('serviceWorker' in navigator && !__PREVIEW__ && location.protocol === 'https:') {
      // Versiones nuevas: al volver a la app se comprueba si hay una. Si acaba de abrirse y no se ha tocado nada, se estrena
      // en el momento; si ya se está usando, al cambiar de pantalla: así no se corta un rosario ni se pierde lo que se escribe.
      const had = !!navigator.serviceWorker.controller, opened = Date.now(); let used = false;
      for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { used = true; }, { once: true, capture: true });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (!used && Date.now() - opened < 8000) location.reload(); else markUpdateReady(); }, { once: true });
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
    }
  }, []);
  const seg = path.split('?')[0].split('/')[1] ?? '';
  const active = TABS.findIndex((t) => t.match(seg)), todo = seg === 'todo';
  // El color del apartado se pone antes de pintar la pantalla: banda, iconos y barra cambian a la vez.
  document.documentElement.dataset.area = todo ? 'todo' : TABS[active]?.area ?? 'hoy';
  useEffect(paintStatusBar, [seg]);
  const reading = /^\/biblia\/[^/]+\/\d+/.test(path) && path.includes('zen=1');
  return <div>
    {!reading && <>
      {/* Móvil y tablet: barra flotante y, aparte, el botón de todas las funciones. */}
      <nav aria-label="Principal" className="dock-wrap pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center gap-2 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] md:hidden">
        <ul className="dock pointer-events-auto relative grid h-[4.25rem] max-w-[24rem] flex-1 grid-cols-5 rounded-[1.75rem] p-1.5">
          <li aria-hidden="true" className="absolute inset-1.5"><span className="dock-pill" style={{ transform: `translateX(${Math.max(0, active) * 100}%)`, opacity: active < 0 ? 0 : 1 }}><span /></span></li>
          {TABS.map((t, i) => { const on = i === active; return <li key={t.to} className="relative"><Link to={t.to} current={on} className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-200 ${on ? 'text-tinta' : 'text-on-deep'}`}><span key={on ? 'on' : 'off'} className={on ? 'tab-pop' : ''}><Icon name={t.icon} size={24} fill={on} /></span><span>{t.label}</span></Link></li>; })}
        </ul>
        <Link to="/todo" current={todo} label="Buscar en todas las funciones" className={`press pointer-events-auto grid size-[4.25rem] shrink-0 place-items-center rounded-[1.75rem] shadow-[var(--shadow-float)] ${todo ? 'bg-on-deep text-deep' : 'bg-pop text-tinta'}`}><span className="grid place-items-center text-[11px] font-semibold"><Icon name="search" size={24} />Todo</span></Link>
      </nav>
      {/* Ordenador: barra de arriba. */}
      <nav aria-label="Principal" className="sticky top-0 z-30 hidden bg-deep text-on-deep md:block"><div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-8">
        <Wordmark tone="deep" className="mr-auto" />
        {TABS.map((t, i) => { const on = i === active; return <Link key={t.to} to={t.to} area={t.area} current={on} className={`press flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors ${on ? 'bg-area text-tinta' : 'hover:bg-deep-2'}`}><Icon name={t.icon} size={20} fill={on} />{t.label}</Link>; })}
        <Link to="/todo" current={todo} className="press ml-2 flex h-11 items-center gap-2 rounded-full bg-pop px-5 text-[15px] font-bold text-tinta"><Icon name="search" size={18} />Todo</Link>
      </div></nav>
    </>}
    <Screen key={path.split('?')[0]} path={path.split('?')[0]}>
      {__PREVIEW__ && <p className="border-b border-line px-4 py-2 text-center text-xs leading-snug text-muted">Vista previa sin servidor. Lecturas, noticias y cuentas se activan al publicar la app.</p>}
      <Safe><Router path={path} /></Safe>
    </Screen>
    <Safe quiet><Warm /></Safe>
    <Safe quiet><NarratorBar /></Safe>
    <Safe quiet><SobreToast /></Safe>
    <Onboarding />
    <Safe quiet><BadgeCelebration /><WelcomeLayer /></Safe>
  </div>;
}

initSync();
if (!__PREVIEW__) initPuterSync();
createRoot(document.getElementById('root')!).render(<App />);
