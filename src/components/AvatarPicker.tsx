// Elegir avatar para los grupos: los 20 dibujos o la inicial de siempre.
import { AVATARS } from '../data/avatares.ts';
import { chooseAvatar } from '../lib/groups.ts';
import { useStore } from '../lib/store.ts';
import { Avatar } from './GroupCard.tsx';
import { Icon } from './ui.tsx';

export function AvatarPicker({ name, color, current }: { name: string; color?: string; /** El que ya tienes en el grupo, si lo elegiste en otro dispositivo. */ current?: string }) {
  const mine = useStore((s) => s.avatar) ?? current ?? '';
  return <div role="group" aria-label="Tu avatar" className="grid grid-cols-5 gap-x-2 gap-y-3 sm:grid-cols-7">
    {[...AVATARS, ['', 'Tu inicial'] as const].map(([id, label]) => { const on = mine === id; return <button key={id || 'inicial'} type="button" aria-pressed={on} aria-label={label} onClick={() => chooseAvatar(id)}
      className="press relative grid aspect-square place-items-center rounded-full">
      <span className={`grid size-full place-items-center rounded-full p-1 transition-shadow ${on ? 'shadow-[inset_0_0_0_3px_var(--pop)]' : ''}`}><Avatar name={name || 'Tú'} id={id} color={color} fluid /></span>
      {on && <span className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-pop text-tinta"><Icon name="check" size={14} /></span>}
    </button>; })}
  </div>;
}
