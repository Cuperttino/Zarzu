// Lo que cambia cada día: el saludo, el santo y la reflexión del versículo.
import { litDay, type LitDay } from './calendar.ts';
import { hash, type Verse } from './verses.ts';
import { MARTYROLOGY } from '../data/saints.ts';
import { VERSE_REFLECTIONS } from '../data/reflections.ts';

export const greeting = (h = new Date().getHours()) => (h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches');
export const saintOfDay = (d: string, l: LitDay = litDay(d)) => l.saint ?? (MARTYROLOGY[+d.slice(5, 7) - 1]?.[+d.slice(8) - 1] || null);
export const reflectionFor = (v: Verse) => { const list = VERSE_REFLECTIONS[v.theme] ?? VERSE_REFLECTIONS.confianza; return list[hash(v.id) % list.length]; };
