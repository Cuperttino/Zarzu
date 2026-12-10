// Felicitaciones de Navidad: una imagen 1080×1350 con un versículo, para compartir por WhatsApp.
export type CardDesign = 'noche' | 'belen' | 'clasica';
export const CARD_DESIGNS: { id: CardDesign; label: string }[] = [
  { id: 'noche', label: 'Noche de estrellas' }, { id: 'belen', label: 'Belén' }, { id: 'clasica', label: 'Clásica' },
];
export interface CardOptions { design: CardDesign; title: string; verse: string; reference: string; to?: string; from?: string }

const W = 1080, H = 1350;
const SERIF = 'Newsreader, Georgia, serif', SANS = 'Archivo, Arial, sans-serif';

function wrap(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
// Números pseudoaleatorios fijos, para que las estrellas no cambien al escribir.
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function star(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, points = 4, inner = .28) {
  x.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = (i * Math.PI) / points - Math.PI / 2, rr = i % 2 ? r * inner : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.closePath(); x.fill();
}
function stable(x: CanvasRenderingContext2D, cx: number, base: number, s: number, color: string) {
  // Silueta del portal: tejado, establo y la Sagrada Familia (María, la cuna y José).
  x.fillStyle = color; x.beginPath();
  x.moveTo(cx - 170 * s, base); x.lineTo(cx - 170 * s, base - 150 * s); x.lineTo(cx - 205 * s, base - 150 * s); x.lineTo(cx, base - 270 * s);
  x.lineTo(cx + 205 * s, base - 150 * s); x.lineTo(cx + 170 * s, base - 150 * s); x.lineTo(cx + 170 * s, base); x.closePath(); x.fill();
  x.globalCompositeOperation = 'destination-out';
  x.fillRect(cx - 135 * s, base - 140 * s, 270 * s, 140 * s);
  x.globalCompositeOperation = 'source-over';
  x.beginPath(); x.ellipse(cx - 70 * s, base - 82 * s, 20 * s, 22 * s, 0, 0, Math.PI * 2); x.fill(); // María
  x.beginPath(); x.moveTo(cx - 100 * s, base); x.quadraticCurveTo(cx - 98 * s, base - 70 * s, cx - 70 * s, base - 62 * s); x.quadraticCurveTo(cx - 40 * s, base - 60 * s, cx - 30 * s, base); x.fill();
  x.beginPath(); x.ellipse(cx + 78 * s, base - 108 * s, 20 * s, 22 * s, 0, 0, Math.PI * 2); x.fill(); // José
  x.beginPath(); x.moveTo(cx + 50 * s, base); x.quadraticCurveTo(cx + 52 * s, base - 92 * s, cx + 78 * s, base - 88 * s); x.quadraticCurveTo(cx + 108 * s, base - 88 * s, cx + 108 * s, base); x.fill();
  x.fillRect(cx - 28 * s, base - 30 * s, 56 * s, 30 * s); // cuna
  x.beginPath(); x.ellipse(cx, base - 34 * s, 24 * s, 11 * s, 0, 0, Math.PI * 2); x.fill();
}
function holly(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, flip = 1) {
  x.save(); x.translate(cx, cy); x.scale(s * flip, s);
  for (const [a, dx] of [[-.5, -36], [.5, 36]] as const) {
    x.save(); x.translate(dx, 0); x.rotate(a); x.fillStyle = '#1f6b3a'; x.beginPath(); x.ellipse(0, 0, 44, 18, 0, 0, Math.PI * 2); x.fill(); x.restore();
  }
  x.fillStyle = '#c8102e'; for (const [bx, by] of [[-10, -8], [10, -8], [0, 8]]) { x.beginPath(); x.arc(bx, by, 11, 0, Math.PI * 2); x.fill(); }
  x.restore();
}

type Palette = { ink: string; soft: string; accent: string; ref: string };
function background(x: CanvasRenderingContext2D, d: CardDesign): Palette {
  const r = rnd(7);
  if (d === 'noche') {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1240'); g.addColorStop(.7, '#1b2a7a'); g.addColorStop(1, '#2b3bff'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { x.globalAlpha = .25 + r() * .6; x.beginPath(); x.arc(r() * W, r() * H * .8, r() * 2.6 + .6, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
    const glow = x.createRadialGradient(W - 190, 190, 0, W - 190, 190, 200); glow.addColorStop(0, 'rgba(255,225,77,.55)'); glow.addColorStop(1, 'rgba(255,225,77,0)'); x.fillStyle = glow; x.fillRect(0, 0, W, 450);
    x.fillStyle = '#ffe14d'; star(x, W - 190, 190, 70, 4, .22); x.fillStyle = '#fff6c2'; star(x, W - 190, 190, 30, 4, .3);
    stable(x, W / 2, H - 70, 1.05, '#070b2a');
    x.fillStyle = '#070b2a'; x.fillRect(0, H - 72, W, 72);
    return { ink: '#ffffff', soft: '#c9ccff', accent: '#ffe14d', ref: '#ffe14d' };
  }
  if (d === 'belen') {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2d1b4e'); g.addColorStop(.45, '#b4457a'); g.addColorStop(.75, '#ff8a3d'); g.addColorStop(1, '#ffc65c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { x.globalAlpha = .2 + r() * .5; x.beginPath(); x.arc(r() * W, r() * H * .35, r() * 2 + .5, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
    // Rayos de la estrella sobre el portal
    x.save(); x.globalAlpha = .18; x.fillStyle = '#fff6c2'; x.beginPath(); x.moveTo(W / 2, 140); x.lineTo(W / 2 - 230, H - 330); x.lineTo(W / 2 + 230, H - 330); x.closePath(); x.fill(); x.restore();
    x.fillStyle = '#fff6c2'; star(x, W / 2, 140, 64, 4, .2); x.fillStyle = '#ffffff'; star(x, W / 2, 140, 26, 4, .3);
    x.fillStyle = '#3a1a2e'; x.beginPath(); x.moveTo(0, H - 150); x.quadraticCurveTo(W * .3, H - 240, W * .55, H - 170); x.quadraticCurveTo(W * .8, H - 110, W, H - 190); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    stable(x, W / 2, H - 150, .78, '#3a1a2e');
    // Palmeras de Belén
    for (const [px, s] of [[120, 1], [W - 110, .85]] as const) {
      x.fillStyle = '#3a1a2e'; x.fillRect(px - 7 * s, H - 420 * s - 120, 14 * s, 300 * s);
      for (let k = 0; k < 6; k++) { x.save(); x.translate(px, H - 420 * s - 120); x.rotate(-Math.PI / 2 + (k - 2.5) * .55); x.beginPath(); x.ellipse(60 * s, 0, 70 * s, 12 * s, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
    }
    return { ink: '#ffffff', soft: '#ffe3ef', accent: '#fff6c2', ref: '#ffe14d' };
  }
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#c8102e'; x.lineWidth = 10; x.strokeRect(44, 44, W - 88, H - 88);
  x.strokeStyle = '#1f6b3a'; x.lineWidth = 3; x.strokeRect(66, 66, W - 132, H - 132);
  holly(x, 120, 120, 1.2); holly(x, W - 120, 120, 1.2, -1); holly(x, 120, H - 120, 1.2); holly(x, W - 120, H - 120, 1.2, -1);
  x.fillStyle = '#d4a017'; star(x, W / 2, 150, 46, 5, .45);
  return { ink: '#1d1a16', soft: '#5b544a', accent: '#c8102e', ref: '#1f6b3a' };
}

/** Dibuja la felicitación en el lienzo indicado (1080×1350). */
export async function drawCard(c: HTMLCanvasElement, o: CardOptions) {
  await Promise.all([document.fonts.load(`italic 400 60px ${SERIF}`), document.fonts.load(`400 48px ${SERIF}`), document.fonts.load(`900 44px ${SANS}`), document.fonts.load(`600 30px ${SANS}`)]).catch(() => {});
  c.width = W; c.height = H;
  const x = c.getContext('2d')!; x.clearRect(0, 0, W, H); x.textBaseline = 'alphabetic';
  const p = background(x, o.design), classic = o.design === 'clasica', center = classic || o.design === 'belen';
  const left = classic ? 140 : 96, maxW = W - left * 2 - (o.design === 'noche' ? 60 : 0);
  x.textAlign = center ? 'center' : 'left'; const tx = center ? W / 2 : left;
  let y = classic ? 300 : o.design === 'belen' ? 300 : 230;
  if (o.to) { x.font = `600 34px ${SANS}`; x.fillStyle = p.soft; x.fillText(`Para ${o.to}`, tx, y); y += 30; }
  // Título
  let ts = 118; x.font = `900 ${ts}px ${SANS}`;
  while (x.measureText(o.title).width > W - 160 && ts > 64) { ts -= 4; x.font = `900 ${ts}px ${SANS}`; }
  y += ts * .9; x.fillStyle = p.accent; x.fillText(o.title, tx, y);
  // Versículo: el tamaño se ajusta al hueco libre encima del dibujo
  const room = (classic ? H - 330 : o.design === 'belen' ? H - 560 : H - 520) - y - 90;
  let size = 76, lines: string[] = [];
  for (; size >= 34; size -= 2) { x.font = `italic 400 ${size}px ${SERIF}`; lines = wrap(x, `«${o.verse}»`, maxW); if (lines.length * size * 1.25 <= room) break; }
  y += 40 + size; x.fillStyle = p.ink;
  for (const l of lines) { x.fillText(l, tx, y); y += size * 1.25; }
  x.font = `900 36px ${SANS}`; x.fillStyle = p.ref; x.fillText(o.reference, tx, y + 14);
  // Firma y marca
  x.textAlign = center ? 'center' : 'left';
  if (o.from) { x.font = `italic 400 44px ${SERIF}`; x.fillStyle = classic ? p.ink : '#ffffff'; x.fillText(`Con cariño, ${o.from}`, tx, classic ? H - 200 : y + 100); }
  x.font = `600 24px ${SANS}`; x.fillStyle = classic ? p.soft : 'rgba(255,255,255,.75)'; x.textAlign = 'center'; x.fillText('Hecho con Zarzu', W / 2, classic ? H - 100 : H - 30);
}

/** Crea la imagen y la comparte (WhatsApp, etc.) o la descarga si el navegador no puede compartir archivos. */
export async function shareCard(o: CardOptions): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const c = document.createElement('canvas'); await drawCard(c, o);
  const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
  const file = new File([blob], 'felicitacion-navidad.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `${o.title} ${o.reference}` }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return 'downloaded';
}
