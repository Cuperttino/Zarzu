// Tema navideño: el belén del Inicio. Portal con la Sagrada Familia, el buey y la mula, un pastor
// y los Reyes Magos, que cada día se acercan un poco más y llegan al portal el 6 de enero.
import { babyInManger, daysToEpiphany, magiProgress } from '../lib/advent.ts';
import { useChristmas } from '../lib/store.ts';
import { Link, useWide } from './ui.tsx';

const INK = '#120d2b', SKIN = '#f2c9a0';
const STARS = Array.from({ length: 34 }, (_, i) => { const r = (n: number) => ((Math.sin(i * 91.7 + n * 13.3) + 1) / 2); return { x: r(1) * 480, y: r(2) * 120 + 4, s: r(3) * 1.3 + .5, d: r(4) * 3 }; });

function Camel({ x, y, s, robe, skin, crown = '#ffc83d', beard }: { x: number; y: number; s: number; robe: string; skin: string; crown?: string; beard?: string }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
    {[-11, -5, 6, 12].map((lx, k) => <line key={k} x1={lx} y1="0" x2={lx + (k % 2 ? 1 : -1)} y2="-17" strokeWidth="2.6" strokeLinecap="round" />)}
    <ellipse cx="0" cy="-22" rx="16" ry="8" fill="#c8955a" />
    <ellipse cx="3" cy="-29" rx="8" ry="6" fill="#c8955a" />
    <path d="M-13 -24 Q -24 -29 -21 -41" fill="none" stroke="#c8955a" strokeWidth="6" strokeLinecap="round" />
    <path d="M-13 -24 Q -24 -29 -21 -41" fill="none" strokeWidth="1.2" />
    <ellipse cx="-24" cy="-42" rx="6.5" ry="3.8" fill="#c8955a" />
    <path d="M-4 -30 L 10 -30 L 4 -50 Z" fill={robe} />
    <circle cx="3.5" cy="-53" r="4.4" fill={skin} />
    {beard && <path d="M0.5 -52 Q 3.5 -45 6.5 -52 Z" fill={beard} strokeWidth="1" />}
    <path d="M-0.5 -56 L -1.5 -62 L 1.5 -59 L 3.5 -63.5 L 5.5 -59 L 8.5 -62 L 7.5 -56 Z" fill={crown} strokeWidth="1.2" />
    <rect x="-6.5" y="-38" width="5" height="4.5" rx="1" fill="#ffc83d" strokeWidth="1" />
  </g>;
}

