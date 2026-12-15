import { useMemo, useState } from 'react';
import { Button, Chip, FavoriteButton, Icon, Input, LIT_SWATCH, Link, List, Notice, Page, Row, Section, ShareButton, Spinner, Tile, useWide } from '../components/ui.tsx';
import { COLOR_LABEL, keys, litDay, yearSpans, type LitDay } from '../lib/calendar.ts';
import { fullDate, iso, monthName, relativeTime, shortDate, today } from '../lib/dates.ts';
import { downloadIcs, navigate, useCached, usePromise } from '../lib/app.ts';
import { BIOS, MARTYROLOGY, QUOTES, findBio } from '../data/saints.ts';
import { THEMED } from '../data/reflections.ts';
import { hash } from '../lib/verses.ts';
import { saintOfDay } from './Home.tsx';

export function DiscoverHome() {
  const d = today(), saint = saintOfDay(d), q = QUOTES[hash(d) % QUOTES.length];
  return <Page wide title="Descubrir">
    <Link to="/descubrir/misas" className="press rise group relative flex items-end justify-between gap-4 overflow-hidden rounded-2xl p-5 feature">
      <svg viewBox="0 0 120 120" className="pointer-events-none absolute -right-10 -top-10 size-48 opacity-30" aria-hidden="true" fill="none" stroke="currentColor">{[18, 34, 50].map((r) => <circle key={r} cx="60" cy="60" r={r} strokeWidth=".8" />)}<circle cx="60" cy="60" r="3" fill="currentColor" /><circle cx="82" cy="44" r="2.5" fill="var(--sun)" stroke="none" /><circle cx="40" cy="78" r="2" fill="currentColor" stroke="none" /></svg>
      <span className="relative"><span className="block text-[13px] font-bold opacity-80">Misas y adoración cerca de ti</span><span className="display mt-1.5 block text-[2.3rem]">Radar de misas</span></span>
      <span className="relative grid size-11 shrink-0 place-items-center rounded-full feature-btn transition-transform duration-300 group-hover:translate-x-0.5"><Icon name="chevron" size={18} /></span>
    </Link>
    <div className="mt-2.5 grid grid-cols-2 gap-2.5 lg:grid-cols-3">
      <Tile to="/descubrir/templos" icon="church" title="Templos en el mapa" sub="Parroquias, catedrales y santuarios" className="col-span-2 !min-h-0" />
      <Tile to="/descubrir/noticias" icon="news" title="Noticias" sub="Vaticano, España y diócesis" />
      <Tile to="/descubrir/calendario" icon="calendar" title="Calendario" sub="Todo el año litúrgico" />
      <Tile to="/descubrir/santos" icon="saint" title="Santos" sub="Busca y conoce sus vidas" />
      <Tile to="/descubrir/reflexiones" icon="flame" title="Reflexiones" sub="Para distintos momentos" />
      <Tile to="/biblia/fondo" icon="image" title="Fondos de pantalla" sub="Con un versículo para tu móvil" />
      <Tile to="/descubrir/musica" icon="headphones" title="Música católica" sub="Hakuna, Trigo 13 y más" />
    </div>
    {saint && <List title="Santo de hoy" className="mt-10"><Row icon="saint" to={`/descubrir/santos/${encodeURIComponent(saint)}`} title={saint} detail="Biografía y datos" /></List>}
    <Section title="Frase de hoy" action={<Link to="/descubrir/frases" className="text-[14px] font-medium text-gold">Más frases</Link>}>
      <blockquote className="scripture text-[1.6rem] leading-[1.25]">«{q.text}»</blockquote><p className="mt-3 text-[14px] text-muted">{q.author}. {q.source}.</p>
    </Section>
  </Page>;
}

