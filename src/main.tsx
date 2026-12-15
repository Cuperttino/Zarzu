import { useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon, Link, Wordmark } from './components/ui.tsx';
import { usePath, navigate, navDir } from './lib/app.ts';
import { consumeAuthRedirect, loadConfig } from './lib/supabase.ts';
import { initSync, pull } from './lib/store.ts';
import { initPuterSync } from './lib/puter.ts';
import { NarratorBar } from './components/Narrator.tsx';
import { Home, Onboarding } from './screens/Home.tsx';
import { LiturgyScreen } from './screens/Liturgy.tsx';
import { BibleHome, BibleBook, BibleReader, BibleSearch, VerseHistory } from './screens/Bible.tsx';
import { PrayerHome, PrayerDetail, RosaryScreen, ChapletScreen, ExamenScreen, ExamenHistoryScreen } from './screens/Prayer.tsx';
import { DiscoverHome, NewsScreen, CalendarScreen, SaintsScreen, SaintDetail, QuotesScreen, ThemedList, ThemedDetail } from './screens/Discover.tsx';
import { AdventScreen, NovenaScreen, NovenaDayScreen, GreetingScreen } from './screens/Advent.tsx';
import { TemplesScreen } from './screens/Temples.tsx';
import { RadarScreen } from './screens/Radar.tsx';
import { PassportScreen } from './screens/Pasaporte.tsx';
import { WallpaperScreen } from './screens/Wallpaper.tsx';
import { PlanScreen } from './screens/Plan.tsx';
import { RezoScreen } from './screens/Rezo.tsx';
import { GroupsScreen, GroupScreen, MemberScreen } from './screens/Groups.tsx';
import './lib/groups.ts';
import { MusicScreen } from './screens/Music.tsx';
import { WelcomeLayer, NewsScreenList } from './components/Welcome.tsx';
import { BadgesScreen, BadgeCelebration } from './screens/Badges.tsx';
import { JournalScreen, MySaintScreen } from './screens/Extras.tsx';
import { ProfileHome, AuthScreen, SettingsScreen, FavoritesScreen, StatsScreen, HistoryScreen, PrivacyScreen, AdminScreen, PasswordScreen } from './screens/Profile.tsx';

function Router({ path }: { path: string }): ReactNode {
  const [p, qs] = path.split('?');
  const seg = p.split('/').filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(qs);
  switch (seg[0]) {
    case undefined: return <Home />;
    case 'liturgia': return <LiturgyScreen date={seg[1]} />;
    case 'biblia':
      if (seg[1] === 'buscar') return <BibleSearch initial={q.get('q') ?? ''} />;
      if (seg[1] === 'versiculos') return <VerseHistory />;
      if (seg[1] === 'fondo') return <WallpaperScreen />;
      if (seg[1] === 'plan') return <PlanScreen />;
      if (seg[1] && seg[2]) return <BibleReader code={seg[1]} chapter={+seg[2]} verse={q.get('v') ? +q.get('v')! : undefined} />;
      if (seg[1]) return <BibleBook code={seg[1]} />;
      return <BibleHome />;
    case 'oracion':
      if (seg[1] === 'rosario') return <RosaryScreen />;
      if (seg[1] === 'coronilla') return <ChapletScreen />;
      if (seg[1] === 'rezo-por-ti') return <RezoScreen />;
      if (seg[1] === 'examen') return seg[2] === 'anteriores' ? <ExamenHistoryScreen /> : <ExamenScreen />;
      if (seg[1]) return <PrayerDetail id={seg[1]} />;
      return <PrayerHome />;
    case 'descubrir':
      if (seg[1] === 'noticias') return <NewsScreen />;
      if (seg[1] === 'musica') return <MusicScreen />;
      if (seg[1] === 'templos') return <TemplesScreen />;
      if (seg[1] === 'misas') return <RadarScreen />;
      if (seg[1] === 'calendario') return <CalendarScreen />;
      if (seg[1] === 'santos' && seg[2]) return <SaintDetail name={seg[2]} />;
      if (seg[1] === 'santos') return <SaintsScreen />;
      if (seg[1] === 'frases') return <QuotesScreen />;
      if (seg[1] === 'reflexiones' && seg[2]) return <ThemedDetail id={seg[2]} />;
      if (seg[1] === 'reflexiones') return <ThemedList />;
      return <DiscoverHome />;
    case 'perfil':
      if (seg[1] === 'entrar') return <AuthScreen />;
      if (seg[1] === 'ajustes') return <SettingsScreen />;
      if (seg[1] === 'pasaporte') return <PassportScreen />;
      if (seg[1] === 'novedades') return <NewsScreenList />;
      if (seg[1] === 'favoritos') return <FavoritesScreen />;
      if (seg[1] === 'estadisticas') return <StatsScreen />;
      if (seg[1] === 'insignias') return <BadgesScreen />;
      if (seg[1] === 'santo') return <MySaintScreen />;
      if (seg[1] === 'diario') return <JournalScreen />;
      if (seg[1] === 'historial') return <HistoryScreen />;
      if (seg[1] === 'admin') return <AdminScreen />;
      if (seg[1] === 'clave') return <PasswordScreen />;
      return <ProfileHome />;
    case 'grupos':
      if (seg[1] === 'unirse') return <GroupsScreen joinCode={seg[2]?.toUpperCase()} />;
      if (seg[1] && seg[2]) return <MemberScreen code={seg[1].toUpperCase()} id={seg[2]} />;
      if (seg[1]) return <GroupScreen code={seg[1].toUpperCase()} />;
      return <GroupsScreen />;
    case 'adviento':
      if (seg[1] === 'novena' && seg[2]) return <NovenaDayScreen n={+seg[2]} />;
      if (seg[1] === 'novena') return <NovenaScreen />;
      if (seg[1] === 'felicitar') return <GreetingScreen />;
      return <AdventScreen />;
    case 'privacidad': return <PrivacyScreen />;
    default: return <div className="mx-auto max-w-md px-6 py-24 text-center"><p className="text-sm font-medium text-muted">Error 404</p><h1 className="mt-2 text-[2rem]">Esta página no existe</h1><p className="mt-6"><Link to="/" className="font-semibold text-gold">Volver al inicio</Link></p></div>;
  }
}

