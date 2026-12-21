// «Rezo por ti»: una tarjeta para decirle a alguien que lo tienes presente en tu oración.
import { useEffect, useRef, useState } from 'react';
import { Button, Chip, Icon, Input, Page, Section } from '../components/ui.tsx';
import { drawPrayCard, PRAY_DESIGNS, sharePrayCard, type PrayDesign } from '../lib/prayCard.ts';
import { REZO_VERSES } from '../data/rezo.ts';
import { getState } from '../lib/store.ts';

export function RezoScreen() {
  const [to, setTo] = useState(''), [why, setWhy] = useState(''), [from, setFrom] = useState(() => getState().name || '');
  const [verse, setVerse] = useState(REZO_VERSES[0].id), [design, setDesign] = useState<PrayDesign>('vela'), [msg, setMsg] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null), v = REZO_VERSES.find((x) => x.id === verse)!;
  const opts = { design, to, why, verse: v.text, reference: v.reference, from };
  useEffect(() => { if (canvas.current) void drawPrayCard(canvas.current, opts); }, [design, to, why, verse, from]); // eslint-disable-line
  const share = async () => { setMsg(''); const r = await sharePrayCard(opts).catch(() => null); setMsg(r === 'downloaded' ? 'Imagen guardada en descargas.' : r === null ? 'No se ha podido crear la imagen.' : ''); };
  return <Page wide title="Rezo por ti" back="/oracion" subtitle="Dile a alguien que lo tienes presente en tu oración">
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-12">
      <div className="mx-auto w-full max-w-sm lg:order-2 lg:sticky lg:top-6">
        <canvas ref={canvas} width={1080} height={1350} className="block aspect-[4/5] w-full rounded-2xl border-2 border-[var(--edge)] shadow-[var(--shadow-float)]" role="img" aria-label="Vista previa de la tarjeta" />
      </div>
      <div className="lg:order-1">
        <Section title="¿Por quién rezas?">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className="text-[13px] font-medium text-muted">Su nombre</span><Input value={to} maxLength={24} onChange={(e) => setTo(e.target.value)} placeholder="Lucía, abuela, Pablo…" /></label>
            <label className="block sm:col-span-2"><span className="text-[13px] font-medium text-muted">Por qué rezas (opcional)</span><Input value={why} maxLength={60} onChange={(e) => setWhy(e.target.value)} placeholder="Por tu examen de mañana" /></label>
            <label className="block sm:col-span-2"><span className="text-[13px] font-medium text-muted">De (opcional)</span><Input value={from} maxLength={24} onChange={(e) => setFrom(e.target.value)} /></label>
          </div>
        </Section>
        <Section title="Versículo"><ul className="space-y-2">{REZO_VERSES.map((x) => <li key={x.id}><button onClick={() => setVerse(x.id)} aria-pressed={verse === x.id} className={`press w-full rounded-2xl border-2 p-3.5 text-left ${verse === x.id ? 'border-[var(--edge)] bg-pop-soft' : 'border-line hover:bg-surface'}`}>
          <span className="reading block text-[15.5px] leading-snug">{x.text}</span><span className="mt-1 block text-[13px] font-semibold text-gold">{x.reference}</span></button></li>)}</ul></Section>
        <Section title="Diseño"><div className="flex flex-wrap gap-2">{PRAY_DESIGNS.map((d) => <Chip key={d.id} active={design === d.id} onClick={() => setDesign(d.id)}>{d.label}</Chip>)}</div></Section>
        <Button className="mt-8 w-full !min-h-14 text-[17px]" onClick={share}><Icon name="send" size={20} />Enviar por WhatsApp</Button>
        {msg && <p className="mt-2 text-[14px] text-muted" role="status">{msg}</p>}
        <p className="mt-4 text-[13px] text-muted">Al pulsar, elige WhatsApp (o la app que quieras) y la persona. Versículos de la Biblia de Straubinger. La imagen se crea en tu móvil: no se envía a ningún servidor.</p>
      </div>
    </div>
  </Page>;
}
