import { PlanChapterEnd } from './Plan.tsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Chip, FavoriteButton, Icon, Input, Link, Notice, Page, Row, Section, ShareButton, Spinner } from '../components/ui.tsx';
import { downloadAll, loadBook, loadIndex, bibleOffline, markOffline, parseReference, quotable, searchBible, type BookMeta, type SearchHit } from '../lib/bible.ts';
import { navigate, usePromise } from '../lib/app.ts';
import { logActivity, saveProfile, setState, useStore, getState } from '../lib/store.ts';
import { loadCatalog } from '../lib/verses.ts';
import { reflectionFor } from '../lib/daily.ts';
import { fullDate } from '../lib/dates.ts';
import { ListenButton } from '../components/Narrator.tsx';
import { useNarrator } from '../lib/narrator.ts';

/** Un color por grupo de libros, siempre el mismo: con el tiempo se encuentran de un vistazo. */
const GROUP_COLORS = ['var(--fuego)', 'var(--cielo)', 'var(--sol)', 'var(--lila)', 'var(--hoja)'];
export function BibleHome() {
  const idx = usePromise(loadIndex, [], 'biblia.indice'), last = useStore((s) => s.lastRead), plan = useStore((s) => s.plan), [q, setQ] = useState('');
  const [t, setT] = useState<'AT' | 'NT'>(() => (last && !NT.has(last.book) ? 'AT' : 'NT'));
  const groups = useMemo(() => { const m = new Map<string, BookMeta[]>(); for (const b of idx.data?.books ?? []) if (b.testament === t) m.set(b.group, [...(m.get(b.group) ?? []), b]); 
    // Los grupos de un solo libro seguidos (Judas, Apocalipsis…) comparten fila.
    const rows: { title?: string; books: { b: BookMeta; color: string }[] }[] = [];
    [...m].forEach(([g, books], i) => { const items = books.map((b) => ({ b, color: GROUP_COLORS[(i + (t === 'NT' ? 1 : 0)) % 5] })), prev = rows.at(-1); if (books.length > 1) rows.push({ title: g, books: items }); else if (prev && !prev.title) prev.books.push(...items); else rows.push({ books: items }); });
    return rows; }, [idx.data, t]);
  const lastBook = idx.data?.books.find((b) => b.code === last?.book);
  return <Page wide title="La Biblia" subtitle="Traducción de Mons. Juan Straubinger">
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`/biblia/buscar?q=${encodeURIComponent(q.trim())}`); }} className="relative">
      <Icon name="search" size={18} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Palabra o cita, como Jn 3,16" aria-label="Buscar en la Biblia" className="!rounded-full !pl-12" />
    </form>
    <div className="mt-4 grid gap-3 *:min-w-0 lg:grid-cols-2">
      <Link to={lastBook && last ? `/biblia/${last.book}/${last.c}` : '/biblia/MAT/1'} className="press feature flex items-center justify-between gap-3 rounded-3xl p-6">
        <span className="min-w-0"><span className="text-[15px] font-medium text-on-deep-2">{lastBook && last ? 'Seguir leyendo' : 'Empieza por aquí'}</span><span lang="es" className={`display mt-1.5 block hyphens-auto [overflow-wrap:anywhere] ${(lastBook?.name.length ?? 0) > 11 ? 'text-[1.15rem]' : 'text-[1.6rem]'}`}>{lastBook && last ? `${lastBook.name} ${last.c}` : 'San Mateo'}</span></span>
        <span className="feature-btn grid size-14 shrink-0 place-items-center rounded-full"><Icon name="send" size={22} /></span>
      </Link>
      <div className="grid grid-cols-3 gap-2">{[['/biblia/plan', 'books', plan ? 'Tu plan de lectura' : 'Leer la Biblia entera', 'iglesia'], ['/biblia/versiculos', 'quotes', 'Versículos diarios', 'rezar'], ['/biblia/fondo', 'image', 'Fondo de pantalla', 'yo']].map(([to, icon, l, area]) => <Link key={to} to={to} area={area} className="press tile flex flex-col items-start gap-3 rounded-2xl p-3"><span className="niche"><Icon name={icon} size={23} /></span><span className="text-[14px] font-semibold leading-[1.2]">{l}</span></Link>)}</div>
    </div>
    <div role="tablist" aria-label="Testamento" className="mt-10 grid grid-cols-2 rounded-full bg-surface p-1.5 lg:max-w-md">{([['NT', 'Nuevo Testamento'], ['AT', 'Antiguo Testamento']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={t === k} onClick={() => setT(k)} className={`press min-h-12 rounded-full text-[14.5px] font-bold transition-colors ${t === k ? 'bg-area text-tinta' : 'text-ink-2'}`}>{l}</button>)}</div>
    {idx.loading && <Spinner />}
    {idx.error && <Notice tone="error">No se ha podido abrir la Biblia. Comprueba tu conexión.</Notice>}
    {/* Los libros, como una tabla periódica: la abreviatura en grande y el nombre debajo. */}
    {groups.map(({ title, books }) => <Section key={books[0].b.code} title={title} className={title ? '!mt-8' : '!mt-2'}>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">{books.map(({ b, color }) => <Link key={b.code} to={`/biblia/${b.code}`} label={`${b.name}, ${b.chapters} ${b.chapters === 1 ? 'capítulo' : 'capítulos'}`} className="press flex aspect-[1/1.02] min-w-0 flex-col justify-between rounded-[1.15rem] p-2.5 text-tinta" style={{ background: color }}><span className="display text-[1.05rem] sm:text-[1.25rem]">{b.abbr}</span><span className="line-clamp-2 hyphens-auto text-[11.5px] font-medium leading-[1.15] tracking-[-.01em]">{b.name.replace(/^(\d) /, '$1\u00a0').replace('Tesalonicenses', 'Tesaloni\u00adcenses')}</span></Link>)}</div>
    </Section>)}
    {idx.data && <p className="mt-10 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">{idx.data.edition}. {idx.data.totalVerses.toLocaleString('es-ES')} versículos. Los salmos siguen la numeración de la Vulgata, una menos que en muchas biblias actuales desde el salmo 10. Las palabras entre paréntesis o corchetes son aclaraciones de la traducción.</p>}
  </Page>;
}
const NT = new Set('MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' '));

export function BibleBook({ code }: { code: string }) {
  const idx = usePromise(loadIndex, [], 'biblia.indice'), b = idx.data?.books.find((x) => x.code === code);
  if (idx.data && !b) return <Page title="Libro no encontrado" back="/biblia"><Notice>Ese libro no existe.</Notice></Page>;
  return <Page wide title={b?.name ?? ''} back="/biblia" subtitle={b ? `${b.chapters} ${b.chapters === 1 ? 'capítulo' : 'capítulos'}` : ''}>
    <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">{Array.from({ length: b?.chapters ?? 0 }, (_, i) => i + 1).map((c) => <Link key={c} to={`/biblia/${code}/${c}`} className="press cell-in tabular grid aspect-square place-items-center rounded-[1.15rem] bg-surface text-[1.15rem] font-semibold transition-colors hover:bg-area hover:text-tinta" style={{ animationDelay: `${Math.min(c, 40) * 12}ms` }}>{c}</Link>)}</div>
  </Page>;
}

export function BibleReader({ code, chapter, verse }: { code: string; chapter: number; verse?: number }) {
  const idx = usePromise(loadIndex, [], 'biblia.indice'), book = usePromise(() => loadBook(code), [code]);
  const meta = idx.data?.books.find((b) => b.code === code), vs = book.data?.chapters[String(chapter)];
  const [zen, setZen] = useState(false), [sel, setSel] = useState<number | null>(verse ?? null), scale = useStore((s) => s.settings.readingScale), settings = useStore((s) => s.settings);
  const target = useRef<HTMLElement | null>(null);
  const narr = useNarrator(); // con el narrador abierto, la barra del versículo va encima de la suya
  useEffect(() => { setSel(verse ?? null); }, [verse, chapter]);
  useEffect(() => { if (vs && meta) { setState({ lastRead: { book: code, c: chapter } }); logActivity({ kind: 'reading', ref: `${code}.${chapter}`, label: `${meta.name} ${chapter}` }); } }, [vs, meta, code, chapter]);
  useEffect(() => { if (verse && target.current) target.current.scrollIntoView({ block: 'center' }); }, [verse, vs]);
  const ref = (v: number) => `${code === 'PSA' ? 'Salmo' : meta?.name} ${chapter},${v}`;
  const body = vs ? <>
    <ListenButton className="mb-5" id={`bib.${code}.${chapter}`} title={`${meta?.name ?? ''} ${chapter}`} text={`${code === 'PSA' ? 'Salmo' : meta?.name}, capítulo ${chapter}.\n${Object.entries(vs).sort((a, b) => +a[0] - +b[0]).map(([, t]) => t).join(' ')}`} />
    <div className="reading max-w-[34em]">{Object.entries(vs).sort((a, b) => +a[0] - +b[0]).map(([n, t]) => <span key={n} ref={+n === verse ? (e) => { target.current = e; } : undefined} onClick={() => setSel(sel === +n ? null : +n)} className={`cursor-pointer rounded transition-colors ${sel === +n ? 'bg-pop-soft' : ''}`}><sup className="mr-1 font-sans text-[.6em] font-bold text-gold">{n}</sup>{t} </span>)}</div>
  </> : book.loading ? <Spinner /> : <Notice tone="warn">{book.error ? 'No se ha podido abrir el capítulo. Comprueba tu conexión.' : 'Ese capítulo no existe.'}</Notice>;
  const nav = <><PlanChapterEnd code={code} chapter={chapter} /><nav className="mt-10 flex items-center justify-between gap-2 border-t border-line pt-4 text-[14.5px] font-medium">
    {chapter > 1 ? <Link to={`/biblia/${code}/${chapter - 1}`} className="flex min-h-11 items-center gap-1 text-gold"><Icon name="back" size={16} />Capítulo {chapter - 1}</Link> : <span />}
    {meta && chapter < meta.chapters ? <Link to={`/biblia/${code}/${chapter + 1}`} className="flex min-h-11 items-center gap-1 text-gold">Capítulo {chapter + 1}<Icon name="chevron" size={16} /></Link> : <span />}
  </nav></>;
  const bar = sel && vs?.[sel] && <div className={`sheet fixed inset-x-3 z-30 mx-auto flex max-w-md items-center gap-1 rounded-full bg-ink py-1.5 pl-6 pr-1.5 text-paper shadow-[var(--shadow-float)] ${narr.status !== 'idle' ? 'bottom-[calc(var(--dock)+5.6rem)] md:bottom-[7.5rem]' : 'bottom-[var(--dock)] md:bottom-6'}`}>
    <span className="flex-1 truncate text-[14px] font-medium">{ref(sel)}</span>
    <FavoriteButton fav={{ kind: 'verse', id: `${code}.${chapter}.${sel}`, title: ref(sel), body: quotable(vs[sel]), link: `/biblia/${code}/${chapter}?v=${sel}` }} />
    <ShareButton text={quotable(vs[sel])} reference={ref(sel)} />
    <Link to={`/biblia/fondo?text=${encodeURIComponent(quotable(vs[sel]))}&ref=${encodeURIComponent(ref(sel))}`} label="Usar como fondo de pantalla" className="press hoverable grid size-10 place-items-center rounded-full"><Icon name="image" size={20} /></Link>
    <button aria-label="Cerrar" className="grid size-11 place-items-center" onClick={() => setSel(null)}><Icon name="close" size={18} /></button>
  </div>;
  if (zen) return <div className="fixed inset-0 z-40 overflow-y-auto bg-paper px-6 py-12"><button aria-label="Salir del modo lectura" className="fixed right-3 top-3 grid size-11 place-items-center rounded-full bg-surface" onClick={() => setZen(false)}><Icon name="close" /></button><div className="mx-auto max-w-[36em]"><h1 className="mb-6 text-[1.6rem] font-semibold tracking-[-.02em]">{meta?.name} {chapter}</h1>{body}{nav}</div></div>;
  return <Page title={`${meta?.name ?? ''} ${chapter}`} back={`/biblia/${code}`} right={<div className="flex">
    <button aria-label="Cambiar tamaño de letra" title={`Tamaño ${Math.round(scale * 100)} %`} className="grid size-11 place-items-center rounded-full" onClick={() => saveProfile({ settings: { ...settings, readingScale: scale >= 1.3 ? 0.9 : +(scale + 0.1).toFixed(1) } })}><Icon name="text" /></button>
    <button className="hoverable min-h-11 rounded-full px-3 text-[14px] font-medium" aria-label="Modo lectura" onClick={() => setZen(true)}><span className="hidden sm:inline">Modo lectura</span><span className="sm:hidden">Lectura</span></button>
  </div>}>{body}{nav}{bar}</Page>;
}

export function BibleSearch({ initial }: { initial: string }) {
  const idx = usePromise(loadIndex, [], 'biblia.indice'), [q, setQ] = useState(initial), [t, setT] = useState<'' | 'AT' | 'NT'>(''), [bookF, setBookF] = useState('');
  const [res, setRes] = useState<{ hits: SearchHit[]; total: number; q: string } | null>(null), [pct, setPct] = useState<number | null>(null);
  const run = async (text = q) => {
    const s = text.trim(); if (!s || !idx.data) return;
    const r = parseReference(s, idx.data.books);
    if (r && /\d/.test(s)) { navigate(`/biblia/${r.book.code}/${r.c}${r.v ? `?v=${r.v}` : ''}`, true); return; }
    if (r?.onlyBook) { navigate(`/biblia/${r.book.code}`, true); return; }
    setPct(0);
    try { const o = await searchBible(s, { testament: t || undefined, book: bookF || undefined, onProgress: setPct }); setRes({ ...o, q: s }); } catch { setRes({ hits: [], total: -1, q: s }); }
    setPct(null);
  };
  useEffect(() => { if (initial && idx.data) void run(initial); }, [idx.data]); // eslint-disable-line
  useEffect(() => { if (res) void run(res.q); }, [t, bookF]); // eslint-disable-line
  const marked = (text: string) => { const terms = res!.q.replace(/"/g, '').split(/\s+/).filter((x) => x.length > 1); const f = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return text.split(/(\s+)/).map((w, i) => terms.some((x) => f(w).includes(f(x))) ? <mark key={i} className="rounded bg-pop-soft text-inherit">{w}</mark> : w); };
  return <Page title="Buscar en la Biblia" back="/biblia">
    <form onSubmit={(e) => { e.preventDefault(); void run(); }} className="flex gap-2"><Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="misericordia, «buen pastor», Jn 3,16" aria-label="Texto a buscar" /><Button aria-label="Buscar"><Icon name="search" size={18} /></Button></form>
    <div className="no-bar -mx-5 mt-3 flex items-center gap-2 overflow-x-auto px-5">
      {([['', 'Toda la Biblia'], ['AT', 'Antiguo Testamento'], ['NT', 'Nuevo Testamento']] as const).map(([k, l]) => <Chip key={k} active={t === k && !bookF} onClick={() => { setBookF(''); setT(k); }}>{l}</Chip>)}
      <select aria-label="Filtrar por libro" value={bookF} onChange={(e) => setBookF(e.target.value)} className="min-h-11 rounded-full bg-surface px-4 text-[14.5px] font-semibold text-ink-2"><option value="">Un libro…</option>{idx.data?.books.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
    </div>
    <p className="mt-2 text-xs text-muted">Pon una frase entre comillas para buscarla exacta. Sin comillas, busca versículos con todas las palabras.</p>
    {pct !== null && <div className="mt-6" role="status"><p className="text-sm text-muted">Buscando en los 73 libros…</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-pop transition-[width]" style={{ width: `${pct * 100}%` }} /></div></div>}
    {res && pct === null && (res.total < 0 ? <div className="mt-6"><Notice tone="error">La búsqueda necesita conexión hasta que descargues la Biblia desde Yo.</Notice></div> : <>
      <p className="mt-5 text-sm text-muted">{res.total === 0 ? `Sin resultados para «${res.q}». Prueba con otra palabra.` : `${res.total.toLocaleString('es-ES')} ${res.total === 1 ? 'versículo' : 'versículos'}${res.total > res.hits.length ? `. Se muestran los ${res.hits.length} más relevantes.` : ''}`}</p>
      <ul className="mt-2">{res.hits.map((h) => <li key={`${h.book.code}${h.c}.${h.v}`} className="border-b border-line"><Link to={`/biblia/${h.book.code}/${h.c}?v=${h.v}`} className="hoverable -mx-2 block rounded-lg px-2 py-3"><span className="text-[13px] font-semibold text-gold">{h.book.name} {h.c},{h.v}</span><span className="mt-1 block reading !text-[1.15rem] leading-snug">{marked(h.text)}</span></Link></li>)}</ul>
    </>)}
  </Page>;
}

export function VerseHistory() {
  const hist = useStore((s) => s.verses), cat = usePromise(loadCatalog, []);
  const byId = useMemo(() => new Map((cat.data ?? []).map((v) => [v.id, v])), [cat.data]);
  const seen = new Set(hist.map((h) => h.id)).size, total = cat.data?.length ?? 0;
  return <Page title="Versículos diarios" back="/biblia">
    {total > 0 && <div><p className="text-[13px] font-medium text-muted">Has recibido</p><p className="tabular mt-0.5 text-[2.2rem] display">{seen}<span className="ml-1.5 text-[1rem] font-medium tracking-normal text-muted">de {total.toLocaleString('es-ES')}</span></p><div className="mt-3 h-2 overflow-hidden rounded-full bg-sand"><div className="grow-x h-full rounded-full bg-pop" style={{ width: `${Math.max(1, (seen / total) * 100)}%` }} /></div><p className="mt-2 text-[15px] leading-snug text-muted">Ninguno se repite hasta terminar el repertorio. Después vuelven primero los más antiguos. Con cuenta, el historial te acompaña en todos tus dispositivos.</p></div>}
    <ul className="mt-4">{hist.map((h) => { const v = byId.get(h.id); if (!v) return null; return <li key={h.day} className="border-b border-line py-4">
      <time className="text-[13px] first-letter:uppercase text-muted" dateTime={h.day}>{fullDate(h.day)}</time>
      <p className="scripture mt-1 text-[1.3rem] leading-[1.3]">{v.text}</p>
      <div className="mt-1 flex items-center justify-between"><Link to={`/biblia/${v.book}/${v.c}?v=${v.v}`} className="text-sm font-medium text-gold">{v.ref}</Link><span className="-mr-2 flex text-muted"><FavoriteButton fav={{ kind: 'verse', id: v.id, title: v.ref, body: v.text }} /><ShareButton text={v.text} reference={v.ref} /></span></div>
      <p className="text-sm leading-relaxed text-muted">{reflectionFor(v)}</p>
    </li>; })}</ul>
    {!hist.length && <Notice>Tu historial empezará con el versículo de hoy. <Link to="/" className="text-gold underline">Ir al inicio</Link></Notice>}
  </Page>;
}

export function OfflineCard() {
  const [p, setP] = useState<[number, number] | null>(null), [done, setDone] = useState(bibleOffline), [err, setErr] = useState('');
  return <div>
    <Row icon="down" title={done ? 'Biblia descargada' : 'Descargar la Biblia'} detail={p ? `Descargando ${p[0]} de ${p[1]} libros…` : done ? 'Disponible sin conexión. Toca para actualizar.' : 'Unos 5 MB, para leer y buscar sin conexión.'}
      onClick={async () => { setErr(''); try { await downloadAll((a, b) => setP([a, b])); markOffline(); setDone(true); } catch { setErr('La descarga no se ha completado. Revisa tu conexión.'); } setP(null); }} />
    {err && <p className="pb-2 text-sm text-danger">{err}</p>}
  </div>;
}
void getState;