/** Escena del belén (SVG). `progress` 0–1: cuánto han avanzado los Reyes Magos. */
export function BelenScene({ progress, baby, fill = false }: { progress: number; baby: boolean; fill?: boolean }) {
  // Los Reyes vienen de lejos (pequeños, en la colina) y llegan junto al portal (grandes, delante).
  const p = progress, s = .55 + p * .45, gx = 346 - p * 24, gy = 168 + p * 26, gap = 34 * s;
  return <svg viewBox="0 0 480 220" preserveAspectRatio={fill ? 'xMidYMax slice' : 'xMidYMax meet'} className="block h-full w-full" role="img"
    aria-label={`Belén: el portal con ${baby ? 'el Niño Jesús en el pesebre' : 'el pesebre vacío esperando al Niño'}, María y José, el buey y la mula, un pastor y los Reyes Magos de camino`}>
    <defs>
      <radialGradient id="belen-glow" cx="50%" cy="60%" r="55%"><stop offset="0" stopColor="#ffe9a3" /><stop offset=".55" stopColor="#ffcf5c" stopOpacity=".55" /><stop offset="1" stopColor="#ffcf5c" stopOpacity="0" /></radialGradient>
      <linearGradient id="belen-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6c2" stopOpacity=".55" /><stop offset="1" stopColor="#fff6c2" stopOpacity="0" /></linearGradient>
    </defs>
    {STARS.map((t, i) => <circle key={i} className="twinkle" style={{ animationDelay: `${t.d}s` }} cx={t.x} cy={t.y} r={t.s} fill="#fff" />)}
    {/* Estrella de Belén y su rayo sobre el portal */}
    <path d="M352 34 L 200 150 L 286 150 Z" fill="url(#belen-ray)" />
    <g className="star-glow" transform="translate(112 0)"><circle cx="240" cy="30" r="20" fill="#ffe14d" opacity=".25" />
      <path d="M240 8 L244 26 L262 30 L244 34 L240 52 L236 34 L218 30 L236 26 Z" fill="#ffe14d" stroke={INK} strokeWidth="1.4" />
      <path d="M240 20 L242 28 L250 30 L242 32 L240 40 L238 32 L230 30 L238 28 Z" fill="#fff" /></g>
    {/* Colinas */}
    <path d="M0 176 Q 70 150 150 168 T 300 170 Q 380 140 480 160 L480 220 L0 220 Z" fill="#241a52" />
    <path d="M0 194 Q 120 180 240 192 T 480 190 L480 220 L0 220 Z" fill="#1a1238" />
    {/* Pastor y ovejas */}
    <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M92 196 L 82 160 L 102 160 Z" fill="#8a6a3d" />
      <circle cx="92" cy="154" r="6" fill={SKIN} /><path d="M85 152 Q 92 142 99 152 L 99 156 L 85 156 Z" fill="#d9c7a1" />
      <path d="M108 196 L 108 146 Q 108 138 101 140" fill="none" stroke="#6b4a24" strokeWidth="2.6" strokeLinecap="round" />
      {[[56, 196, 1], [128, 199, .85]].map(([x, y, k], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
        <line x1="-7" y1="0" x2="-7" y2="-7" strokeWidth="2.2" /><line x1="7" y1="0" x2="7" y2="-7" strokeWidth="2.2" />
        <ellipse cx="0" cy="-12" rx="13" ry="8" fill="#fff" /><ellipse cx="-13" cy="-15" rx="5" ry="4" fill="#3a2e2a" /></g>)}
    </g>
    {/* Portal */}
    <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
      <rect x="182" y="120" width="116" height="76" fill="#3b2a1a" />
      <circle cx="240" cy="168" r="78" fill="url(#belen-glow)" stroke="none" className="portal-glow" />
      {/* Buey y mula, al fondo */}
      <g strokeWidth="1.5"><path d="M196 140 q -8 -6 -4 -12 M214 140 q 8 -6 4 -12" fill="none" stroke="#f4ead2" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="205" cy="150" rx="11" ry="10" fill="#7a4a2a" /><ellipse cx="203" cy="157" rx="7" ry="5" fill="#b88a6a" /></g>
      <g strokeWidth="1.5"><path d="M268 144 l -3 -16 l 7 12 M282 144 l 3 -16 l -7 12" fill="#8c8c8c" />
        <ellipse cx="275" cy="152" rx="9" ry="10" fill="#8c8c8c" /><ellipse cx="276" cy="159" rx="6" ry="4.5" fill="#c9c9c9" /></g>
      {/* María */}
      <g strokeWidth="1.6"><path d="M214 146 Q 198 160 200 194 L 230 194 Q 230 162 214 146 Z" fill="#2b5bd7" />
        <path d="M207 156 Q 214 146 221 156 L 220 162 L 208 162 Z" fill="#fff" /><circle cx="214" cy="158" r="5.6" fill={SKIN} /></g>
      {/* José */}
      <g strokeWidth="1.6"><path d="M266 140 L 256 194 L 280 194 Z" fill="#8a5a2b" />
        <circle cx="267" cy="138" r="6" fill={SKIN} /><path d="M262 139 Q 267 150 272 139 Z" fill="#5a3a1a" strokeWidth="1" />
        <path d="M285 194 L 285 128" stroke="#6b4a24" strokeWidth="2.6" strokeLinecap="round" /><circle cx="285" cy="127" r="3" fill="#fff" strokeWidth="1" /></g>
      {/* Pesebre: vacío hasta Nochebuena */}
      <g strokeWidth="1.6"><path d="M224 182 L 256 182 L 252 196 L 228 196 Z" fill="#a8723f" />
        <path d="M223 182 Q 240 174 257 182 Z" fill="#f5d36b" />
        {baby && <g><circle cx="231" cy="175" r="9" fill="none" stroke="#ffc83d" strokeWidth="2" /><ellipse cx="242" cy="177" rx="11" ry="5" fill="#fff" /><circle cx="231" cy="176" r="4.6" fill={SKIN} /></g>}
      </g>
      {/* Tejado de paja */}
      <path d="M168 128 L 240 92 L 312 128 L 306 134 L 240 101 L 174 134 Z" fill="#c9923e" />
      <path d="M180 196 L 180 126 M300 196 L 300 126" stroke="#6b4a24" strokeWidth="5" />
    </g>
    {/* Reyes Magos: Melchor, Gaspar y Baltasar */}
    <Camel x={gx} y={gy} s={s} robe="#6b2fb3" skin={SKIN} beard="#fff" />
    <Camel x={gx + gap} y={gy} s={s} robe="#1f8a4c" skin={SKIN} beard="#8a5a2b" />
    <Camel x={gx + gap * 2} y={gy} s={s} robe="#c8102e" skin="#7a4a2a" />
  </svg>;
}

/** Tarjeta del belén en el Inicio, solo con el tema navideño puesto. */
export function BelenBanner({ now = new Date() }: { now?: Date }) {
  const on = useChristmas(), wide = useWide();
  if (!on) return null;
  const baby = babyInManger(now), left = daysToEpiphany(now);
  const title = baby ? (left === 0 ? '¡Hoy llegan los Reyes Magos!' : 'Ha nacido el Salvador') : 'El pesebre espera al Niño';
  const sub = left === 0 ? 'Adoran al Niño y le ofrecen oro, incienso y mirra' : `Los Reyes Magos están de camino: ${left === 1 ? 'llegan mañana' : `llegan en ${left} días`}`;
  return <Link to="/adviento" label={`${title}. ${sub}`} className="belen brut press rise relative mt-5 block h-[15.5rem] overflow-hidden rounded-2xl lg:mt-8 lg:h-[19rem]" style={{ animationDelay: '80ms' }}>
    <BelenScene progress={magiProgress(now)} baby={baby} fill={!wide} />
    <span className="pointer-events-none absolute left-4 top-3.5 max-w-[56%] text-white lg:left-6 lg:top-5">
      <span className="display block text-[1.4rem] leading-none lg:text-[2.2rem]">{title}</span>
      <span className="mt-1 block text-[12.5px] font-semibold leading-snug text-[#e9e3ff] lg:text-[14.5px]">{sub}</span>
    </span>
  </Link>;
}
