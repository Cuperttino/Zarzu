// El álbum de santos: qué cromo salió en cada sobre. Cada sobre trae uno que aún no tienes, hasta completarlo.
import { DORADOS, NORMALES, cromo, type Cromo } from '../data/cromos.ts';
import { PV, TOTAL, type Sobre } from './hora.ts';
import { config } from './supabase.ts';
import { getState, setState, type State } from './store.ts';
import { WIKI_EXACT, wikiExact, wikipedia } from './wiki.ts';

export { TOTAL };
/** Los que tienes. Los que salieron en la rama de prueba no cuentan en la app de verdad. */
export const tengo = (a: State['album'] | undefined) => new Set(Object.entries(a ?? {}).filter(([k, id]) => cromo(id) && (!k.startsWith(PV) || config().prueba)).map(([, id]) => id));
const random = (n: number) => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] % n; };
/** Un cromo que te falta, al azar. Los dorados salen de los sobres dorados; cuando ya no quedan de un tipo, sale uno del otro. `null`: álbum completo. */
export function draw(gold: boolean, have: Set<string>, rnd = random): Cromo | null {
  const falta = (l: Cromo[]) => l.filter((c) => !have.has(c.id)), pool = [falta(gold ? DORADOS : NORMALES), falta(gold ? NORMALES : DORADOS)].find((l) => l.length);
  return pool ? pool[rnd(pool.length)] : null;
}
/** Abre un sobre. El cromo queda guardado antes de la animación: si se cierra la app a medias, no se pierde. */
export function abrir(s: Sobre): string | null {
  const a = getState().album, had = a[s.key]; if (had) return had;
  const c = draw(s.gold, tengo(a)); if (c) setState({ album: { ...a, [s.key]: c.id } }); return c?.id ?? null;
}

// ---------- la foto de cada cromo (la misma que en el santoral) ----------
const IK = 'zarzu.cromos.img', going = new Map<string, Promise<string | null>>();
const saved = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(IK) ?? '{}'); } catch { return {}; } };
export const fotoGuardada = (id: string) => saved()[id] ?? null;
/** De cuatro en cuatro, para no pedirle a Wikipedia sesenta fotos de golpe. */
let libres = 4; const cola: (() => void)[] = [];
const turno = async <T,>(f: () => Promise<T>): Promise<T> => { if (libres > 0) libres--; else await new Promise<void>((ok) => cola.push(ok)); try { return await f(); } finally { const n = cola.shift(); if (n) n(); else libres++; } };
export function foto(c: Cromo): Promise<string | null> {
  const had = saved()[c.id]; if (had) return Promise.resolve(had);
  let p = going.get(c.id);
  if (!p) going.set(c.id, (p = turno(async () => {
    let img: string | null = null;
    for (const t of c.wiki ?? WIKI_EXACT[c.name] ?? []) { img = (await wikiExact(t).catch(() => null))?.image ?? null; if (img) break; }
    img ??= (await wikipedia(c.name).catch(() => null))?.image ?? null;
    if (img) try { localStorage.setItem(IK, JSON.stringify({ ...saved(), [c.id]: img })); } catch {} else going.delete(c.id);
    return img;
  })));
  return p;
}
/** La misma foto a otro tamaño: pequeña para el álbum, grande para verla de cerca. */
export const anchura = (url: string, w: number) => url.replace(/([?&]width=)\d+/, `$1${w}`);
