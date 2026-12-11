// Plan para leer la Biblia entera en el tiempo que elijas.
// Lo de cada día no está fijado de antemano: lo que queda por leer se reparte entre los días que quedan.
// Si te retrasas, cada día toca un poco más; si te adelantas, un poco menos. Así siempre acabas a tiempo.
import type { BookMeta } from './bible.ts';
import { addDays, diffDays, iso, parse, today, type ISODate } from './dates.ts';
import type { ReadingPlan } from './store.ts';

export interface Ch { key: string; book: string; name: string; c: number; w: number; nt: boolean }
export const DURATIONS: { months: number; label: string }[] = [
  { months: 6, label: '6 meses' }, { months: 12, label: '1 año' }, { months: 18, label: 'Año y medio' }, { months: 24, label: '2 años' }, { months: 30, label: '2 años y medio' }, { months: 36, label: '3 años' },
];
/** Segundos de lectura por versículo, para calcular los minutos al día. */
const SECONDS_PER_VERSE = 5.5;

/** Orden para quien empieza: no por Génesis, sino por el Evangelio (Marcos y Lucas) y los Hechos, como suele aconsejarse;
 *  después la historia de la salvación, las cartas, la oración y la sabiduría, los profetas y, al final, el resto. */
export const BEGINNER: string[] = [
  'MRK', 'LUK', 'ACT', 'JHN', 'MAT',
  'GEN', 'EXO', 'NUM', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', 'EZR', 'NEH', 'TOB', 'JDT', 'EST', '1MA', '2MA',
  'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD',
  'PSA', 'PRO', 'JOB', 'ECC', 'SNG', 'WIS', 'SIR',
  'ISA', 'JER', 'LAM', 'BAR', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'LEV', 'DEU', '1CH', '2CH', 'REV',
];
/** Los capítulos en el orden del plan. */
export function inOrder(all: Ch[], order: ReadingPlan['order']): Ch[] {
  if (order !== 'empezar') return all;
  const pos = new Map(BEGINNER.map((c, i) => [c, i]));
  return [...all].sort((a, b) => (pos.get(a.book) ?? 99) - (pos.get(b.book) ?? 99) || a.c - b.c);
}

export function chapters(books: BookMeta[]): Ch[] {
  const out: Ch[] = [];
  for (const b of books) for (let c = 1; c <= b.chapters; c++) out.push({ key: `${b.code}.${c}`, book: b.code, name: b.name, c, w: b.verses[String(c)] ?? 20, nt: b.testament === 'NT' });
  return out;
}

export function endFor(start: ISODate, months: number): ISODate {
  const d = parse(start); d.setMonth(d.getMonth() + months);
  return addDays(iso(d), -1);
}

/** Lo que toca leer el día `day`: el siguiente trozo de lo que quedaba sin leer al empezar ese día. */
export function readingFor(plan: ReadingPlan, all: Ch[], day: ISODate = today()): Ch[] {
  const daysLeft = Math.max(1, diffDays(plan.end, day) + 1);
  const pending = (list: Ch[]) => list.filter((ch) => !plan.read[ch.key] || plan.read[ch.key] >= day);
  const take = (list: Ch[], target: number) => {
    const out: Ch[] = []; let sum = 0;
    for (const ch of list) { if (out.length && sum + ch.w / 2 > target) break; out.push(ch); sum += ch.w; }
    return out;
  };
  const share = (list: Ch[]) => { const p = pending(list); return take(p, p.reduce((s, c) => s + c.w, 0) / daysLeft); };
  if (plan.order === 'mixto') return [...share(all.filter((c) => !c.nt)), ...share(all.filter((c) => c.nt))];
  return share(inOrder(all, plan.order));
}

export const minutes = (list: Ch[]) => Math.max(1, Math.round(list.reduce((s, c) => s + c.w, 0) * SECONDS_PER_VERSE / 60));

/** «Génesis 1–3, Mateo 4»: los capítulos seguidos del mismo libro se juntan. */
export function ranges(list: Ch[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < list.length;) {
    let j = i; while (j + 1 < list.length && list[j + 1].book === list[i].book && list[j + 1].c === list[j].c + 1) j++;
    out.push(i === j ? `${list[i].name} ${list[i].c}` : `${list[i].name} ${list[i].c}–${list[j].c}`);
    i = j + 1;
  }
  return out;
}

/** Cómo vas: porcentaje leído, el que tocaría a estas alturas y días de adelanto (+) o de retraso (−). */
export function progress(plan: ReadingPlan, all: Ch[], day: ISODate = today()) {
  const total = all.reduce((s, c) => s + c.w, 0), done = all.reduce((s, c) => s + (plan.read[c.key] ? c.w : 0), 0);
  const days = diffDays(plan.end, plan.start) + 1, before = Math.min(days, Math.max(0, diffDays(day, plan.start)));
  const perDay = total / days, atStart = perDay * before, atEnd = perDay * Math.min(days, before + 1);
  // Al día mientras estés entre lo que tocaba al empezar hoy y lo que toca al terminar hoy.
  const ahead = done < atStart - perDay / 2 ? -Math.ceil((atStart - done) / perDay - .5) : done > atEnd + perDay / 2 ? Math.floor((done - atEnd) / perDay + .5) : 0;
  return { pct: done / total, expectedPct: atStart / total, chaptersRead: all.filter((c) => plan.read[c.key]).length, total: all.length, ahead, finished: done >= total };
}

export const minutesPerDay = (all: Ch[], months: number) => Math.round(all.reduce((s, c) => s + c.w, 0) * SECONDS_PER_VERSE / 60 / (months * 30.44));
