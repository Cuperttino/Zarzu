// «Todo»: el índice de la app. Un buscador que encuentra funciones, oraciones, santos y citas de la Biblia y, debajo, todo a la vista.
import { useMemo, useState } from 'react';
import { Icon, Link, Page } from '../components/ui.tsx';
import { FUNCIONES } from '../data/funciones.ts';
import { PRAYERS } from '../data/prayers.ts';
import { BIOS } from '../data/saints.ts';
import { fold, loadIndex, parseReference } from '../lib/bible.ts';
import { navigate, usePromise } from '../lib/app.ts';
import { today } from '../lib/dates.ts';

/** La novena, la corona y las felicitaciones solo salen en su tiempo (de Adviento a Reyes). */
const inSeason = (to: string) => { const md = today().slice(5); return !to.startsWith('/adviento') || md >= '11-27' || md <= '01-06'; };

export function TodoScreen() {
  const [q, setQ] = useState(''), idx = usePromise(loadIndex, [], 'biblia.indice');
  const k = fold(q.trim()), has = (t: string) => k.split(/\s+/).every((w) => fold(t).includes(w));
  const found = useMemo(() => {
    if (k.length < 2) return null;
    const ref = idx.data ? parseReference(q, idx.data.books) : null, out: { to: string; icon: string; title: string; sub: string; area: string }[] = [];
    if (ref) out.push({ to: `/biblia/${ref.book.code}${ref.onlyBook ? '' : `/${ref.c}${ref.v ? `?v=${ref.v}` : ''}`}`, icon: 'book', title: ref.onlyBook ? ref.book.name : `${ref.book.name} ${ref.c}${ref.v ? `,${ref.v}` : ''}`, sub: 'Biblia', area: 'biblia' });
    for (const g of FUNCIONES) for (const f of g.items) if (inSeason(f.to) && has(`${f.title} ${f.words}`)) out.push({ ...f, sub: g.title, area: g.area });
    for (const p of PRAYERS) if (has(p.title)) out.push({ to: `/oracion/${p.id}`, icon: 'pray', title: p.title, sub: 'Oración', area: 'rezar' });
    for (const b of BIOS) if (has(b.name) && out.length < 24) out.push({ to: `/descubrir/santos/${encodeURIComponent(b.name)}`, icon: 'saint', title: b.name, sub: 'Santos', area: 'iglesia' });
    return out;
  }, [k, idx.data]); // eslint-disable-line
  return <Page wide title="¿Qué buscas?">
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (found?.length) navigate(found[0].to); else if (k) navigate(`/biblia/buscar?q=${encodeURIComponent(q.trim())}`); }} className="relative">
      <Icon name="search" size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
      <input type="search" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en todo Zarzu" placeholder="Rosario, misas, Jn 3,16…" className="min-h-[3.75rem] w-full rounded-full bg-surface pl-13 pr-5 text-[17px] font-medium outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_2.5px_var(--ink)]" />
    </form>
    {found ? <div className="mt-4" aria-live="polite">
      {found.map((f) => <Link key={f.to + f.title} to={f.to} area={f.area} className="press flex min-h-[4rem] items-center gap-3.5 border-b border-line py-2.5"><span className="niche !bg-area !text-tinta"><Icon name={f.icon} size={23} /></span><span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold leading-tight">{f.title}</b><span className="text-[13.5px] text-muted">{f.sub}</span></span><Icon name="chevron" size={15} className="text-muted" /></Link>)}
      <Link to={`/biblia/buscar?q=${encodeURIComponent(q.trim())}`} area="biblia" className="press mt-4 flex min-h-[3.5rem] items-center gap-3 rounded-2xl bg-surface px-4 text-[15px] font-semibold"><Icon name="search" size={18} /><span className="min-w-0 truncate">Buscar «{q.trim()}» en la Biblia</span></Link>
    </div> : <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">{FUNCIONES.map((g) => <section key={g.area} data-area={g.area} className="mt-9">
      <h2 className="text-[1.15rem]">{g.title}</h2>
      <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4 min-[420px]:grid-cols-4">{g.items.filter((f) => inSeason(f.to)).map((f) => <li key={f.to}><Link to={f.to} className="press flex flex-col items-center gap-2 text-center"><span className="grid size-16 place-items-center rounded-[50%_50%_50%_22%] bg-area text-tinta"><Icon name={f.icon} size={29} /></span><span className="text-[13px] font-semibold leading-[1.2]">{f.title}</span></Link></li>)}</ul>
    </section>)}</div>}
  </Page>;
}
