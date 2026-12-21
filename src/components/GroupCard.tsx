// Grupos de oración: el círculo con las iniciales y la tarjeta del Inicio.
import { Icon, Link } from './ui.tsx';
import { ago, cached, groupsAvailable } from '../lib/groups.ts';
import { useStore } from '../lib/store.ts';
import { hash } from '../lib/verses.ts';

const COLORS = ['#f79a80', '#d3c2f5', '#a5dcb3', '#f5cf62', '#abd3f7', '#f4b3c2', '#9ddcd2', '#e0b13a'];
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
  return <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-[50%_50%_50%_22%] font-extrabold text-tinta" style={{ width: size, height: size, background: COLORS[hash(name) % COLORS.length], fontSize: size * .38 }}>{ini}</span>;
}

/** Tarjeta pequeña del Inicio cuando estás en algún grupo. */
export function GroupsHomeCard() {
  const grupos = useStore((s) => s.grupos);
  if (!grupos.length || !groupsAvailable()) return null;
  const g = grupos[0], c = cached(g.code);
  return <Link to={grupos.length > 1 ? '/grupos' : `/grupos/${g.code}`} className="press tile mt-6 flex items-center gap-3.5 rounded-3xl p-4">
    <span className="flex -space-x-2">{(c?.members ?? []).slice(0, 3).map((m) => <Avatar key={m.id} name={m.name} size={42} />)}{!c && <Icon name="flame" size={24} className="text-gold" />}</span>
    <span className="min-w-0 flex-1"><b className="block truncate text-[16.5px] font-semibold">{grupos.length > 1 ? 'Tus grupos de oración' : g.name}</b>
      <span className="block truncate text-[13px] text-muted">{c ? `${c.week.count} ${c.week.count === 1 ? 'vez' : 'veces'} esta semana · ${c.members.find((m) => m.id !== c.me && m.lastAt) ? `${c.members.find((m) => m.id !== c.me && m.lastAt)!.name} ${ago(c.members.find((m) => m.id !== c.me && m.lastAt)!.lastAt)}` : 'entra a ver'}` : 'Entra a ver qué han rezado'}</span></span>
    <Icon name="chevron" size={16} className="text-muted/70" />
  </Link>;
}
