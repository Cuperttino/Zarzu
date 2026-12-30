// Las fases de la aureola y cómo se consigue cada una.
import { Avatar } from './GroupCard.tsx';
import { METAS } from '../lib/hora.ts';

export const FASES: [level: number, title: string, how: string][] = [
  [0, 'Apagada', 'Se apaga si faltas a dos Horas Zarzu seguidas. Se enciende otra vez en cuanto llegues a una.'],
  [1, 'Aro de luz', 'Reza lo que quieras durante una Hora Zarzu. Si faltas a una la conservas; si faltas a dos seguidas, se apaga.'],
  [2, 'Con destellos', 'Llega a 3 Horas Zarzu seguidas.'],
  [3, 'Con rayos', 'Llega a 7 Horas Zarzu seguidas.'],
  [4, 'Resplandor', 'Llega a 30 Horas Zarzu seguidas. Una ráfaga como la de la Virgen, que gira despacio.'],
];
/** `now`: la que tienes puesta. `s`: las seguidas que llevas. */
export function AureolaGuide({ name, avatar, color, now = 0, s = 0 }: { name: string; avatar?: string | null; color?: string; now?: number; s?: number }) {
  const goal = now ? METAS[now] : undefined;
  return <ul className="space-y-2">{FASES.map(([l, title, how]) => <li key={l} aria-current={l === now ? 'step' : undefined} className={`flex items-center gap-6 rounded-3xl py-[1.1rem] pl-7 pr-4 ${l === now ? 'bg-pop-soft' : 'bg-surface'}`} style={{ '--halo-hueco': l === now ? 'var(--pop-soft)' : 'var(--surface)' } as React.CSSProperties}>
    <span className={l ? '' : 'opacity-60 grayscale'}><Avatar name={name} id={avatar} color={color} size={58} halo={l} /></span>
    <span className="min-w-0 flex-1 pl-1"><b className="block text-[16.5px] font-semibold leading-tight">{title}{l === now && l > 0 && <span className="ml-2 inline-block rounded-full bg-pop px-2 py-0.5 align-[2px] text-[11.5px] font-bold text-tinta">La tuya</span>}</b>
      <span className="mt-1 block text-[14px] leading-snug text-muted">{how}</span>
      {l === now + 1 && l > 1 && goal && <span className="mt-2 block"><span className="block h-2 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-pop" style={{ width: `${(s / goal) * 100}%` }} /></span><span className="mt-1 block text-[12.5px] text-muted tabular">Llevas {s} de {goal}</span></span>}</span>
  </li>)}</ul>;
}
