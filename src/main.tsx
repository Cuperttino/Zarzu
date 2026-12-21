import { Component, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Icon, Link, Spinner, useTitle, Wordmark } from './components/ui.tsx';
import { markUpdateReady, navDir, navigate, setPrepare, usePath } from './lib/app.ts';
import { configReady, consumeAuthRedirect } from './lib/supabase.ts';
import { initSync, pull } from './lib/store.ts';
import { initPuterSync } from './lib/puter.ts';
import { NarratorBar } from './components/Narrator.tsx';
import { Home, Onboarding } from './screens/Home.tsx';
import { WelcomeLayer } from './components/Welcome.tsx';
import { BadgeCelebration } from './screens/Badges.tsx';
import { refreshOffline } from './lib/bible.ts';
import { part, preload, usePart, type Part } from './lib/lazy.ts';
import './lib/groups.ts';

// Pantallas que se descargan aparte (ver lib/lazy.ts).
const S = {
  liturgy: part(() => import('./screens/Liturgy.tsx')), bible: part(() => import('./screens/Bible.tsx')), plan: part(() => import('./screens/Plan.tsx')),
  prayer: part(() => import('./screens/Prayer.tsx')), discover: part(() => import('./screens/Discover.tsx')), groups: part(() => import('./screens/Groups.tsx')),
  profile: part(() => import('./screens/Profile.tsx')), advent: part(() => import('./screens/Advent.tsx')), radar: part(() => import('./screens/Radar.tsx')),
  temples: part(() => import('./screens/Temples.tsx')), passport: part(() => import('./screens/Pasaporte.tsx')), wallpaper: part(() => import('./screens/Wallpaper.tsx')),
  rezo: part(() => import('./screens/Rezo.tsx')), music: part(() => import('./screens/Music.tsx')), badges: part(() => import('./screens/Badges.tsx')),
  extras: part(() => import('./screens/Extras.tsx')), welcome: part(() => import('./components/Welcome.tsx')),
};
type View = { part: Part<unknown>; el: () => ReactNode } | null;
const view = <T,>(p: Part<T>, el: (m: T) => ReactNode): View => ({ part: p, el: () => el(p.now()!) });
const segments = (p: string) => p.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });

/** Qué pantalla corresponde a cada dirección. `null`: el Inicio. `undefined`: no existe. */
function match(path: string): View | undefined {
  const [p, qs] = path.split('?'), seg = segments(p), q = new URLSearchParams(qs);
  switch (seg[0]) {
    case undefined: return null;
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
  return <main className="mx-auto max-w-md px-6 py-24 text-center">{kicker && <p className="text-sm font-medium text-muted">{kicker}</p>}<h1 className="mt-2 text-[2.2rem]">{title}</h1>{text && <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{text}</p>}<div className="mt-7 flex flex-wrap justify-center gap-2.5">{children}</div></main>;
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
  return v.part.now() ? v.el() : <Loading key={path} v={v} />;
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

const TABS = [
  { to: '/', icon: 'home', label: 'Inicio', match: (s: string) => s === '' || s === 'liturgia' }, { to: '/biblia', icon: 'book', label: 'Biblia', match: (s: string) => s === 'biblia' },
  { to: '/oracion', icon: 'rosary', label: 'Oración', match: (s: string) => s === 'oracion' || s === 'grupos' || s === 'adviento' }, { to: '/descubrir', icon: 'church', label: 'Descubrir', match: (s: string) => s === 'descubrir' },
  { to: '/perfil', icon: 'user', label: 'Perfil', match: (s: string) => s === 'perfil' || s === 'privacidad' },
];

/** Las animaciones de entrada escalonadas solo se ven en la primera pantalla al abrir la app.
 *  Al cambiar de apartado la pantalla aparece entera de golpe (con el deslizamiento), sin huecos que se rellenan después. */
let booted = false;
function Screen({ path, children }: { path: string; children: ReactNode }) {
  const [first] = useState(() => !booted);
  useEffect(() => { booted = true; }, [path]);
  return <div className={`nav-anim nav-${navDir} min-w-0 flex-1 ${first ? '' : 'calm'}`}>{children}</div>;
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
    const t = setTimeout(() => void preload().then(refreshOffline), 1200); return () => clearTimeout(t);
  }, []);
  const seg = path.split('?')[0].split('/')[1] ?? '';
  const active = TABS.findIndex((t) => t.match(seg));
  const reading = /^\/biblia\/[^/]+\/\d+/.test(path) && path.includes('zen=1');
  return <div className="md:flex">
    {!reading && <nav aria-label="Principal" className="tabbar safe-b fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--edge)] bg-paper/90 backdrop-blur-xl backdrop-saturate-150 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r-2 md:border-t-0 md:bg-paper md:px-4 md:py-6">
      <Wordmark className="mb-8 hidden px-3 !text-[2.2rem] md:flex" />
      <ul className="relative grid grid-cols-5 md:flex md:flex-col md:gap-0.5">
        {active >= 0 && <li aria-hidden="true" className="tab-pill md:hidden" style={{ transform: `translateX(${active * 100}%)` }}><span /></li>}
        {TABS.map((t, i) => { const on = i === active; return <li key={t.to} className="relative"><Link to={t.to} current={on} className={`flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[10.5px] font-bold transition-colors duration-200 md:flex-row md:gap-3 md:rounded-xl md:border-2 md:px-3 md:py-2 md:text-[15px] ${on ? 'text-[#111] md:border-[var(--edge)] md:bg-pop md:shadow-[3px_3px_0_var(--edge)]' : 'text-muted hover:text-ink md:border-transparent md:hover:bg-surface'}`}><span key={on ? 'on' : 'off'} className={on ? 'tab-pop' : ''}><Icon name={t.icon} size={22} /></span><span>{t.label}</span></Link></li>; })}
      </ul>
    </nav>}
    <Screen key={path.split('?')[0]} path={path.split('?')[0]}>
      {__PREVIEW__ && <p className="border-b border-line px-4 py-2 text-center text-xs leading-snug text-muted">Vista previa sin servidor. Lecturas, noticias y cuentas se activan al publicar la app.</p>}
      <Safe><Router path={path} /></Safe>
    </Screen>
    <Safe quiet><NarratorBar /></Safe>
    <Onboarding />
    <Safe quiet><BadgeCelebration /><WelcomeLayer /></Safe>
  </div>;
}

initSync();
if (!__PREVIEW__) initPuterSync();
createRoot(document.getElementById('root')!).render(<App />);
