// Grupos de oración: el círculo con las iniciales y la tarjeta del Inicio.
import { Icon, Link } from './ui.tsx';
import { ago, cached, groupsAvailable } from '../lib/groups.ts';
import { useStore } from '../lib/store.ts';
import { hash } from '../lib/verses.ts';

const COLORS = ['#2b3bff', '#b3004f', '#1d6b45', '#5b2a86', '#ff6a1f', '#0e6f82', '#a3742a', '#c8102e'];
export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
  return <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full border-2 border-[var(--edge)] font-black text-white" style={{ width: size, height: size, background: COLORS[hash(name) % COLORS.length], fontSize: size * .38 }}>{ini}</span>;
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
