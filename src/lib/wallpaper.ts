// Fondo de pantalla con un versículo, al tamaño de la pantalla de bloqueo de un móvil o de una tablet.
// El texto va por debajo del reloj y por encima de los botones de abajo.
import type { LitColor } from '../data/romanCalendar.ts';

export type WallDevice = 'movil' | 'tablet' | 'historia';
export type WallDesign = 'noche' | 'amanecer' | 'papel' | 'liturgico';
export const WALL_DESIGNS: { id: WallDesign; label: string }[] = [
  { id: 'noche', label: 'Noche' }, { id: 'amanecer', label: 'Amanecer' }, { id: 'papel', label: 'Papel' }, { id: 'liturgico', label: 'Color litúrgico' },
];
export const WALL_SIZE: Record<WallDevice, { w: number; h: number }> = { movil: { w: 1290, h: 2796 }, tablet: { w: 2048, h: 2732 }, historia: { w: 1080, h: 1920 } };
export interface WallOptions { device: WallDevice; design: WallDesign; text: string; reference: string; litColor: LitColor }

const SERIF = 'Literata, Georgia, serif', SANS = 'Unbounded, Arial, sans-serif';
const LIT: Record<string, { bg: [string, string]; ink: string; soft: string; accent: string }> = {
  morado: { bg: ['#3b1a63', '#20103a'], ink: '#ffffff', soft: '#d9c9f2', accent: '#e7c46e' },
  rosa: { bg: ['#c2557f', '#8c2f57'], ink: '#ffffff', soft: '#ffe0ec', accent: '#fff0b8' },
  verde: { bg: ['#1f6b45', '#0f3d27'], ink: '#ffffff', soft: '#cfe9da', accent: '#f1d27a' },
  rojo: { bg: ['#a3172a', '#5e0b17'], ink: '#ffffff', soft: '#ffd6db', accent: '#f6d27a' },
  blanco: { bg: ['#fbf6ea', '#efe2c2'], ink: '#2a2214', soft: '#6e5f40', accent: '#a3742a' },
};

