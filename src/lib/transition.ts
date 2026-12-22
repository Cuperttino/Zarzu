// Paso de una página a otra. Reglas, para no repetir los fallos del iPhone (pantalla de un solo color, barras que saltan, saltos al volver):
//  · no se usa la transición del navegador en iPhone ni se copia la pantalla anterior encima: solo se mueve la nueva, ya colocada en su sitio;
//  · no se mueve la pantalla entera, sino sus bloques, y nunca uno que lleve dentro algo fijo (barra de arriba, botones flotantes);
//  · nada arranca invisible: si Safari tardara en pintar, la página se leería igual;
//  · no hay que «terminar» nada: al acabar no queda ningún estilo puesto, y si una animación no llegara a correr, la página está bien sin ella.
import { isIOS, navDir, prevBand } from './app.ts';
import { reduced } from './motion.ts';

const FLOATS = '[class*="fixed"], [class*="sticky"]', EASE = 'cubic-bezier(.22,.8,.24,1)';
const floats = (el: Element) => /fixed|sticky/.test(getComputedStyle(el).position);
const holds = (el: Element) => (el.matches(FLOATS) && floats(el)) || [...el.querySelectorAll(FLOATS)].some(floats);
/** Contenedores que pintan el fondo: se quedan quietos y se mueve lo que llevan dentro. */
const FRAME = 'main, .band, .sheet-top, .hero';

/** Bloques a la vista. `small`: en trozos (entrada en cascada); si no, piezas lo más grandes posible, para que todo se mueva a una. */
function blocks(root: Element, small: boolean): HTMLElement[] {
  const h = innerHeight, out: HTMLElement[] = [];
  const pick = (box: Element, deep: number) => { for (const el of box.children) {
    if (out.length >= (small ? 10 : 48)) return;
    if (!(el instanceof HTMLElement)) continue;
    const css = getComputedStyle(el); if (css.position === 'fixed' || css.position === 'sticky' || css.position === 'absolute' || css.display.startsWith('inline')) continue;
    const r = el.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > h) continue;
    if (el.matches(FRAME) || holds(el) || r.height > h * (small ? .9 : 8)) { if (deep < 7) pick(el, deep + 1); } else out.push(el);
  } };
  pick(root, 0); return out;
}

/** Anima la pantalla recién puesta. `first`: es la primera vez que se abre desde que arrancó la app. */
export function enterScreen(root: HTMLElement, first: boolean) {
  if (reduced() || !root.animate) return;
  const ios = isIOS(), vt = !ios && document.documentElement.classList.contains('vt');
  // La banda de arriba pasa del color de la página anterior al de la nueva en vez de cambiar de golpe.
  if (prevBand && !vt) for (const el of root.querySelectorAll('.band-bar, .band, .hero')) { const to = getComputedStyle(el).backgroundColor; if (to !== prevBand) el.animate([{ backgroundColor: prevBand }, { backgroundColor: to }], { duration: 340, easing: 'ease-out' }); }
  // Donde el navegador ya desliza la página (ordenador, Android), aquí solo se añade la cascada de la primera vez.
  if (vt && !first) return;
  const side = vt ? 0 : navDir === 'right' || navDir === 'forward' ? 1 : navDir === 'left' || navDir === 'back' ? -1 : 0;
  const from = side ? `translateX(${side * 34}px)` : 'translateY(12px)';
  blocks(root, first).forEach((el, n) => el.animate([{ opacity: ios ? .6 : .3, transform: from }, { opacity: 1, transform: 'none' }], { duration: first ? 400 : 320, delay: first ? n * 30 : 0, easing: EASE, fill: 'backwards' }));
}