const TABS = [
  { to: '/', icon: 'home', label: 'Inicio', match: (s: string) => s === '' || s === 'liturgia' }, { to: '/biblia', icon: 'book', label: 'Biblia', match: (s: string) => s === 'biblia' },
  { to: '/oracion', icon: 'rosary', label: 'Oración', match: (s: string) => s === 'oracion' }, { to: '/descubrir', icon: 'church', label: 'Descubrir', match: (s: string) => s === 'descubrir' },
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
    void loadConfig().then(async () => {
      const type = await consumeAuthRedirect().catch(() => null);
      force((n) => n + 1);
      if (type === 'recovery') navigate('/perfil/clave', true);
      await pull().catch((e) => console.warn(e));
    });
    if ('serviceWorker' in navigator && !__PREVIEW__ && location.protocol === 'https:') {
      // Versiones nuevas: al volver a la app se comprueba si hay una y, cuando se instala, la página se recarga sola una vez
      // (antes seguía con la copia guardada hasta cerrarla del todo varias veces).
      const had = !!navigator.serviceWorker.controller; let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || reloaded) return; reloaded = true; location.reload(); });
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
    }
  }, []);
  const seg = path.split('?')[0].split('/')[1] ?? '';
  const active = TABS.findIndex((t) => t.match(seg));
  const reading = /^\/biblia\/[^/]+\/\d+/.test(path) && path.includes('zen=1');
  return <div className="md:flex">
    {!reading && <nav aria-label="Principal" className="tabbar safe-b fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--edge)] bg-paper/90 backdrop-blur-xl backdrop-saturate-150 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r-2 md:border-t-0 md:bg-paper md:px-4 md:py-6">
      <Wordmark className="mb-8 hidden px-3 !text-[2.2rem] md:flex" />
      <ul className="relative grid grid-cols-5 md:flex md:flex-col md:gap-0.5">
        {active >= 0 && <li aria-hidden="true" className="tab-pill md:hidden" style={{ transform: `translateX(${active * 100}%)` }}><span /></li>}
        {TABS.map((t, i) => { const on = i === active; return <li key={t.to} className="relative"><Link to={t.to} className={`flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[10.5px] font-bold transition-colors duration-200 md:flex-row md:gap-3 md:rounded-xl md:border-2 md:px-3 md:py-2 md:text-[15px] ${on ? 'text-[#111] md:border-[var(--edge)] md:bg-pop md:shadow-[3px_3px_0_var(--edge)]' : 'text-muted hover:text-ink md:border-transparent md:hover:bg-surface'}`}><span key={on ? 'on' : 'off'} className={on ? 'tab-pop' : ''}><Icon name={t.icon} size={22} /></span><span aria-current={on ? 'page' : undefined}>{t.label}</span></Link></li>; })}
      </ul>
    </nav>}
    <Screen key={path.split('?')[0]} path={path.split('?')[0]}>
      {__PREVIEW__ && <p className="border-b border-line px-4 py-2 text-center text-xs leading-snug text-muted">Vista previa sin servidor. Lecturas, noticias y cuentas se activan al publicar la app.</p>}
      <Router path={path} />
    </Screen>
    <NarratorBar />
    <Onboarding />
    <BadgeCelebration />
    <WelcomeLayer />
  </div>;
}

initSync();
if (!__PREVIEW__) initPuterSync();
createRoot(document.getElementById('root')!).render(<App />);
