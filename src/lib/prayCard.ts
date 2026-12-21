// Tarjeta «Rezo por ti»: una imagen 1080×1350 para mandar por WhatsApp a quien tienes presente en tu oración.
export type PrayDesign = 'vela' | 'cielo' | 'papel';
export const PRAY_DESIGNS: { id: PrayDesign; label: string }[] = [{ id: 'vela', label: 'Vela' }, { id: 'cielo', label: 'Cielo' }, { id: 'papel', label: 'Papel' }];
export interface PrayOptions { design: PrayDesign; to: string; why?: string; verse: string; reference: string; from?: string }

const W = 1080, H = 1350, SERIF = 'Newsreader, Georgia, serif', SANS = 'Archivo, Arial, sans-serif';
function wrap(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}

function paint(x: CanvasRenderingContext2D, d: PrayDesign) {
  if (d === 'vela') {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0f08'); g.addColorStop(1, '#3a210f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 300;
    const glow = x.createRadialGradient(cx, cy, 0, cx, cy, 420); glow.addColorStop(0, 'rgba(255,190,90,.55)'); glow.addColorStop(.4, 'rgba(255,160,60,.18)'); glow.addColorStop(1, 'rgba(255,160,60,0)'); x.fillStyle = glow; x.fillRect(0, 0, W, H);
    // vela
    x.fillStyle = '#f3e6cf'; x.beginPath(); x.roundRect(cx - 42, cy + 20, 84, 190, 10); x.fill();
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(cx + 14, cy + 24, 24, 184);
    x.strokeStyle = '#2a1a0c'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, cy + 22); x.lineTo(cx, cy + 4); x.stroke();
    const f = x.createRadialGradient(cx, cy - 30, 2, cx, cy - 30, 60); f.addColorStop(0, '#fffbe6'); f.addColorStop(.35, '#ffd36b'); f.addColorStop(1, 'rgba(255,150,40,0)');
    x.fillStyle = f; x.beginPath(); x.moveTo(cx, cy - 92); x.bezierCurveTo(cx + 40, cy - 40, cx + 30, cy + 8, cx, cy + 8); x.bezierCurveTo(cx - 30, cy + 8, cx - 40, cy - 40, cx, cy - 92); x.fill();
    return { ink: '#fff6e6', soft: '#e8cfa8', accent: '#ffd36b', top: 600 };
  }
  if (d === 'cielo') {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5aa7ff'); g.addColorStop(.6, '#a9d4ff'); g.addColorStop(1, '#fff4dc'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = .18; x.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(W / 2, -60); x.lineTo(W / 2 - 900 + i * 225, H); x.lineTo(W / 2 - 860 + i * 225, H); x.closePath(); x.fill(); }
    x.restore();
    // Nubes suaves abajo
    for (const [cx, cy, r] of [[80, 1290, 260], [300, 1330, 300], [560, 1300, 280], [820, 1330, 300], [1040, 1290, 260], [430, 1380, 260], [700, 1390, 260]]) {
      const g2 = x.createRadialGradient(cx, cy, 0, cx, cy, r); g2.addColorStop(0, 'rgba(255,255,255,.95)'); g2.addColorStop(.55, 'rgba(255,255,255,.6)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g2; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    return { ink: '#0d2350', soft: '#284a86', accent: '#ffffff', top: 210 };
  }
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#a3742a'; x.lineWidth = 4; x.strokeRect(48, 48, W - 96, H - 96);
  x.strokeStyle = 'rgba(163,116,42,.45)'; x.lineWidth = 1.5; x.strokeRect(62, 62, W - 124, H - 124);
  // cruz pequeña
  x.fillStyle = '#8a2232'; x.fillRect(W / 2 - 5, 130, 10, 64); x.fillRect(W / 2 - 24, 150, 48, 10);
  return { ink: '#2a2214', soft: '#6e5f40', accent: '#8a2232', top: 250 };
}

export async function drawPrayCard(c: HTMLCanvasElement, o: PrayOptions) {
  await Promise.all([document.fonts.load(`italic 400 50px ${SERIF}`), document.fonts.load(`900 60px ${SANS}`)]).catch(() => {});
  c.width = W; c.height = H;
  const x = c.getContext('2d')!; x.clearRect(0, 0, W, H);
  const p = paint(x, o.design); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  let y = p.top;
  x.font = `800 34px ${SANS}`; x.fillStyle = p.soft; x.fillText(o.to.trim() ? 'HOY REZO POR TI' : 'HOY REZO', W / 2, y); y += 30;
  let ts = 130; x.font = `900 ${ts}px ${SANS}`;
  const name = o.to.trim() || 'por ti';
  while (x.measureText(name).width > W - 180 && ts > 60) { ts -= 4; x.font = `900 ${ts}px ${SANS}`; }
  y += ts * .9; x.fillStyle = p.ink; x.fillText(name, W / 2, y);
  if (o.why?.trim()) { y += 62; x.font = `italic 400 42px ${SERIF}`; x.fillStyle = p.soft; for (const l of wrap(x, o.why.trim(), W - 220).slice(0, 2)) { x.fillText(l, W / 2, y); y += 50; } y -= 50; }
  // versículo
  const room = H - 200 - (y + 80);
  let size = 50, lines: string[] = [];
  for (; size >= 32; size -= 2) { x.font = `italic 400 ${size}px ${SERIF}`; lines = wrap(x, `«${o.verse}»`, W - 220); if (lines.length * size * 1.3 + 60 <= room) break; }
  y += 80 + size; x.fillStyle = p.ink;
  for (const l of lines) { x.fillText(l, W / 2, y); y += size * 1.3; }
  x.font = `900 30px ${SANS}`; x.fillStyle = p.accent === '#ffffff' ? p.soft : p.accent; x.fillText(o.reference.toUpperCase(), W / 2, y + 12);
  if (o.from?.trim()) { x.font = `italic 400 42px ${SERIF}`; x.fillStyle = p.ink; x.fillText(`Con cariño, ${o.from.trim()}`, W / 2, H - 150); }
  x.font = `700 22px ${SANS}`; x.fillStyle = p.soft; x.globalAlpha = .8; x.fillText('Hecho con Zarzu', W / 2, H - 84); x.globalAlpha = 1;
}

export async function sharePrayCard(o: PrayOptions): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const c = document.createElement('canvas'); await drawPrayCard(c, o);
  const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
  const file = new File([blob], 'rezo-por-ti.png', { type: 'image/png' });
  const text = `Hoy rezo por ti${o.to.trim() ? `, ${o.to.trim()}` : ''}.`;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  return 'downloaded';
}
