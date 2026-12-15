// Música católica: artistas con enlaces de búsqueda a Spotify, Apple Music y YouTube (sin letras de canciones).
import { Icon, Page, Section } from '../components/ui.tsx';

interface Artist { name: string; text: string }
const ARTISTS: { title: string; list: Artist[] }[] = [
  { title: 'Pop católico de España', list: [
    { name: 'Hakuna Group Music', text: 'La música del movimiento Hakuna, nacida para acompañar la hora santa.' },
    { name: 'Trigo 13', text: 'Grupo madrileño de música católica.' },
    { name: 'Servus Mariae', text: 'Uno de los grupos de la nueva música católica.' },
    { name: 'Tuyo', text: 'Uno de los grupos de la nueva música católica.' },
    { name: 'La Voz del Desierto', text: 'Grupo español de pop católico.' },
    { name: 'Grilex', text: 'Rapero español que centra sus canciones en Dios.' },
  ] },
  { title: 'De América Latina', list: [
    { name: 'Athenas', text: 'Cantante de pop católico.' },
    { name: 'Martín Valverde', text: 'Veterano de la música católica.' },
  ] },
  { title: 'Para rezar', list: [
    { name: 'Canto gregoriano', text: 'El canto propio de la liturgia de la Iglesia.' },
  ] },
];
const links = (q: string) => [
  { label: 'Spotify', href: `https://open.spotify.com/search/${encodeURIComponent(q)}` },
  { label: 'Apple Music', href: `https://music.apple.com/es/search?term=${encodeURIComponent(q)}` },
  { label: 'YouTube', href: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
];

export function MusicScreen() {
  return <Page wide title="Música católica" back="/descubrir" subtitle="Para escuchar, rezar cantando y compartir">
    {ARTISTS.map((g) => <Section key={g.title} title={g.title}>
      <ul className="grid gap-2.5 sm:grid-cols-2">{g.list.map((a) => <li key={a.name} className="rounded-2xl border-2 border-line bg-paper p-4">
        <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pop-soft text-gold"><Icon name="headphones" size={22} /></span>
          <span className="min-w-0"><b className="block text-[16.5px] font-bold">{a.name}</b><span className="mt-0.5 block text-[14px] leading-snug text-muted">{a.text}</span></span></div>
        <div className="mt-3 flex flex-wrap gap-1.5">{links(a.name).map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener" className="press inline-flex min-h-10 items-center gap-1 rounded-full border-2 border-line px-3 text-[13.5px] font-bold hover:bg-surface">{l.label}</a>)}</div>
      </li>)}</ul>
    </Section>)}
    <p className="mt-10 text-[12.5px] leading-relaxed text-muted">Los enlaces abren la búsqueda del artista en cada aplicación. Zarzu no tiene relación con estos artistas.</p>
  </Page>;
}