// ---------- Noticias ----------
export interface NewsItem { id: string; title: string; summary: string; date: string; image: string | null; source: string; sourceId: string; link: string; categories: string[] }
export interface NewsResult { items: NewsItem[]; sources: { id: string; name: string; ok: boolean; count: number }[]; fetchedAt: string }
const CATS: [string, string][] = [['', 'Todas'], ['vaticano', 'Vaticano'], ['papa', 'Papa y Santa Sede'], ['espana', 'Iglesia en España'], ['diocesis', 'Diócesis'], ['semana-santa', 'Semana Santa'], ['cofradias', 'Hermandades y cofradías'], ['santos', 'Santos y canonizaciones'], ['internacional', 'Internacional'], ['cultura', 'Cultura y patrimonio']];
export function NewsCard({ item: n, compact }: { item: NewsItem; compact?: boolean }) {
  const [imgOk, setImgOk] = useState(true);
  const img = n.image && imgOk ? <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setImgOk(false)} className="size-full object-cover" /> : <span className="grid size-full place-items-center bg-surface px-3 text-center text-[13px] font-semibold leading-tight text-muted">{n.source}</span>;
  const meta = <span className="mt-1 block text-xs text-muted">{n.source}. <time dateTime={n.date}>{relativeTime(n.date)}</time></span>;
  if (compact) return <a href={n.link} target="_blank" rel="noreferrer" className="press group flex gap-3.5 border-b border-line pb-3"><span className="size-20 shrink-0 overflow-hidden rounded-xl bg-surface [&>img]:transition-transform [&>img]:duration-500 group-hover:[&>img]:scale-105">{img}</span><span className="min-w-0 py-0.5"><span className="line-clamp-3 text-[15px] font-semibold leading-snug tracking-[-.005em] transition-colors group-hover:text-gold">{n.title}</span>{meta}</span></a>;
  return <a href={n.link} target="_blank" rel="noreferrer" className="press tile group block h-full overflow-hidden rounded-2xl border border-line bg-paper"><span className="block aspect-[16/9] overflow-hidden bg-surface [&>img]:transition-transform [&>img]:duration-500 group-hover:[&>img]:scale-[1.03]">{img}</span><span className="block p-4"><span className="block text-[1.15rem] font-semibold leading-snug tracking-[-.015em]">{n.title}</span><span className="mt-1.5 line-clamp-2 block text-[14.5px] leading-snug text-muted">{n.summary}</span>{meta}</span></a>;
}
export function NewsScreen() {
  const q = useCached<NewsResult>('news', '/api/news'), [cat, setCat] = useState('');
  const items = useMemo(() => (q.data?.items ?? []).filter((i) => !cat || i.categories.includes(cat)), [q.data, cat]);
  const wide = useWide(); // en ordenador, todas las tarjetas iguales en cuadrícula
  return <Page wide title="Noticias de la Iglesia" back="/descubrir">
    <div className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">{CATS.map(([k, l]) => <Chip key={k} active={cat === k} onClick={() => setCat(k)}>{l}</Chip>)}</div>
    {q.stale && q.savedAt && <div className="mt-4"><Notice tone="warn">Sin conexión. Estas noticias se guardaron {relativeTime(q.savedAt)} y pueden no ser las más actuales.</Notice></div>}
    {q.loading && !q.data && <Spinner label="Consultando las fuentes…" />}
    {!q.data && q.error && <div className="mt-4"><Notice tone="warn" action={<Button kind="ghost" onClick={q.reload}>Volver a intentar</Button>}>No se han podido cargar las noticias. {q.error}</Notice></div>}
    <div className="mt-5 space-y-3 lg:grid lg:grid-cols-3 lg:items-start lg:gap-4 lg:space-y-0">{items.map((n, i) => <NewsCard key={n.id} item={n} compact={!wide && i % 4 !== 0} />)}</div>
    {q.data && !items.length && <p className="mt-6 text-sm text-muted">Ninguna noticia reciente en esta categoría.</p>}
    {q.data && <p className="mt-8 text-xs leading-relaxed text-muted">Titulares y resúmenes de sus medios, con enlace al original. Fuentes: {q.data.sources.map((s) => `${s.name}${s.ok ? '' : ' (sin respuesta)'}`).join(', ')}. Actualizado {relativeTime(q.data.fetchedAt)}.</p>}
  </Page>;
}

