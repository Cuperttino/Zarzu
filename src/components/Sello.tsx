// Sello de una iglesia para el pasaporte: dibujo vectorial con textura de tinta, como un sello de caucho real.
import { useId } from 'react';
import { shortName, stampDate, stampLook, twoLines, type StampIcon } from '../lib/pasaporte.ts';
import type { Visit } from '../lib/store.ts';

const FONT = 'Archivo, Arial, sans-serif';

function Glyph({ icon, x, y, s = 1, ink }: { icon: StampIcon; x: number; y: number; s?: number; ink: string }) {
  const t = `translate(${x - 12 * s} ${y - 12 * s}) scale(${s})`;
  if (icon === 'cross') return <path transform={t} fill={ink} d="M10.600 2h2.800v6h5.600v2.800h-5.600V22h-2.800V10.800H5V8h5.600z" />;
  if (icon === 'star') return <path transform={t} fill={ink} d="M12 1.500l2.300 6.600 6.700-1.300-4.400 5.200 4.400 5.200-6.700-1.300L12 22.500l-2.300-6.600-6.700 1.300 4.400-5.200L3 6.800l6.700 1.300z" />;
  if (icon === 'chalice') return <g transform={t} fill="none" stroke={ink} strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12c0 5.500-2.600 8.500-6 8.500S6 8.500 6 3Z" /><path d="M12 11.500v6.500M7.500 21h9M9.500 18h5" /><circle cx="12" cy="6" r="1.400" fill={ink} stroke="none" /></g>;
  return <g transform={t} fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d="M12 1v4.500M10.200 2.800h3.600" /><path d="M7 22V11.500l5-4.300 5 4.300V22Z" /><path d="M3 22v-6.500l4-2.500M21 22v-6.500l-4-2.500M10 22v-3.500a2 2 0 0 1 4 0V22M2 22h20" /></g>;
}

