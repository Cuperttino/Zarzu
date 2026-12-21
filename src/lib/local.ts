// Utilidades del almacenamiento del dispositivo.
const CACHE = 'zarzu.c.';
const cacheKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(CACHE));
/** Guarda un valor. Si no cabe, borra las copias de noticias y lecturas (se vuelven a descargar) y lo intenta otra vez:
 *  lo del usuario nunca se pierde por culpa de una copia. */
export function store(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch {}
  try { for (const k of cacheKeys()) if (k !== key) localStorage.removeItem(k); localStorage.setItem(key, value); return true; }
  catch (e) { console.warn('No hay sitio para guardar', key, e); return false; }
}
/** Al abrir la app se borran las copias de hace más de diez días: antes se acumulaba una por cada día de uso. */
export function pruneCaches(now = Date.now(), days = 10) {
  try { for (const k of cacheKeys()) { let at = 0; try { at = JSON.parse(localStorage.getItem(k)!).at; } catch {} if (!(now - at < days * 86400000)) localStorage.removeItem(k); } } catch {}
}
/** Clave pública de los avisos, de base64 a bytes. */
export const b64ToBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(s.length + (4 - s.length % 4) % 4, '=')), (c) => c.charCodeAt(0));