// ---------- Calendario ----------
const SWATCH = LIT_SWATCH;
export function CalendarScreen() {
  const t = today(), [y, setY] = useState(+t.slice(0, 4)), [m, setM] = useState(+t.slice(5, 7) - 1), [sel, setSel] = useState(t), [view, setView] = useState<'mes' | 'ano'>('mes');
  const cells = useMemo(() => { const first = new Date(y, m, 1, 12), pad = (first.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(); return [...Array(pad).fill(null), ...Array.from({ length: n }, (_, i) => iso(new Date(y, m, i + 1, 12)))] as (string | null)[]; }, [y, m]);
  const l = litDay(sel), k = keys(y);
  const move = (dm: number) => { const dt = new Date(y, m + dm, 1); setY(dt.getFullYear()); setM(dt.getMonth()); };
  const exportYear = () => { const ev: { date: string; title: string; note?: string }[] = []; for (let dt = new Date(y, 0, 1, 12); dt.getFullYear() === y; dt.setDate(dt.getDate() + 1)) { const x = litDay(iso(dt)); if (x.rank === 1 || x.rank === 2 || x.rank === 3 || x.season === 'triduo' || x.title === 'Miércoles de Ceniza') ev.push({ date: x.date, title: x.title, note: x.rankLabel }); } downloadIcs(`calendario-liturgico-${y}.ics`, ev); };
  return <Page wide title="Calendario litúrgico" back="/descubrir" right={<button aria-label="Añadir a mi calendario" title="Descargar .ics" className="hoverable grid size-11 place-items-center rounded-full" onClick={exportYear}><Icon name="down" /></button>}>
    <div className="flex gap-2"><Chip active={view === 'mes'} onClick={() => setView('mes')}>Mes</Chip><Chip active={view === 'ano'} onClick={() => setView('ano')}>Año {y}</Chip></div>
    {view === 'mes' ? <>
      <div className="mt-4 flex items-center justify-between"><button aria-label="Mes anterior" className="hoverable grid size-11 place-items-center rounded-full" onClick={() => move(-1)}><Icon name="back" /></button><h2 key={`${y}-${m}`} className="rise text-[1.15rem] font-semibold first-letter:uppercase">{monthName(y, m)}</h2><button aria-label="Mes siguiente" className="hoverable grid size-11 place-items-center rounded-full" onClick={() => move(1)}><Icon name="chevron" /></button></div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs text-muted">{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d}>{d}</span>)}</div>
      <div key={`${y}-${m}`} className="mt-1 grid grid-cols-7 gap-1">{cells.map((c, i) => { if (!c) return <span key={`e${i}`} />; const x = litDay(c), big = x.rank === 1 || x.rank === 2 || x.rank === 'domingo'; return <button key={c} onClick={() => setSel(c)} aria-label={`${fullDate(c)}. ${x.title}`} aria-pressed={sel === c} style={{ animationDelay: `${i * 8}ms` }} className={`press cell-in tabular relative flex aspect-square flex-col items-center justify-center rounded-xl text-[15px] transition-colors ${sel === c ? 'bg-ink text-paper' : c === t ? 'bg-pop-soft text-gold' : 'hover:bg-surface'} ${big ? 'font-semibold' : ''}`}>{+c.slice(8)}<span className="absolute bottom-1.5 size-1.5 rounded-full" style={{ background: SWATCH[x.color] }} /></button>; })}</div>
      <DayDetail l={l} />
    </> : <>
      <ul className="mt-4">{yearSpans(y).map((s, i) => <li key={i} className="flex items-center gap-3 border-b border-line py-3"><span className="ribbon shrink-0" style={{ background: SWATCH[s.color] }} /><span className="flex-1 text-[15px] font-medium leading-tight">{s.label}</span><span className="tabular text-right text-[13.5px] text-muted">{shortDate(s.from)} a {shortDate(s.to)}</span></li>)}</ul>
      <Section title="Semana Santa y fechas clave"><dl className="grid grid-cols-[1fr_auto] gap-y-2 text-[15px]">{[['Miércoles de Ceniza', k.ash], ['Domingo de Ramos', k.palm], ['Jueves Santo', k.holyThu], ['Viernes Santo', k.goodFri], ['Domingo de Pascua', k.easter], ['Ascensión del Señor', k.ascension], ['Pentecostés', k.pentecost], ['Corpus Christi', k.corpus], ['Primer domingo de Adviento', k.advent1]].map(([a, b]) => <div key={a} className="contents"><dt>{a}</dt><dd className="tabular text-right text-muted">{shortDate(b)}</dd></div>)}</dl></Section>
      <div className="mt-5 flex justify-center gap-2"><Button kind="ghost" onClick={() => setY(y - 1)}>{y - 1}</Button><Button kind="ghost" onClick={() => setY(y + 1)}>{y + 1}</Button></div>
    </>}
    <p className="mt-8 text-xs leading-relaxed text-muted">Calculado según las normas del año litúrgico con el calendario general y el propio de España. Las diócesis y órdenes religiosas pueden tener celebraciones propias.</p>
  </Page>;
}
function DayDetail({ l }: { l: LitDay }) {
  const saint = saintOfDay(l.date, l);
  return <div key={l.date} className="rise mt-5 rounded-2xl border border-line p-5">
    <p className="text-[13px] text-muted first-letter:uppercase">{fullDate(l.date)}</p><h3 className="mt-1 text-[1.3rem] font-semibold leading-tight tracking-[-.015em]">{l.title}</h3>
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[14.5px] text-ink-2"><span className="ribbon" style={{ background: SWATCH[l.color] }} />{COLOR_LABEL[l.color]}. {l.rankLabel}. {l.seasonLabel}.</p>
    {l.optional.length > 0 && <p className="mt-1 text-[15px] text-muted">También: {l.optional.join(', ')}.</p>}
    {saint && saint !== l.title && <p className="mt-1 text-[15px] text-muted">Santo: <Link className="font-medium text-gold" to={`/descubrir/santos/${encodeURIComponent(saint)}`}>{saint}</Link></p>}
    <Link to={`/liturgia/${l.date}`} className="mt-2 inline-flex min-h-11 items-center gap-1 text-[14.5px] font-medium text-gold">Ver las lecturas<Icon name="chevron" size={16} /></Link>
  </div>;
}

// ---------- Santos ----------
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function SaintsScreen() {
  const [q, setQ] = useState(''), d = today(), s = saintOfDay(d);
  const results = useMemo(() => {
    const n = fold(q.trim()); if (n.length < 2) return [];
    const out: { name: string; when: string }[] = [], seen = new Set<string>();
    for (const b of BIOS) if (fold(b.name).includes(n) || b.aliases?.some((a) => fold(a).includes(n)) || fold(b.patron ?? '').includes(n)) { seen.add(b.name); out.push({ name: b.name, when: b.feast }); }
    MARTYROLOGY.forEach((days, m) => days.forEach((name, i) => { if (name && fold(name).includes(n) && !seen.has(name)) { seen.add(name); out.push({ name, when: `${i + 1} de ${MONTHS[m]}` }); } }));
    return out.slice(0, 40);
  }, [q]);
  return <Page wide title="Santos" back="/descubrir">
    <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre o patronazgo: Teresa, enfermos, estudiantes…" aria-label="Buscar santos" />
    {q.trim().length >= 2 ? <ul className="list mt-3">{results.map((r) => <li key={r.name}><Row to={`/descubrir/santos/${encodeURIComponent(r.name)}`} title={r.name} detail={r.when} /></li>)}{!results.length && <li className="px-4 py-4 text-sm text-muted">Sin resultados en nuestro santoral. <button className="text-gold underline" onClick={() => navigate(`/descubrir/santos/${encodeURIComponent(q.trim())}`)}>Buscar «{q.trim()}» en Wikipedia</button></li>}</ul> : <>
      {s && <List title="Hoy" className="mt-8"><Row icon="saint" to={`/descubrir/santos/${encodeURIComponent(s)}`} title={s} /></List>}
      <Section title="Biografías" action={<Link to="/descubrir/frases" className="text-[14px] font-medium text-gold">Frases de santos</Link>}><div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{BIOS.map((b) => <Row key={b.name} to={`/descubrir/santos/${encodeURIComponent(b.name)}`} title={b.name} detail={b.feast} />)}</div></Section>
    </>}
  </Page>;
}
interface Wiki { title: string; extract: string; image: string | null; url: string }
/** Artículo exacto de Wikipedia para los santos con biografía (buscar «San José» trae iglesias y ciudades). */
const WIKI_EXACT: Record<string, string[]> = {
  'Santos Miguel, Gabriel y Rafael': ['Miguel (arcángel)', 'Gabriel (arcángel)', 'Rafael (arcángel)'],
  'San José': ['José de Nazaret'], 'San Pedro': ['Simón Pedro'], 'San Pablo': ['Pablo de Tarso'], 'Santiago, apóstol': ['Santiago el Mayor'],
  'Santa María Magdalena': ['María Magdalena'], 'San Agustín': ['Agustín de Hipona'], 'Santa Mónica': ['Mónica de Hipona'], 'San Benito': ['Benito de Nursia'],
  'San Francisco de Asís': ['Francisco de Asís'], 'Santa Clara de Asís': ['Clara de Asís'], 'Santo Domingo de Guzmán': ['Domingo de Guzmán'],
  'Santo Tomás de Aquino': ['Tomás de Aquino'], 'Santa Catalina de Siena': ['Catalina de Siena'], 'San Ignacio de Loyola': ['Ignacio de Loyola'],
  'San Francisco Javier': ['Francisco Javier'], 'Santa Teresa de Jesús': ['Teresa de Jesús'], 'San Juan de la Cruz': ['Juan de la Cruz'],
  'San Juan de Ávila': ['Juan de Ávila'], 'San Juan de Dios': ['Juan de Dios'], 'Santa Teresa del Niño Jesús': ['Teresa de Lisieux'],
  'San Juan Bosco': ['Juan Bosco'], 'San Juan María Vianney': ['Juan María Vianney'], 'San Maximiliano María Kolbe': ['Maximiliano Kolbe'],
  'Santa Teresa Benedicta de la Cruz': ['Edith Stein'], 'Santa Teresa de Calcuta': ['Teresa de Calcuta'], 'San Pío de Pietrelcina': ['Pío de Pietrelcina'],
  'San Juan Pablo II': ['Juan Pablo II'], 'San Josemaría Escrivá': ['Josemaría Escrivá de Balaguer'], 'Santa Faustina Kowalska': ['Faustina Kowalska'],
  'Santa Inés': ['Inés de Roma'], 'Santa Cecilia': ['Cecilia de Roma'], 'San Antonio de Padua': ['Antonio de Padua'], 'San Isidoro de Sevilla': ['Isidoro de Sevilla'],
  'San Isidro Labrador': ['Isidro Labrador'], 'San Fernando III de Castilla': ['Fernando III de Castilla'], 'San Óscar Romero': ['Óscar Arnulfo Romero'],
};
/** Palabras que indican que el artículo trata de un santo (y no de una ciudad, un futbolista o una calle con su nombre). */
const HOLY = /\b(sant[oa]|santoral|santidad|beat[oa]s?|beatifica\w*|arcangel(es)?|martir(es)?|obispo|papa|presbitero|sacerdote|religios[oa]|monje|monja|fraile|apostol(es)?|evangelista|virgen|canoniza\w*|venerad[oa]|iglesia catolica|doctor de la iglesia|ermitan[oa]|abad(esa)?|misioner[oa]|angel(es)?)\b/;
/** Artículos de edificios y lugares que llevan el nombre del santo: iglesias, catedrales, ciudades, calles… */
const PLACE_TITLE = /^(iglesia|catedral|basilica|parroquia|ermita|capilla|convento|monasterio|santuario|colegio|hospital|calle|plaza|puerta|puente|estacion|castillo|palacio|museo|municipio|provincia|isla|rio|cerro)\b/;
const PLACE_TEXT = /\b(templo|edificio|ciudad|localidad|municipio|pueblo|barrio|distrito|condado|provincia|capital|estado de|calle|plaza|isla|estacion|aeropuerto|habitantes|poblacion|equipo|club|pelicula|album|cancion)\b/;
/** «San José (California)», «San Agustín (Florida)»…: un paréntesis que no es de santo indica otra cosa con el mismo nombre. */
const OTHER_QUALIFIER = /\(([^)]+)\)/;
const SAINT_QUALIFIER = /^(santo|santa|san|arcangel|apostol|evangelista|papa|obispo|martir|religios[oa]|beat[oa]|profeta|personaje biblico|biblia)$/;
type WikiPage = { index?: number; title: string; extract?: string; thumbnail?: { source: string }; fullurl: string; missing?: string; pageprops?: { wikibase_item?: string } };
const isSaint = (x: WikiPage) => {
  const title = fold(x.title), head = fold(x.title + ' ' + (x.extract ?? '').slice(0, 400)), first = fold((x.extract ?? '').split(/(?<=\.)\s/)[0] ?? '');
  const q = OTHER_QUALIFIER.exec(title)?.[1]?.trim();
  if (q && !SAINT_QUALIFIER.test(q)) return false;
  return HOLY.test(head) && !PLACE_TITLE.test(title) && !PLACE_TEXT.test(first);
};
/** La foto oficial del santo en Wikidata (su retrato o una pintura); la «imagen principal» que elige Wikipedia
 *  a veces es una iglesia o un paisaje (en san José salía su basílica). */