/** Un sello. `size` en píxeles; `animate` lo deja listo para la animación de estampado. */
export function Sello({ visit, size = 120, className = '', style, tilt = true }: { visit: Pick<Visit, 'id' | 'date' | 'church'>; size?: number; className?: string; style?: React.CSSProperties; tilt?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const look = stampLook(visit.church.id, visit.id), ink = look.ink, name = shortName(visit.church.name).toUpperCase(), town = (visit.church.town || 'Peregrino').toUpperCase(), date = stampDate(visit.date);
  const f = `ink${uid}`, top = `t${uid}`, bot = `b${uid}`;
  const fs = Math.max(7, Math.min(10.5, 12.5 - name.length * 0.15));
  const long = name.length > 22;
  let body: React.ReactNode;
  if (look.shape === 'circle') {
    body = <>
      <circle cx="60" cy="60" r="55" fill="none" stroke={ink} strokeWidth="3.600" />
      <circle cx="60" cy="60" r="40" fill="none" stroke={ink} strokeWidth="1.400" />
      <path id={top} d="M 13.500 60 A 46.500 46.500 0 0 1 106.500 60" fill="none" />
      <path id={bot} d="M 15 62 A 45 45 0 0 0 105 62" fill="none" />
      <text fill={ink} fontFamily={FONT} fontWeight="800" fontSize={fs} letterSpacing={long ? 0 : 1.2}><textPath href={`#${top}`} startOffset="50%" textAnchor="middle" {...(long ? { textLength: 136, lengthAdjust: 'spacingAndGlyphs' } : {})}>{name}</textPath></text>
      <text fill={ink} fontFamily={FONT} fontWeight="700" fontSize="7.600" letterSpacing="1.600" dy="5.500"><textPath href={`#${bot}`} startOffset="50%" textAnchor="middle">{town.length > 22 ? `${town.slice(0, 21)}…` : town}</textPath></text>
      <Glyph icon="star" x={8.500} y={60} s={0.26} ink={ink} /><Glyph icon="star" x={111.500} y={60} s={0.26} ink={ink} />
      <Glyph icon={look.icon} x={60} y={47} s={0.95} ink={ink} />
      <line x1="34" y1="63" x2="86" y2="63" stroke={ink} strokeWidth="1.200" />
      <text x="60" y="76" textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="900" fontSize="10.500" letterSpacing=".6">{date}</text>
      <text x="60" y="88" textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="700" fontSize="5.800" letterSpacing="1.600">VISITADO</text>
    </>;
  } else if (look.shape === 'oval') {
    const lines = twoLines(name, 18);
    body = <>
      <ellipse cx="60" cy="60" rx="56" ry="40" fill="none" stroke={ink} strokeWidth="3.400" />
      <ellipse cx="60" cy="60" rx="49" ry="33" fill="none" stroke={ink} strokeWidth="1.200" strokeDasharray="2 2.200" />
      <Glyph icon={look.icon} x={60} y={38} s={0.62} ink={ink} />
      {lines.map((l, i) => <text key={i} x="60" y={56 + i * 10 - (lines.length - 1) * 4} textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="900" fontSize={lines.length > 1 ? 8.800 : 9.800} letterSpacing=".4">{l}</text>)}
      <text x="60" y="78" textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="800" fontSize="8.400" letterSpacing="1">{date}</text>
      <text x="60" y="88" textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="700" fontSize="5.600" letterSpacing="1.400">{town.length > 24 ? `${town.slice(0, 23)}…` : town}</text>
    </>;
  } else if (look.shape === 'rect') {
    const lines = twoLines(name, 17);
    body = <>
      <rect x="6" y="18" width="108" height="84" rx="7" fill="none" stroke={ink} strokeWidth="3.400" />
      <rect x="11" y="23" width="98" height="74" rx="4" fill="none" stroke={ink} strokeWidth="1.100" />
      <rect x="11" y="23" width="98" height="17" fill={ink} />
      <text x="60" y="35" textAnchor="middle" fill="#fff" fontFamily={FONT} fontWeight="900" fontSize="8.600" letterSpacing="2.400">PEREGRINO</text>
      {lines.map((l, i) => <text key={i} x="60" y={53 + i * 10} textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="900" fontSize="8.800" letterSpacing=".3">{l}</text>)}
      <Glyph icon={look.icon} x={28} y={79} s={0.62} ink={ink} />
      <text x="70" y="82" textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="900" fontSize="10.400" letterSpacing=".4">{date}</text>
      <text x="60" y="93" textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="700" fontSize="5.600" letterSpacing="1.400">{town.length > 26 ? `${town.slice(0, 25)}…` : town}</text>
    </>;
  } else {
    const lines = twoLines(name, 16), oct = (r: number) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return `${60 + r * Math.cos(a)},${60 + r * Math.sin(a)}`; }).join(' ');
    body = <>
      <polygon points={oct(56)} fill="none" stroke={ink} strokeWidth="3.400" strokeLinejoin="round" />
      <polygon points={oct(49)} fill="none" stroke={ink} strokeWidth="1.200" strokeLinejoin="round" />
      <Glyph icon={look.icon} x={60} y={30} s={0.66} ink={ink} />
      <path d="M22 40h76l-4 6 4 6H22l4-6z" fill={ink} />
      <text x="60" y="49.500" textAnchor="middle" fill="#fff" fontFamily={FONT} fontWeight="900" fontSize="7.200" letterSpacing="2.200">VISITADO</text>
      {lines.map((l, i) => <text key={i} x="60" y={66 + i * 10} textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="900" fontSize="8.600" letterSpacing=".3">{l}</text>)}
      <text x="60" y={lines.length > 1 ? 93 : 85} textAnchor="middle" fill={ink} fontFamily={FONT} fontWeight="800" fontSize="8.600" letterSpacing=".8">{date}</text>
    </>;
  }
  return <svg viewBox="0 0 120 120" width={size} height={size} className={`sello ${className}`} style={{ transform: tilt ? `rotate(${look.tilt}deg)` : undefined, ...style }} role="img" aria-label={`Sello de ${visit.church.name}, ${date}`}>
    <defs>
      {/* Tinta gastada: huecos irregulares y bordes un poco temblorosos */}
      <filter id={f} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed={look.seed} result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.300 1.650" result="m" />
        <feComposite in="SourceGraphic" in2="m" operator="in" result="t" />
        <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="1" seed={look.seed + 3} result="w" />
        <feDisplacementMap in="t" in2="w" scale="1.800" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
    <g filter={`url(#${f})`} opacity=".9">{body}</g>
  </svg>;
}