function wrap(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
function star4(x: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  x.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? r * .22 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.closePath(); x.fill();
}

type Pal = { ink: string; soft: string; accent: string };
function paint(x: CanvasRenderingContext2D, W: number, H: number, o: WallOptions): Pal {
  const r = rnd(11), u = W / 1290;
  if (o.design === 'noche') {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b24'); g.addColorStop(.55, '#141c55'); g.addColorStop(1, '#2a2f86'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { x.globalAlpha = .15 + r() * .6; x.beginPath(); x.arc(r() * W, r() * H, (r() * 2.6 + .6) * u, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
    const glow = x.createRadialGradient(W / 2, H * .9, 0, W / 2, H * .9, W * .9); glow.addColorStop(0, 'rgba(255,200,90,.22)'); glow.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = glow; x.fillRect(0, 0, W, H);
    return { ink: '#ffffff', soft: '#c9ccff', accent: '#ffd36b' };
  }
  if (o.design === 'amanecer') {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b2a6b'); g.addColorStop(.38, '#8b4a8e'); g.addColorStop(.7, '#e7796a'); g.addColorStop(1, '#ffc98a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const sun = x.createRadialGradient(W / 2, H * 1.02, 0, W / 2, H * 1.02, W * .75); sun.addColorStop(0, 'rgba(255,240,200,.85)'); sun.addColorStop(.35, 'rgba(255,214,150,.35)'); sun.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = sun; x.fillRect(0, 0, W, H);
    return { ink: '#ffffff', soft: '#ffe6ea', accent: '#fff2c4' };
  }
  if (o.design === 'papel') {
    x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(160,130,70,.07)'; x.lineWidth = 2 * u;
    for (let y = 0; y < H; y += 26 * u) { x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= W; xx += 40 * u) x.lineTo(xx, y + Math.sin(xx / (90 * u)) * 6 * u); x.stroke(); }
    x.strokeStyle = 'rgba(163,116,42,.55)'; x.lineWidth = 3 * u; x.strokeRect(60 * u, 60 * u, W - 120 * u, H - 120 * u);
    return { ink: '#2a2214', soft: '#6e5f40', accent: '#8a2232' };
  }
  const c = LIT[o.litColor] ?? LIT.verde;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c.bg[0]); g.addColorStop(1, c.bg[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // Cruces muy suaves de fondo
  x.fillStyle = c.ink; x.globalAlpha = .05;
  for (let yy = 80 * u; yy < H; yy += 220 * u) for (let xx = (Math.round(yy / (220 * u)) % 2) * 110 * u + 60 * u; xx < W; xx += 220 * u) { x.fillRect(xx - 4 * u, yy - 22 * u, 8 * u, 44 * u); x.fillRect(xx - 16 * u, yy - 10 * u, 32 * u, 8 * u); }
  x.globalAlpha = 1;
  return { ink: c.ink, soft: c.soft, accent: c.accent };
}

/** Dibuja el fondo en el lienzo (a tamaño real). */
export async function drawWallpaper(c: HTMLCanvasElement, o: WallOptions) {
  await Promise.all([document.fonts.load(`italic 400 80px ${SERIF}`), document.fonts.load(`800 40px ${SANS}`)]).catch(() => {});
  const { w: W, h: H } = WALL_SIZE[o.device]; c.width = W; c.height = H;
  const x = c.getContext('2d')!, p = paint(x, W, H, o), u = W / (o.device === 'historia' ? 1080 : 1290);
  // Zona libre: debajo del reloj (que en el móvil llega a un tercio de la pantalla) y encima de los botones.
  // Historias (Instagram, TikTok): arriba y abajo están el nombre de la cuenta y la barra de respuesta.
  const story = o.device === 'historia';
  const top = H * (story ? .18 : o.device === 'movil' ? .37 : .4), bottom = H * (story ? .78 : o.device === 'movil' ? .83 : .86), maxW = W * (story ? .8 : o.device === 'movil' ? .78 : .66);
  const text = `«${o.text.trim().replace(/^[«"“]|[»"”]$/g, '')}»`;
  let size = (story ? 84 : o.device === 'movil' ? 92 : 104) * u, lines: string[] = [];
  for (; size > 44 * u; size -= 3 * u) { x.font = `italic 400 ${size}px ${SERIF}`; lines = wrap(x, text, maxW); if (lines.length * size * 1.28 + 160 * u <= bottom - top) break; }
  const block = lines.length * size * 1.28 + 150 * u;
  let y = top + (bottom - top - block) / 2 + size;
  // Estrellita de adorno encima
  x.fillStyle = p.accent; star4(x, W / 2, y - size * 1.25, 22 * u);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = p.ink; x.font = `italic 400 ${size}px ${SERIF}`;
  if (o.design !== 'papel' && !(o.design === 'liturgico' && o.litColor === 'blanco')) { x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 18 * u; }
  for (const l of lines) { x.fillText(l, W / 2, y); y += size * 1.28; }
  x.shadowBlur = 0;
  x.fillStyle = p.accent; x.fillRect(W / 2 - 40 * u, y + 6 * u, 80 * u, 5 * u);
  x.font = `800 ${42 * u}px ${SANS}`; x.fillStyle = p.accent; x.fillText(o.reference.toUpperCase(), W / 2, y + 90 * u);
  if (story) { x.font = `800 ${30 * u}px ${SANS}`; x.fillStyle = p.soft; x.globalAlpha = .8; x.fillText('ZARZU', W / 2, H * .8 + 40 * u); x.globalAlpha = 1; }
}

/** Crea la imagen y abre la hoja de compartir (para «Guardar imagen») o la descarga. */
export async function shareWallpaper(o: WallOptions): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const c = document.createElement('canvas'); await drawWallpaper(c, o);
  const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
  const file = new File([blob], o.device === 'historia' ? 'historia-zarzu.png' : `fondo-zarzu-${o.device}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  return 'downloaded';
}

/** Tablet si la pantalla es grande o el sistema dice que lo es; si no, móvil. */
export const guessDevice = (): WallDevice => {
  const ua = navigator.userAgent, tablet = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return tablet || Math.min(screen.width, screen.height) >= 700 ? 'tablet' : 'movil';
};

/** Frases de un evangelio para elegir una: ni muy cortas ni muy largas. */
export function sentencesOf(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  const parts = clean.match(/[^.!?]+[.!?]+[»"”]?/g) ?? [clean];
  return parts.map((s) => s.trim()).filter((s) => s.length >= 30 && s.length <= 230);
}
/** La frase que se propone por defecto: mejor si son palabras de Jesús (entre comillas) y de largo medio. */
export function bestSentence(list: string[]): string {
  const score = (s: string) => (/[«"“]/.test(s) ? 2 : 0) + (s.length >= 50 && s.length <= 170 ? 2 : 0) - (/^en aquel tiempo/i.test(s) ? 3 : 0);
  return [...list].sort((a, b) => score(b) - score(a))[0] ?? '';
}
