// Tarjeta de noticia (Inicio y Noticias).
import { useState } from 'react';
import { relativeTime } from '../lib/dates.ts';

export interface NewsItem { id: string; title: string; summary: string; date: string; image: string | null; source: string; sourceId: string; link: string; categories: string[] }
export interface NewsResult { items: NewsItem[]; sources: { id: string; name: string; ok: boolean; count: number }[]; fetchedAt: string }
export function NewsCard({ item: n, compact }: { item: NewsItem; compact?: boolean }) {
  const [imgOk, setImgOk] = useState(true);
  const img = n.image && imgOk ? <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setImgOk(false)} className="size-full object-cover" /> : <span className="grid size-full place-items-center bg-surface px-3 text-center text-[13px] font-semibold leading-tight text-muted">{n.source}</span>;
  const meta = <span className="mt-1 block text-xs text-muted">{n.source}. <time dateTime={n.date}>{relativeTime(n.date)}</time></span>;
  if (compact) return <a href={n.link} target="_blank" rel="noreferrer" className="press group flex gap-3.5 border-b border-line pb-3"><span className="size-20 shrink-0 overflow-hidden rounded-xl bg-surface [&>img]:transition-transform [&>img]:duration-500 group-hover:[&>img]:scale-105">{img}</span><span className="min-w-0 py-0.5"><span className="line-clamp-3 text-[15px] font-semibold leading-snug tracking-[-.005em] transition-colors group-hover:text-gold">{n.title}</span>{meta}</span></a>;
  return <a href={n.link} target="_blank" rel="noreferrer" className="press tile group block h-full overflow-hidden rounded-2xl border border-line bg-paper"><span className="block aspect-[16/9] overflow-hidden bg-surface [&>img]:transition-transform [&>img]:duration-500 group-hover:[&>img]:scale-[1.03]">{img}</span><span className="block p-4"><span className="block text-[1.15rem] font-semibold leading-snug tracking-[-.015em]">{n.title}</span><span className="mt-1.5 line-clamp-2 block text-[14.5px] leading-snug text-muted">{n.summary}</span>{meta}</span></a>;
}