async function wikidataImage(qid?: string): Promise<string | null> {
  if (!qid) return null;
  try {
    const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&origin=*&property=P18&entity=${qid}`);
    const file = (await r.json()).claims?.P18?.[0]?.mainsnak?.datavalue?.value as string | undefined;
    return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, '_'))}?width=720` : null;
  } catch { return null; }
}
const toWiki = async (p: WikiPage): Promise<Wiki> => ({ title: p.title, extract: p.extract!, image: (await wikidataImage(p.pageprops?.wikibase_item)) ?? p.thumbnail?.source ?? null, url: p.fullurl });
const API = 'https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=extracts|pageimages|info|pageprops&ppprop=wikibase_item&exintro=1&explaintext=1&exsentences=5&piprop=thumbnail&pithumbsize=720&inprop=url';
async function wikiPages(q: string): Promise<WikiPage[]> { const r = await fetch(`${API}&${q}`); if (!r.ok) throw new Error('wiki'); return Object.values((await r.json()).query?.pages ?? {}) as WikiPage[]; }
/** El artículo con ese título exacto, elegido a mano: se usa sin más comprobaciones (o null si no existe). */
async function wikiExact(title: string): Promise<Wiki | null> {
  const p = (await wikiPages(`titles=${encodeURIComponent(title)}`)).find((x) => !('missing' in x) && x.extract);
  const t = fold(p?.title ?? ''), q = OTHER_QUALIFIER.exec(t)?.[1]?.trim();
  return p && !PLACE_TITLE.test(t) && !(q && !SAINT_QUALIFIER.test(q)) ? toWiki(p) : null;
}
async function wikipedia(name: string): Promise<Wiki | null> {
  const group = / y /.test(name) && /^(santos|santas)\b/i.test(name);
  // «San Juan, apóstol» → «San Juan»; pero en «Santos Miguel, Gabriel y Rafael» la coma separa nombres y no se corta.
  const clean = group ? name.replace(/,/g, '') : name.replace(/,.*$/, '');
  const pages = await wikiPages(`generator=search&gsrlimit=6&gsrsearch=${encodeURIComponent(clean)}`);
  const words = fold(clean).split(/\s+/).filter((w) => w.length > 3 && !['santo', 'santa', 'santos', 'santas', 'beato', 'beata'].includes(w));
  const p = pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).find((x) => {
    if (!x.extract) return false;
    const head = fold(x.title + ' ' + x.extract.slice(0, 400));
    return words.length > 0 && words.every((w) => head.includes(w)) && isSaint(x);
  });
  return p ? toWiki(p) : null;
}
/** Foto entera del santo (sin recortar), sobre un fondo hecho con la misma foto desenfocada. */
function SaintImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return <figure className={`relative grid h-80 place-items-center overflow-hidden rounded-2xl bg-surface sm:h-96 ${className}`}>
    <img src={src} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl" />
    <img src={src} alt={alt} className="relative max-h-full max-w-full object-contain shadow-[0_8px_24px_rgba(0,0,0,.25)]" />
  </figure>;
}
const patronWord = (name: string) => (/^Santos\b|^Santas\b/.test(name) ? 'Patrones' : /^Santa\b|^Beata\b/.test(name) ? 'Patrona' : 'Patrón');

export function SaintDetail({ name }: { name: string }) {
  const bio = findBio(name), key = bio?.name ?? name, exact = WIKI_EXACT[key];
  const wikis = usePromise(() => Promise.all(exact
    ? exact.map((t) => wikiExact(t).catch(() => null))
    : [wikipedia(key).catch(() => null)]), [name]);
  const found = (wikis.data ?? []).filter((w): w is Wiki => !!w), wiki = { data: found[0] ?? null, loading: wikis.loading };
  return <Page title={key} back="/descubrir/santos" right={<span><FavoriteButton fav={{ kind: 'saint', id: key, title: key, link: `/descubrir/santos/${encodeURIComponent(key)}` }} /></span>}>
    {wiki.data?.image && <SaintImage src={wiki.data.image} alt={wiki.data.title} className="rise mb-5" />}
    {bio && <><p className="text-[13.5px] text-muted">{bio.dates}. Fiesta: {bio.feast}.{bio.patron ? ` ${patronWord(bio.name)} de ${bio.patron}.` : ''}</p><p className="reading mt-3">{bio.bio}</p></>}
    {wiki.loading && !bio && <Spinner label="Buscando la biografía…" />}
    {found.map((w, k) => <Section key={w.url} title={found.length > 1 ? w.title : bio ? 'En Wikipedia' : undefined}>
      {k > 0 && w.image && <SaintImage src={w.image} alt={w.title} className="mb-4" />}
      <p className="reading whitespace-pre-line">{w.extract}</p><p className="mt-3 text-xs text-muted">Texto de <a className="underline" target="_blank" rel="noreferrer" href={w.url}>Wikipedia: {w.title}</a>, bajo licencia CC BY-SA.</p></Section>)}
    {!bio && !wiki.loading && !wiki.data && <Notice>No tenemos una biografía contrastada de {name}. <a className="text-gold underline" target="_blank" rel="noreferrer" href={`https://es.wikipedia.org/w/index.php?search=${encodeURIComponent(name)}`}>Buscar en Wikipedia</a></Notice>}
    {QUOTES.filter((q) => bio && q.author.includes(bio.name)).map((q) => <figure key={q.text} className="mt-6 border-l-2 border-gold pl-4"><blockquote className="scripture text-[1.2rem] leading-[1.3]">{q.text}</blockquote><figcaption className="mt-1 text-sm text-muted">{q.source}</figcaption></figure>)}
  </Page>;
}
export function QuotesScreen() {
  return <Page title="Frases de santos" back="/descubrir/santos"><ul>{QUOTES.map((q) => <li key={q.text} className="border-b border-line py-4"><blockquote className="scripture text-[1.25rem] leading-[1.3]">{q.text}</blockquote><div className="mt-1.5 flex items-center justify-between gap-2"><span className="text-[13.5px] text-muted">{q.author}. {q.source}.</span><span className="-mr-2 flex shrink-0 text-muted"><FavoriteButton fav={{ kind: 'quote', id: q.text.slice(0, 80), title: q.author, body: q.text }} /><ShareButton text={q.text} reference={q.author} /></span></div></li>)}</ul></Page>;
}
export const ThemedList = () => <Page title="Reflexiones" back="/descubrir"><List>{THEMED.map((t) => <Row key={t.id} to={`/descubrir/reflexiones/${t.id}`} title={t.title} detail={t.intro} />)}</List></Page>;
export function ThemedDetail({ id }: { id: string }) {
  const t = THEMED.find((x) => x.id === id);
  if (!t) return <Page title="Reflexiones" back="/descubrir/reflexiones"><Notice>Esa reflexión no existe.</Notice></Page>;
  return <Page title={t.title} back="/descubrir/reflexiones"><p className="text-[1.05rem] text-ink-2">{t.intro}</p><div className="reading mt-4">{t.body.map((p, i) => <p key={i}>{p}</p>)}</div><p className="mt-8 border-t border-line pt-4 text-[13px] font-medium text-muted">Para leer en la Biblia</p><div className="mt-2 flex flex-wrap gap-2">{t.refs.map((r) => <Link key={r} to={`/biblia/buscar?q=${encodeURIComponent(r.replace(/\s*\(\d+\)/, ''))}`} className="press inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-[14.5px] font-medium transition-colors hover:border-pop hover:text-gold"><Icon name="book" size={16} />{r}</Link>)}</div></Page>;
}
void ShareButton;
