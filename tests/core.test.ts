import test from 'node:test';
import assert from 'node:assert/strict';
import { easter, keys, litDay, upcoming } from '../src/lib/calendar.ts';
import { pickVerse, type Verse } from '../src/lib/verses.ts';
import { parseReference, type BookMeta } from '../src/lib/bible.ts';
import { MARTYROLOGY, QUOTES } from '../src/data/saints.ts';
import { rosarySteps, chapletSteps, mysteriesOfDay } from '../src/data/prayers.ts';
import { parseFeed } from '../server/rss.ts';
import { classify } from '../server/news.ts';
import { toPlace, classifyPlace } from '../server/places.ts';
import { parseSaints } from '../server/liturgy.ts';
import { encryptPayload, generateVapid, isDue, vapidHeader } from '../server/push.ts';
import crypto from 'node:crypto';
import fs from 'node:fs';

test('Pascua en fechas conocidas', () => {
  assert.equal(easter(2024), '2024-03-31'); assert.equal(easter(2025), '2025-04-20'); assert.equal(easter(2026), '2026-04-05'); assert.equal(easter(2027), '2027-03-28'); assert.equal(easter(2030), '2030-04-21');
});
test('fechas clave de 2026 y 2027', () => {
  const k = keys(2026); assert.equal(k.ash, '2026-02-18'); assert.equal(k.pentecost, '2026-05-24'); assert.equal(k.advent1, '2026-11-29'); assert.equal(k.christKing, '2026-11-22'); assert.equal(k.baptism, '2026-01-11');
  assert.equal(keys(2027).ash, '2027-02-10');
});
test('coincide con lo publicado por la fuente litúrgica para hoy', () => {
  const l = litDay('2026-11-05');
  assert.equal(l.title, 'Jueves de la XXXI semana del Tiempo Ordinario'); assert.equal(l.color, 'verde'); assert.equal(l.season, 'ordinario');
});
test('tiempos y colores', () => {
  assert.equal(litDay('2026-12-13').color, 'rosa'); assert.match(litDay('2026-12-13').title, /III Domingo de Adviento/);
  assert.equal(litDay('2026-03-15').color, 'rosa');
  assert.equal(litDay('2026-04-03').title, 'Viernes Santo de la Pasión del Señor'); assert.equal(litDay('2026-04-03').color, 'rojo');
  assert.equal(litDay('2026-04-05').season, 'pascua'); assert.equal(litDay('2026-03-30').season, 'semana-santa');
  assert.equal(litDay('2026-12-25').title, 'La Natividad del Señor'); assert.equal(litDay('2026-01-06').title, 'La Epifanía del Señor');
  assert.equal(litDay('2026-11-22').rank, 1);
  assert.equal(litDay('2026-05-17').title, 'La Ascensión del Señor');
  assert.equal(litDay('2026-06-07').title, 'El Santísimo Cuerpo y Sangre de Cristo');
});
test('ciclos', () => { assert.equal(litDay('2026-11-05').cycle, 'A'); assert.equal(litDay('2026-11-29').cycle, 'B'); assert.equal(litDay('2026-11-05').weekdayCycle, 'II'); assert.equal(litDay('2026-11-29').weekdayCycle, 'I'); });
test('santoral y precedencias', () => {
  assert.equal(litDay('2026-07-25').rank, 1); assert.match(litDay('2026-07-25').title, /Santiago/);
  assert.equal(litDay('2026-10-15').rank, 2);
  assert.equal(litDay('2026-10-04').rank, 'domingo'); // san Francisco cede al domingo en 2026
  assert.match(litDay('2026-09-14').title, /Exaltación/);
  assert.match(litDay('2026-08-09').title, /Domingo/); // fiesta de santo cede al domingo ordinario
  assert.match(litDay('2026-08-06').title, /Transfiguración/);
  assert.match(litDay('2026-11-02').title, /fieles difuntos/);
  assert.equal(litDay('2026-11-01').rank, 1); // Todos los Santos prevalece sobre el domingo
});
test('traslados de solemnidades', () => {
  // 2027: 19 de marzo es viernes de la V semana de Cuaresma; 25 de marzo es Jueves Santo.
  assert.match(litDay('2027-03-19').title, /San José/);
  assert.equal(litDay('2027-03-25').title, 'Jueves Santo');
  assert.match(litDay('2027-04-05').title, /Anunciación/);
  // 2028: 8 de diciembre es viernes; 2030: domingo de Adviento → lunes 9.
  assert.match(litDay('2030-12-09').title, /Inmaculada/); assert.match(litDay('2030-12-08').title, /II Domingo de Adviento/);
  // 2024: san José no se movió; 2035: 19 de marzo es Lunes Santo → sábado anterior.
  assert.match(litDay('2035-03-17').title, /San José/);
});
test('todos los días de varios años tienen título y semana coherente', () => {
  for (let y = 2025; y <= 2040; y++) for (let d = new Date(y, 0, 1, 12); d.getFullYear() === y; d.setDate(d.getDate() + 1)) {
    const s = `${y}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, l = litDay(s);
    assert.ok(l.title && !/undefined/.test(l.title), s); if (l.season === 'ordinario' && l.week !== null) assert.ok(l.week >= 1 && l.week <= 34, `${s} ${l.week}`);
  }
  assert.equal(upcoming('2026-11-05', 3).length, 3);
});
test('santoral con todos los días', () => { assert.deepEqual(MARTYROLOGY.map((m) => m.length), [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]); assert.ok(QUOTES.every((q) => q.source)); });

const catalog: Verse[] = JSON.parse(fs.readFileSync('public/data/verses.json', 'utf8'));
test('catálogo amplio y único', () => { assert.ok(catalog.length > 1000); assert.equal(new Set(catalog.map((v) => v.id)).size, catalog.length); });
test('el texto de cada versículo procede de la Biblia incluida', () => {
  for (const v of catalog.slice(0, 200)) { const b = JSON.parse(fs.readFileSync(`public/bible/${v.book}.json`, 'utf8')); assert.ok(b.chapters[v.c]?.[v.v], v.id); }
});
test('antirrepetición: no repite hasta agotar y luego recupera los más antiguos', () => {
  const hist: { day: string; id: string }[] = []; const start = Date.UTC(2026, 0, 1);
  const day = (i: number) => new Date(start + i * 86400000).toISOString().slice(0, 10);
  for (let i = 0; i < catalog.length; i++) { const v = pickVerse(catalog, hist, day(i), 'user-a'); assert.ok(!hist.some((h) => h.id === v.id), `repetido en ${i}`); hist.push({ day: day(i), id: v.id }); }
  const oldest = new Set(hist.slice(0, Math.ceil(catalog.length * 0.05)).map((h) => h.id));
  const next = pickVerse(catalog, hist, day(catalog.length), 'user-a');
  assert.ok(oldest.has(next.id), 'debe volver uno de los más antiguos');
});
test('misma elección en dos dispositivos; distinta para otra persona', () => {
  const h = [{ day: '2026-11-04', id: catalog[3].id }];
  assert.equal(pickVerse(catalog, h, '2026-11-05', 'u1').id, pickVerse(catalog, [...h], '2026-11-05', 'u1').id);
  const diff = Array.from({ length: 20 }, (_, i) => pickVerse(catalog, [], `2026-11-${String(i + 1).padStart(2, '0')}`, 'u1').id !== pickVerse(catalog, [], `2026-11-${String(i + 1).padStart(2, '0')}`, 'u2').id);
  assert.ok(diff.some(Boolean));
});
test('evita el mismo libro reciente y favorece el tiempo litúrgico', () => {
  const v = pickVerse(catalog, [], '2026-03-01', 's', 'cuaresma'); assert.ok(['conversion', 'misericordia', 'caridad', 'humildad'].includes(v.theme));
});

test('citas bíblicas', () => {
  const { books } = JSON.parse(fs.readFileSync('public/data/books.json', 'utf8')) as { books: BookMeta[] };
  const r = (q: string) => { const x = parseReference(q, books); return x && `${x.book.code} ${x.c} ${x.v ?? ''}`.trim(); };
  assert.equal(r('Jn 3,16'), 'JHN 3 16'); assert.equal(r('1 Cor 13'), '1CO 13'); assert.equal(r('Salmo 22:1'), 'PSA 22 1'); assert.equal(r('juan 3'), 'JHN 3'); assert.equal(r('Eclo 2,1'), 'SIR 2 1'); assert.equal(r('Hch 2,1'), 'ACT 2 1'); assert.equal(r('misericordia'), null);
});
test('rosario: 53 avemarías y 6 padrenuestros', () => {
  const s = rosarySteps('gozosos'); assert.equal(s.filter((x) => x.id.startsWith('am')).length, 53); assert.equal(s.filter((x) => x.id.startsWith('pn')).length, 6); assert.equal(s.filter((x) => x.id.startsWith('mi-')).length, 5);
  assert.equal(chapletSteps().filter((x) => x.id.startsWith('do-')).length, 50);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(mysteriesOfDay), ['gloriosos', 'gozosos', 'dolorosos', 'gloriosos', 'luminosos', 'dolorosos', 'gozosos']);
});

const RSS = `<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>X</title>
<item><title><![CDATA[El Papa recibe a los obispos de España &amp; más]]></title><link>https://a.es/1</link><pubDate>Thu, 05 Nov 2026 08:00:00 +0100</pubDate><description><![CDATA[<p>Resumen <b>real</b></p>]]></description><media:content url="https://a.es/1.jpg" medium="image"/></item>
<item><title>Sin fecha</title><link>https://a.es/2</link></item>
<item><title>Con foto en contenido</title><link>https://a.es/3</link><pubDate>Wed, 04 Nov 2026 08:00:00 GMT</pubDate><content:encoded><![CDATA[<img src="https://a.es/3.png"> texto]]></content:encoded><category>Cofradías</category></item></channel></rss>`;
test('RSS: conserva fecha real, imagen y resumen sin HTML', () => {
  const items = parseFeed(RSS);
  const a = items.find((i) => i.link === 'https://a.es/1')!; assert.equal(a.title, 'El Papa recibe a los obispos de España & más'); assert.equal(a.image, 'https://a.es/1.jpg'); assert.match(a.summary, /Resumen real/); assert.ok(a.date);
  assert.equal(items.find((i) => i.link === 'https://a.es/2')?.date ?? null, null);
  assert.equal(items.find((i) => i.link === 'https://a.es/3')!.image, 'https://a.es/3.png');
  const c = classify(a, []); assert.ok(c.includes('papa') && c.includes('espana'));
});
test('clasificación de noticias: «Santa Sede» no es de santos', () => {
  assert.ok(!classify({ title: 'La Santa Sede publica un documento', categories: [], link: '', summary: '', date: null, image: null }, []).includes('santos'));
  assert.ok(classify({ title: 'Hermandad del Gran Poder y su capataz', categories: [], link: '', summary: '', date: null, image: null }, []).includes('cofradias'));
});
test('templos: excluye otras confesiones y nunca inventa horarios', () => {
  assert.equal(toPlace({ type: 'node', id: 1, lat: 1, lon: 1, tags: { name: 'Iglesia Evangélica', religion: 'christian' } }), null);
  assert.equal(toPlace({ type: 'node', id: 1, lat: 1, lon: 1, tags: { name: 'St', religion: 'christian', denomination: 'orthodox' } }), null);
  const p = toPlace({ type: 'way', id: 2, center: { lat: 36.7, lon: -3.5 }, tags: { name: 'Parroquia de la Encarnación', amenity: 'place_of_worship', religion: 'christian', denomination: 'catholic' } })!;
  assert.equal(p.kind, 'parroquia'); assert.equal(p.mass.status, 'unavailable'); assert.equal(p.mass.text, null);
  const q = toPlace({ type: 'node', id: 3, lat: 1, lon: 1, tags: { name: 'Catedral', service_times: 'Su 10:00', check_date: '2025-01-01' } })!;
  assert.equal(q.mass.status, 'community'); assert.equal(q.kind, 'catedral'); assert.equal(q.mass.checkedOn, '2025-01-01');
  assert.equal(classifyPlace({ name: 'Monasterio de San Jerónimo' }), 'monasterio'); assert.equal(classifyPlace({ name: 'Convento de Santa Clara' }), 'convento'); assert.equal(classifyPlace({ name: 'Basílica del Gran Poder' }), 'basilica');
});
test('saneado de lecturas y chat', () => {
  assert.deepEqual(parseSaints('<a href="#">San Carlos</a><a href="#">Santa Inés</a>'), ['San Carlos', 'Santa Inés']);
});
test('Web Push: cifrado RFC 8291 descifrable y VAPID verificable', () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16);
  const body = encryptPayload(Buffer.from('{"title":"hola"}'), ua.getPublicKey().toString('base64url'), auth.toString('base64url'));
  const salt = body.subarray(0, 16), idlen = body[20], as = body.subarray(21, 21 + idlen), enc = body.subarray(21 + idlen);
  const hk = (s: Buffer, i: Buffer, info: Buffer, n: number) => Buffer.from(crypto.hkdfSync('sha256', i, s, info, n));
  const ikm = hk(auth, ua.computeSecret(as), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), as]), 32);
  const d = crypto.createDecipheriv('aes-128-gcm', hk(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), hk(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12));
  d.setAuthTag(enc.subarray(enc.length - 16));
  const out = Buffer.concat([d.update(enc.subarray(0, enc.length - 16)), d.final()]);
  assert.equal(out.subarray(0, out.length - 1).toString(), '{"title":"hola"}');
  const v = generateVapid(), h = vapidHeader('https://push.example/x', v.publicKey, v.privateKey, 'mailto:a@b.c');
  assert.match(h, /^vapid t=.+, k=/);
  assert.equal(isDue({ id: 'g', time: '08:30', enabled: true }, 'Europe/Madrid', new Date('2026-11-05T07:40:00Z')).due, true);
  assert.equal(isDue({ id: 'g', time: '08:30', enabled: true }, 'Europe/Madrid', new Date('2026-11-05T12:00:00Z')).due, false);
});

import { parseSchedule, nextMasses, weeklyRows } from '../src/lib/massTimes.ts';
test('horarios de misa: formato OpenStreetMap', () => {
  const w = parseSchedule('Mo-Sa 19:00; Su 10:00,12:00')!;
  assert.deepEqual(w[0], [600, 720]); assert.deepEqual(w[3], [1140]);
  assert.deepEqual(weeklyRows(w), [{ days: 'Lunes a sábado', times: '19:00' }, { days: 'Domingo', times: '10:00, 12:00' }]);
});
test('horarios de misa: castellano', () => {
  const w = parseSchedule('De lunes a viernes 19:30\nSábados 20:00; Domingos 11:00 y 13:00')!;
  assert.deepEqual(w[1], [1170]); assert.deepEqual(w[6], [1200]); assert.deepEqual(w[0], [660, 780]);
  assert.deepEqual(parseSchedule('L-V 8.30')![5], [510]);
});
test('horarios de misa: lo dudoso no se calcula', () => {
  assert.equal(parseSchedule('Jul-Aug Su 10:00'), null);
  assert.equal(parseSchedule('Consultar en la parroquia'), null);
  assert.equal(parseSchedule('Su 10:00; Sa 19:00 (en verano 20:00)'), null);
  assert.equal(parseSchedule(''), null);
});
test('próximas misas', () => {
  const w = parseSchedule('Mo-Sa 19:00; Su 10:00,12:00')!;
  const sat = new Date(2026, 10, 7, 18, 30); // sábado
  const n = nextMasses(w, sat);
  assert.equal(n[0].at.getHours(), 19); assert.equal(n[0].dayOffset, 0);
  assert.equal(n[1].at.getDay(), 0); assert.equal(n[1].at.getHours(), 10);
  assert.equal(nextMasses(w, new Date(2026, 10, 7, 19, 3))[0].at.getHours(), 19); // empezó hace 3 min
});

import { mergeDays, madridDays, adorationsFor } from '../server/misas.ts';
test('misas.org: une hoy y mañana y ordena las horas', () => {
  const raw = (mass: string[] | null) => ({ id: 7, name: ' Parroquia X ', uri: 'parroquia-x', addr: 'Calle 1', loc: 'Motril', lat: '36.74', long: '-3.52', pic: null, mass: mass && mass.map((time) => ({ time })) });
  const [c] = mergeDays(['2026-11-08', '2026-11-09'], [[raw(['19:30', '09:00', '09:00'])], [raw(['20:00'])]]);
  assert.equal(c.name, 'Parroquia X'); assert.deepEqual(c.masses['2026-11-08'], ['09:00', '19:30']); assert.deepEqual(c.masses['2026-11-09'], ['20:00']);
  assert.equal(c.url, 'https://misas.org/p/parroquia-x/2026-11-08');
  assert.deepEqual(mergeDays(['a', 'b'], [[raw(null)], []])[0].masses, {});
  assert.deepEqual(madridDays(new Date('2026-11-08T23:30:00Z')), ['2026-11-09', '2026-11-10']);
});
test('misas.org: adoraciones del día', () => {
  const raw = [{ begin: '19:00', end: '20:00', type: 'Normal', days: [0], comments: 'en invierno' }, { begin: '00:00', end: '00:00', type: 'Perpetua', days: [0, 1, 2, 3, 4, 5, 6] }, { begin: '09:00', end: '14:00', type: 'Prolongada', days: [1] }];
  assert.deepEqual(adorationsFor(raw, '2026-11-08').map((a) => a.type), ['perpetua', 'normal']); // domingo
  assert.deepEqual(adorationsFor(raw, '2026-11-09').map((a) => `${a.type} ${a.begin}`), ['perpetua 00:00', 'prolongada 09:00']); // lunes
  assert.equal(adorationsFor(raw, '2026-11-08')[1].note, 'en invierno');
  assert.deepEqual(adorationsFor(null, '2026-11-08'), []);
});

import { bestStreak, progressOf, earned } from '../src/lib/badges.ts';
test('insignias: racha más larga y progreso', () => {
  assert.equal(bestStreak(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-05', '2026-11-06']), 3);
  assert.equal(bestStreak([]), 0);
  const act = [
    ...Array.from({ length: 16 }, (_, i) => ({ kind: 'reading' as const, ref: `MRK.${i + 1}`, label: '', day: '2026-11-0' + ((i % 7) + 1) })),
    { kind: 'rosary' as const, ref: 'rosario-gloriosos', label: '', day: '2026-11-01' },
    { kind: 'reading' as const, ref: 'dia-2026-11-01', label: '', day: '2026-11-01' },
  ];
  const p = progressOf(act);
  assert.equal(p.chapters, 16); assert.equal(p.gospelBooks, 1); assert.equal(p.rosaries, 1); assert.equal(p.bestStreak, 7);
  const ids = earned(p).map((b) => b.id);
  for (const id of ['llama', 'semana', 'rosario1', 'cap10', 'evangelista']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('mes'));
});

import { countdowns, findSaints } from '../src/lib/extras.ts';
test('cuenta atrás litúrgica', () => {
  const c = countdowns('2026-11-09', { name: 'Santiago', date: '07-25' });
  assert.equal(c[0].id, 'adviento'); assert.equal(c[0].date, '2026-11-29'); assert.equal(c[0].days, 20);
  assert.equal(c.find((x) => x.id === 'navidad')!.days, 46);
  assert.equal(c.find((x) => x.id === 'pascua')!.date, '2027-03-28');
  assert.equal(c.find((x) => x.id === 'santo')!.date, '2027-07-25');
  assert.equal(countdowns('2026-12-25').find((x) => x.id === 'navidad')!.days, 0);
});
test('tu santo: búsqueda por nombre', () => {
  const r = findSaints('santiago');
  assert.ok(r.some((s) => s.date === '07-25'), JSON.stringify(r));
  assert.ok(findSaints('teresa').some((s) => s.date === '10-15'));
  assert.deepEqual(findSaints('xy'), []);
});

import { mergeDocs, activityByYear, type Doc } from '../src/lib/cloudMerge.ts';
const doc = (p: Partial<Doc>): Doc => ({ name: '', settings: { theme: 'light', readingScale: 1 }, place: null, lastRead: null, rosary: null, parish: null, misa: null, avatar: null, mySaint: null, favorites: [], favGone: {}, verses: [], godSpeaks: [], badgesSeen: null, album: {}, activity: [], journal: {}, examenes: {}, novena: {}, corona: {}, pasaporte: {}, plan: null, newsSeen: null, grupos: [], gruposGone: {}, rev: {}, ...p });
test('sincronización: une dos dispositivos sin perder nada', () => {
  const fav = (id: string, at: string) => ({ kind: 'verse' as const, id, title: id, at });
  const móvil = doc({ name: 'Santi', rev: { name: 100, settings: 300 }, settings: { theme: 'dark', readingScale: 1 }, favorites: [fav('a', '2026-12-01T10:00:00Z'), fav('b', '2026-12-01T11:00:00Z')],
    activity: [{ kind: 'prayer', ref: 'x', label: 'X', day: '2026-12-01' }], journal: { '2026-12-01': { text: 'móvil', updated: '2026-12-01T20:00:00Z' } }, verses: [{ day: '2026-12-02', id: 'v1' }] });
  const nube: Partial<Doc> = { name: 'Santiago', rev: { name: 200, settings: 50 }, settings: { theme: 'light', readingScale: 1.2 }, favorites: [fav('c', '2026-11-30T10:00:00Z')], favGone: { 'verse:b': Date.parse('2026-12-01T12:00:00Z') },
    activity: [{ kind: 'prayer', ref: 'x', label: 'X', day: '2026-12-01' }, { kind: 'reading', ref: 'Jn 1', label: 'Juan 1', day: '2025-05-01' }],
    journal: { '2026-12-01': { text: 'ordenador', updated: '2026-12-01T21:00:00Z' }, '2026-11-30': { text: '', updated: '2026-12-01T09:00:00Z' } }, verses: [{ day: '2026-12-02', id: 'v9' }] };
  const m = mergeDocs(móvil, nube);
  assert.equal(m.name, 'Santiago'); assert.equal(m.settings.theme, 'dark');
  assert.deepEqual(m.favorites.map((f) => f.id), ['a', 'c']);
  assert.equal(m.activity.length, 2); assert.equal(m.journal['2026-12-01'].text, 'ordenador'); assert.equal(m.journal['2026-11-30'].text, '');
  assert.equal(m.verses[0].id, 'v9');
  assert.deepEqual(Object.keys(activityByYear(m.activity)).sort(), ['2025', '2026']);
  const vuelto = mergeDocs(doc({ favorites: [fav('b', '2026-12-02T08:00:00Z')] }), { favGone: { 'verse:b': Date.parse('2026-12-01T12:00:00Z') } });
  assert.deepEqual(vuelto.favorites.map((f) => f.id), ['b']);
  assert.deepEqual(mergeDocs(m, m), m);
  const ex = (u: string, extra = {}) => ({ day: '2026-12-02', items: ['x'], note: '', confessed: false, updated: u, ...extra });
  const e = mergeDocs(doc({ examenes: { a: ex('2026-12-02T10:00:00Z'), b: ex('2026-12-02T10:00:00Z') } }), { examenes: { a: ex('2026-12-02T11:00:00Z', { confessed: true }), b: ex('2026-12-02T09:00:00Z', { deleted: true }), c: ex('2026-12-01T09:00:00Z') } });
  assert.equal(e.examenes.a.confessed, true); assert.equal(e.examenes.b.deleted, undefined); assert.ok(e.examenes.c);
});

test('recordatorios en el calendario (.ics)', async () => {
  const { remindersIcs } = await import('../src/lib/reminders.ts');
  const ics = remindersIcs([{ id: 'morning', time: '08:00', enabled: true }, { id: 'gospel', time: '08:30', enabled: true }, { id: 'evening', time: '22:00', enabled: false }], 'Santi', 'https://zarzu.test');
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 2);
  assert.match(ics, /SUMMARY:Buenos días Santi: tu oración de la mañana/); assert.match(ics, /DTSTART:\d{8}T083000\r\n/); assert.match(ics, /RRULE:FREQ=DAILY/);
  assert.match(ics, /TRIGGER:PT0M/); assert.match(ics, /URL:https:\/\/zarzu.test\/liturgia/); assert.ok(!ics.includes('noche'));
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
});

test('narrador: lee por frases, sin cortar en las comas, con respiro en los puntos', async () => {
  const { clauses } = await import('../src/lib/narrator.ts');
  const c = clauses('Evangelio.\nHabía un hombre, llamado Nicodemo. ¿Quién eres?\nPalabra del Señor');
  assert.deepEqual(c.map((x) => x.text), ['Evangelio.', 'Había un hombre, llamado Nicodemo.', '¿Quién eres?', 'Palabra del Señor.']);
  assert.deepEqual(c.map((x) => x.pause), [380, 200, 380, 200]);
});

test('narrador: prepara el texto para pronunciarlo bien', async () => {
  const { forSpeech } = await import('../src/lib/narrator.ts');
  assert.equal(forSpeech('no haberlo guarda-do, el maes-tro'), 'no haberlo guardado, el maestro');
  assert.equal(forSpeech('ELOI, ELOI, LAMMA SABACTANI. Este es JESUS, el REY de los JUDIOS.'), 'Eloí, Eloí, lamá sabactaní. Este es Jesús, el Rey de los judíos.');
  assert.equal(forSpeech('Y fué á Jerusalén, y dió gracias ó cantó.'), 'Y fue a Jerusalén, y dio gracias o cantó.');
  assert.equal(forSpeech('Hebrón (ciudad de refugio) y Lobna.'), 'Hebrón, ciudad de refugio, y Lobna.');
  assert.equal(forSpeech('R/. El Señor es mi pastor.'), 'El Señor es mi pastor.');
  assert.equal(forSpeech('Domingo II de Adviento, semana XXXI'), 'Domingo segundo de Adviento, semana 31');
  assert.equal(forSpeech('Bet-Horón'), 'Bet-Horón');
});

test('narrador: los corchetes y paréntesis no dejan comas sueltas ni quitan la pausa de párrafo', async () => {
  const { clauses } = await import('../src/lib/narrator.ts');
  const c = clauses('Evangelio.\n[Texto entre corchetes, de prueba.]\nPalabra del Señor.');
  assert.deepEqual(c.map((x) => x.text), ['Evangelio.', 'Texto entre corchetes, de prueba.', 'Palabra del Señor.']);
  assert.deepEqual(c.map((x) => x.pause), [380, 380, 200]);
});

import { adventSeason, novenaDay } from '../src/lib/advent.ts';
import { novenaIcs } from '../src/lib/reminders.ts';
import { CANDLES, CARD_VERSES, CHRISTMAS_CANDLE, NOVENA } from '../src/data/navidad.ts';
test('Adviento: semana de la corona, Navidad y novena', () => {
  // 2026: primer domingo de Adviento el 29 de noviembre
  assert.equal(adventSeason('2026-11-28'), null);
  assert.deepEqual(adventSeason('2026-11-29'), { mode: 'adviento', week: 1, year: 2026 });
  assert.deepEqual(adventSeason('2026-12-10'), { mode: 'adviento', week: 2, year: 2026 });
  assert.deepEqual(adventSeason('2026-12-13'), { mode: 'adviento', week: 3, year: 2026 });
  assert.deepEqual(adventSeason('2026-12-24'), { mode: 'adviento', week: 4, year: 2026 });
  assert.deepEqual(adventSeason('2026-12-25'), { mode: 'navidad', year: 2026 });
  assert.deepEqual(adventSeason('2027-01-06'), { mode: 'navidad', year: 2026 });
  assert.equal(adventSeason('2027-01-07'), null);
  assert.equal(novenaDay('2026-12-15'), null);
  assert.equal(novenaDay('2026-12-16'), 1);
  assert.equal(novenaDay('2026-12-24'), 9);
  assert.equal(novenaDay('2026-12-25'), null);
  assert.equal(CANDLES[2].color, 'rosa');
  assert.equal(NOVENA.length, 9);
  const ics = novenaIcs(2026, '20:30', 'https://zarzu.app');
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 9);
  assert.ok(ics.includes('DTSTART:20261216T203000') && ics.includes('DTSTART:20261224T203000'));
  assert.ok(ics.includes('https://zarzu.app/adviento/novena/9'));
});

import { christmasThemeOn, magiProgress, daysToEpiphany, babyInManger } from '../src/lib/advent.ts';
test('tema navideño: del 8 de diciembre al 6 de enero, y se quita el 7 a las 00:00', () => {
  assert.equal(christmasThemeOn(new Date(2026, 11, 7, 23, 59)), false);
  assert.equal(christmasThemeOn(new Date(2026, 11, 8, 0, 0)), true);
  assert.equal(christmasThemeOn(new Date(2027, 0, 6, 23, 59, 59)), true);
  assert.equal(christmasThemeOn(new Date(2027, 0, 7, 0, 0, 0)), false);
  assert.equal(magiProgress(new Date(2026, 11, 8)), 0);
  assert.equal(magiProgress(new Date(2027, 0, 6)), 1);
  assert.equal(daysToEpiphany(new Date(2026, 11, 10, 9)), 27);
  assert.equal(daysToEpiphany(new Date(2027, 0, 6, 20)), 0);
  assert.equal(babyInManger(new Date(2026, 11, 24, 23)), false);
  assert.equal(babyInManger(new Date(2026, 11, 25, 0, 1)), true);
});

test('corona de Adviento: las velas encendidas se sincronizan (gana la más reciente)', () => {
  const a = doc({ corona: { '2026': [1, 2] }, rev: { corona: 200 } }), b = doc({ corona: { '2026': [1] }, rev: { corona: 100 } });
  assert.deepEqual(mergeDocs(a, b).corona, { '2026': [1, 2] });
  assert.deepEqual(mergeDocs(b, a).corona, { '2026': [1, 2] });
});

import { BEGINNER, chapters as planChapters, endFor, readingFor, progress as planProgress, ranges } from '../src/lib/readingPlan.ts';
import { readFileSync } from 'node:fs';
import { addDays as plusDays } from '../src/lib/dates.ts';
import { shortName } from '../src/lib/pasaporte.ts';
test('plan de lectura: leyendo lo de cada día se termina la Biblia justo a tiempo', () => {
  const books = JSON.parse(readFileSync('public/data/books.json', 'utf8')).books, all = planChapters(books);
  for (const order of ['empezar', 'biblia', 'mixto'] as const) for (const months of [6, 12, 36]) {
    const start = '2027-01-01', plan = { start, end: endFor(start, months), order, mode: 'papel' as const, read: {} as Record<string, string> };
    let day = start, guard = 0;
    while (day <= plan.end && guard++ < 2000) { const list = readingFor(plan, all, day); assert.ok(list.length > 0 || planProgress(plan, all, day).finished, `día ${day} vacío`); for (const c of list) plan.read[c.key] = day; day = plusDays(day, 1); }
    assert.equal(Object.keys(plan.read).length, all.length, `${order} ${months}: todos los capítulos`);
  }
  assert.equal(endFor('2027-01-01', 12), '2027-12-31');
  assert.equal(BEGINNER.length, 73); assert.equal(new Set(BEGINNER).size, 73);
  assert.equal(readingFor({ start: '2027-01-01', end: '2027-12-31', order: 'empezar', mode: 'app', read: {} }, all, '2027-01-01')[0].key, 'MRK.1');
  assert.deepEqual(ranges(all.slice(0, 3)), ['Génesis 1–3']);
});
test('plan de lectura: si te retrasas, lo que falta se reparte y sigue acabando a tiempo', () => {
  const books = JSON.parse(readFileSync('public/data/books.json', 'utf8')).books, all = planChapters(books);
  const plan = { start: '2027-01-01', end: endFor('2027-01-01', 12), order: 'biblia' as const, mode: 'app' as const, read: {} as Record<string, string> };
  const first = readingFor(plan, all, '2027-01-01').length, later = readingFor(plan, all, '2027-07-01').length;
  assert.ok(later > first, 'a mitad de año sin leer nada, toca más cada día');
  assert.ok(planProgress(plan, all, '2027-07-01').ahead < -150);
});
test('pasaporte: nombres cortos y sincronización de sellos', () => {
  assert.equal(shortName('Parroquia de San Agustín'), 'San Agustín');
  assert.equal(shortName('Iglesia de Nuestra Señora de las Angustias'), 'N.ª S.ª de las Angustias');
  assert.equal(shortName('Iglesia Mayor de la Encarnación'), 'Iglesia Mayor de la Encarnación');
  const ch = { id: 'm1', name: 'X', town: 'Motril', lat: 0, lon: 0 };
  const a = doc({ pasaporte: { v1: { id: 'v1', date: '2026-12-01', updated: '2026-12-01T10:00:00Z', church: ch } } });
  const b = doc({ pasaporte: { v1: { id: 'v1', date: '2026-12-01', updated: '2026-12-02T10:00:00Z', church: ch, removed: true }, v2: { id: 'v2', date: '2026-12-02', updated: '2026-12-02T10:00:00Z', church: ch } } });
  const m = mergeDocs(a, b).pasaporte;
  assert.equal(m.v1.removed, true); assert.ok(m.v2);
});

import { REZO_VERSES } from '../src/data/rezo.ts';
test('«Rezo por ti»: los versículos son literales de la Biblia de la app', () => {
  for (const v of REZO_VERSES) {
    const ch = JSON.parse(readFileSync(`public/bible/${v.book}.json`, 'utf8')).chapters, c = Array.isArray(ch) ? ch[v.chapter - 1] : ch[String(v.chapter)];
    const full = Array.from({ length: v.to - v.from + 1 }, (_, i) => (Array.isArray(c) ? c[v.from + i - 1] : c[String(v.from + i)])).join(' ');
    assert.ok(full.includes(v.text.replace(/^…|…$/g, '')), `${v.reference}`);
  }
});

import { AVATARS, avatarSrc } from '../src/data/avatares.ts';
import { massAt, massOver } from '../src/lib/misa.ts';
import { googleCalendar, misaIcs } from '../src/lib/reminders.ts';
import { groupsRoute, panesFor, resetGroupsForTests, setPushForTests, useRealStoreForTests } from '../server/groups.ts';
import { quotable } from '../src/lib/bible.ts';
import { pruneCaches, store } from '../src/lib/local.ts';
test('grupos de oración: se juntan entre dispositivos con Puter', () => {
  const g = (code: string, member: string, at: number) => ({ code, name: code, member, secret: 's' + member, at });
  // Cada dispositivo entró en un grupo distinto antes de sincronizar: se quedan los dos, en los dos.
  const a = doc({ grupos: [g('AAAAAA', 'm1', 10)] }), b = doc({ grupos: [g('BBBBBB', 'm2', 20)] });
  assert.deepEqual(mergeDocs(a, b).grupos.map((x) => x.code), ['AAAAAA', 'BBBBBB']);
  assert.deepEqual(mergeDocs(b, a).grupos.map((x) => x.code), ['AAAAAA', 'BBBBBB']);
  // Saliste de uno en el iPad: no vuelve desde el iPhone.
  const left = doc({ grupos: [g('BBBBBB', 'm2', 20)], gruposGone: { AAAAAA: 30 } });
  assert.deepEqual(mergeDocs(a, left).grupos.map((x) => x.code), ['BBBBBB']);
  assert.deepEqual(mergeDocs(left, a).grupos.map((x) => x.code), ['BBBBBB']);
  // …salvo que vuelvas a entrar después.
  assert.deepEqual(mergeDocs(left, doc({ grupos: [g('AAAAAA', 'm9', 40)] })).grupos.map((x) => x.member), ['m2', 'm9']);
  // Mismo grupo desde los dos dispositivos: queda la primera entrada en los dos, para no salir repetido.
  const x = doc({ grupos: [g('CCCCCC', 'm5', 50)] }), y = doc({ grupos: [g('CCCCCC', 'm4', 60)] });
  assert.equal(mergeDocs(x, y).grupos[0].member, 'm5'); assert.equal(mergeDocs(y, x).grupos[0].member, 'm5');
});

test('grupos de oración: aviso al móvil cuando te animan', async () => {
  resetGroupsForTests();
  const call = async (body: object) => { try { const r = await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, d: await r.json() }; } catch (e) { return { status: (e as { status: number }).status, d: { error: (e as Error).message } }; } };
  const sent: { endpoint: string; data: { title: string; body: string; url: string } }[] = [];
  setPushForTests(async (s, data) => { sent.push({ endpoint: s.endpoint, data: data as never }); return s.endpoint.includes('gone') ? 410 : 201; });
  const a = (await call({ action: 'create', name: 'Familia', memberName: 'Santi' })).d, c = a.group.code;
  const b = (await call({ action: 'join', code: c, memberName: 'Lucía' })).d;
  assert.match((await call({ action: 'vapid' })).d.publicKey, /^[\w-]{80,}$/);
  const keys = { p256dh: 'B' + 'x'.repeat(86), auth: 'a'.repeat(22) };
  // Solo se aceptan los servicios de avisos de los navegadores.
  assert.equal((await call({ action: 'push', code: c, member: b.me, secret: b.secret, sub: { endpoint: 'https://evil.example.com/x', keys } })).status, 400);
  assert.equal((await call({ action: 'push', code: c, member: b.me, secret: 'mala', sub: { endpoint: 'https://web.push.apple.com/x', keys } })).status, 403);
  // Lucía tiene avisos en el iPhone y en el iPad (uno ya caducado).
  for (const e of ['https://web.push.apple.com/iphone', 'https://fcm.googleapis.com/fcm/send/gone']) assert.equal((await call({ action: 'push', code: c, member: b.me, secret: b.secret, sub: { endpoint: e, keys } })).status, 200);
  const r = (await call({ action: 'cheer', code: c, member: a.me, secret: a.secret, to: b.me })).d;
  assert.equal(r.notified, true); assert.equal(sent.length, 2);
  assert.equal(sent[0].data.title, 'Santi te anima a rezar'); assert.match(sent[0].data.body, /«Familia»/); assert.equal(sent[0].data.url, `/grupos/${c}`);
  // Al animar a Santi (sin avisos) no se manda nada; el caducado se ha olvidado.
  sent.length = 0;
  assert.equal((await call({ action: 'cheer', code: c, member: b.me, secret: b.secret, to: a.me })).d.notified, false); assert.equal(sent.length, 0);
  // Quitar los avisos de un dispositivo, y salir del grupo los borra todos.
  await call({ action: 'unpush', code: c, member: b.me, secret: b.secret, endpoint: 'https://web.push.apple.com/iphone' });
  const z = (await call({ action: 'join', code: c, memberName: 'Ana' })).d;
  assert.equal((await call({ action: 'cheer', code: c, member: z.me, secret: z.secret, to: b.me })).d.notified, false);
  setPushForTests(null);
});

test('grupos de oración: crear, unirse, rezar, animar y ver lo último leído', async () => {
  resetGroupsForTests();
  const call = async (body: object) => { try { const r = await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, d: await r.json() }; } catch (e) { return { status: (e as { status: number }).status, d: { error: (e as Error).message } }; } };
  const a = (await call({ action: 'create', name: 'Grupo joven', memberName: 'Santi' })).d;
  assert.match(a.group.code, /^[A-Z2-9]{6}$/); assert.equal(a.members.length, 1); assert.ok(a.secret);
  const b = (await call({ action: 'join', code: a.group.code.toLowerCase(), memberName: 'Lucía' })).d;
  assert.equal(b.members.length, 2);
  assert.equal((await call({ action: 'log', code: a.group.code, member: b.me, secret: b.secret, kind: 'rosary', label: 'El rosario', ref: 'rosario' })).status, 200);
  assert.equal((await call({ action: 'log', code: a.group.code, member: b.me, secret: b.secret, kind: 'reading', label: 'Juan 3', ref: 'JHN.3' })).status, 200);
  assert.equal((await call({ action: 'cheer', code: a.group.code, member: a.me, secret: a.secret, to: b.me })).status, 200);
  assert.equal((await call({ action: 'cheer', code: a.group.code, member: a.me, secret: a.secret, to: b.me })).status, 429, 'un ánimo al día');
  const st = (await call({ action: 'state', code: a.group.code, member: a.me, secret: a.secret })).d;
  const lucia = st.members.find((m: { id: string }) => m.id === b.me);
  assert.equal(st.week.count, 2); assert.equal(st.total, 2); assert.equal(lucia.week, 2); assert.equal(lucia.reading.label, 'Juan 3'); assert.equal(lucia.streak, 1);
  assert.equal(st.feed[0].type, 'cheer'); assert.equal(st.feed[1].label, 'Juan 3');
  // Sin la clave correcta no se puede ver ni escribir nada
  assert.equal((await call({ action: 'state', code: a.group.code, member: a.me, secret: 'mala' })).status, 403);
  assert.equal((await call({ action: 'log', code: a.group.code, member: b.me, secret: a.secret, kind: 'prayer', label: 'x' })).status, 403);
  // Quien no comparte su lectura de la Biblia no la enseña
  await call({ action: 'settings', code: a.group.code, member: b.me, secret: b.secret, shareReading: false });
  const st2 = (await call({ action: 'state', code: a.group.code, member: a.me, secret: a.secret })).d;
  assert.equal(st2.members.find((m: { id: string }) => m.id === b.me).reading, null);
  assert.equal((await call({ action: 'join', code: 'ZZZZZZ', memberName: 'X' })).status, 404);
});

test('tema navideño: rótulo del día y se quita solo el 7 de enero a las 00:00', async () => {
  const { christmasKicker, christmasThemeOn } = await import('../src/lib/advent.ts');
  assert.equal(christmasThemeOn(new Date(2026, 11, 7, 23, 59)), false);
  assert.equal(christmasThemeOn(new Date(2026, 11, 8, 0, 0)), true);
  assert.equal(christmasThemeOn(new Date(2027, 0, 6, 23, 59, 59)), true);
  assert.equal(christmasThemeOn(new Date(2027, 0, 7, 0, 0)), false);
  assert.equal(christmasKicker(new Date(2026, 11, 19)), 'Adviento · faltan 6 días para Navidad');
  assert.equal(christmasKicker(new Date(2026, 11, 23)), 'Adviento · faltan 2 días para Navidad');
  assert.equal(christmasKicker(new Date(2026, 11, 24)), 'Nochebuena');
  assert.equal(christmasKicker(new Date(2026, 11, 25)), 'Feliz Navidad');
  assert.equal(christmasKicker(new Date(2026, 11, 28)), 'Tiempo de Navidad');
  assert.equal(christmasKicker(new Date(2027, 0, 1)), 'Santa María, Madre de Dios');
  assert.equal(christmasKicker(new Date(2027, 0, 6)), 'Epifanía del Señor');
});

test('grupos de oración: quien oculta su lectura la oculta en todas partes', async () => {
  resetGroupsForTests();
  const call = async (body: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) }))).json();
  const a = await call({ action: 'create', name: 'Familia', memberName: 'Santi' }), code = a.group.code, A = { code, member: a.me, secret: a.secret };
  const b = await call({ action: 'join', code, memberName: 'Lucía' }), B = { code, member: b.me, secret: b.secret };
  await call({ action: 'log', ...B, kind: 'reading', label: 'Job 3', ref: 'JOB.3' });
  assert.equal((await call({ action: 'state', ...A })).members.find((m: { id: string }) => m.id === b.me).lastLabel, 'Job 3');
  await call({ action: 'settings', ...B, shareReading: false });
  assert.doesNotMatch(JSON.stringify(await call({ action: 'state', ...A })), /Job 3|JOB\.3/);
  assert.match(JSON.stringify(await call({ action: 'state', ...B })), /Job 3/); // ella sí ve lo suyo
});

test('grupos de oración: lo rezado sin conexión cuenta en su día, y las horas falsas no', async () => {
  resetGroupsForTests();
  const call = async (body: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) }))).json();
  const a = await call({ action: 'create', name: 'Familia', memberName: 'Santi' }), A = { code: a.group.code, member: a.me, secret: a.secret };
  const log = (at?: string) => call({ action: 'log', ...A, kind: 'prayer', label: 'Ave María', ref: 'ave', at });
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  await log(); await log(yesterday);
  let st = await call({ action: 'state', ...A });
  assert.equal(st.members[0].streak, 2); assert.equal(st.total, 2); assert.notEqual(st.members[0].lastAt, yesterday);
  await log('2030-01-01T00:00:00Z'); await log('2001-01-01T00:00:00Z');
  st = await call({ action: 'state', ...A }); assert.equal(st.members[0].streak, 2);
  assert.ok(st.feed.every((f: { at: string }) => Math.abs(Date.now() - Date.parse(f.at)) < 2 * 86400000));
});

test('grupos de oración: tope de grupos nuevos por conexión', async () => {
  resetGroupsForTests();
  const make = (ip: string) => groupsRoute(new Request('http://x/api/groups', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify({ action: 'create', name: 'G', memberName: 'M' }) }));
  for (let i = 0; i < 10; i++) assert.equal((await make('1.1.1.1')).status, 200);
  await assert.rejects(make('1.1.1.1'), /Demasiados/); assert.equal((await make('2.2.2.2')).status, 200);
});

test('grupos de oración: con Redis de Upstash, todo en pocas peticiones', async () => {
  // Un Upstash de mentira que entiende las órdenes que usa Zarzu.
  const kv = new Map<string, string>(), h = new Map<string, Map<string, string>>(), l = new Map<string, string[]>(); let requests = 0, commands = 0;
  const H = (k: string) => h.get(k) ?? h.set(k, new Map()).get(k)!;
  const run = ([c, k, ...a]: string[]): unknown => { commands++; switch (c) {
    case 'GET': return kv.get(k) ?? null; case 'SET': if (a[1] === 'NX' && kv.has(k)) return null; kv.set(k, String(a[0])); return 'OK';
    case 'INCR': { const n = Number(kv.get(k) ?? 0) + 1; kv.set(k, String(n)); return n; } case 'EXPIRE': return 1; case 'DEL': return kv.delete(k) ? 1 : 0;
    case 'HGET': return H(k).get(a[0]) ?? null; case 'HSET': H(k).set(a[0], a[1]); return 1; case 'HDEL': return H(k).delete(a[0]) ? 1 : 0; case 'HSETNX': if (H(k).has(a[0])) return 0; H(k).set(a[0], a[1]); return 1; case 'HGETALL': return [...H(k)].flat();
    case 'HINCRBY': { const n = Number(H(k).get(a[0]) ?? 0) + Number(a[1]); H(k).set(a[0], String(n)); return n; }
    case 'LPUSH': l.set(k, [a[0], ...(l.get(k) ?? [])]); return 1; case 'LTRIM': l.set(k, (l.get(k) ?? []).slice(0, Number(a[1]) + 1)); return 'OK'; case 'LRANGE': return (l.get(k) ?? []).slice(0, Number(a[1]) + 1);
  } throw new Error(`orden ${c}`); };
  const real = globalThis.fetch; process.env.KV_REST_API_URL = 'https://redis.test'; process.env.KV_REST_API_TOKEN = 't';
  globalThis.fetch = (async (u: string, init: RequestInit) => { requests++; assert.equal(String(u), 'https://redis.test/pipeline'); return Response.json((JSON.parse(String(init.body)) as string[][]).map((c) => ({ result: run(c) }))); }) as typeof fetch;
  try {
    useRealStoreForTests();
    const call = async (body: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) }))).json();
    const a = await call({ action: 'create', name: 'Familia', memberName: 'Santi' }), A = { code: a.group.code, member: a.me, secret: a.secret };
    await call({ action: 'log', ...A, kind: 'rosary', label: 'Rosario', ref: 'r' });
    requests = commands = 0;
    const st = await call({ action: 'state', ...A });
    assert.equal(st.total, 1); assert.equal(st.week.count, 1); assert.equal(st.members[0].lastLabel, 'Rosario'); assert.equal(st.feed.length, 2);
    assert.equal(requests, 1); assert.equal(commands, 9);
    await assert.rejects(call({ action: 'state', ...A, secret: 'mala' }), /No perteneces/);
  } finally { globalThis.fetch = real; delete process.env.KV_REST_API_URL; delete process.env.KV_REST_API_TOKEN; resetGroupsForTests(); }
});

test('vidriera del grupo: lo de hoy enciende cristales con quien lo rezó', async () => {
  resetGroupsForTests();
  const call = async (body: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) }))).json();
  const a = await call({ action: 'create', name: 'Familia', memberName: 'Santi' }), code = a.group.code, A = { code, member: a.me, secret: a.secret };
  assert.deepEqual(a.today && [a.today.count, a.today.panes, a.today.lit.length], [0, 8, 0]); assert.deepEqual(a.intentions, []);
  const b = await call({ action: 'join', code, memberName: 'Lucía' }), B = { code, member: b.me, secret: b.secret };
  await call({ action: 'log', ...B, kind: 'reading', label: 'Job 3', ref: 'JOB.3' }); await call({ action: 'settings', ...B, shareReading: false });
  await call({ action: 'log', ...A, kind: 'rosary', label: 'Rosario', ref: 'r' }); await call({ action: 'cheer', ...A, to: b.me });
  await call({ action: 'log', ...A, kind: 'prayer', label: 'Ave María', ref: 'ave', at: new Date(Date.now() - 86400000).toISOString() }); // ayer: no enciende hoy
  const { today } = await call({ action: 'state', ...A });
  assert.equal(today.count, 2); assert.deepEqual(today.lit.map((p: { name: string; kind: string }) => [p.name, p.kind]), [['Lucía', 'reading'], ['Santi', 'rosary']]);
  assert.doesNotMatch(JSON.stringify(today), /Job|JOB/); // tampoco aquí se ve qué ha leído
  for (let i = 0; i < 12; i++) await call({ action: 'log', ...A, kind: 'prayer', label: 'P', ref: `p${i}` });
  const full = (await call({ action: 'state', ...A })).today; assert.equal(full.count, 14); assert.equal(full.lit.length, 8);
  assert.deepEqual([1, 8, 9, 13, 30].map(panesFor), [8, 8, 12, 16, 24]);
});

test('intenciones: se piden, los demás rezan y avisan una vez al día, y solo las quita quien las pidió', async () => {
  resetGroupsForTests(); const sent: { title: string; url: string }[] = [];
  setPushForTests(async (_s, d) => { sent.push(d as { title: string; url: string }); return 201; });
  const call = async (body: object) => { try { const r = await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, d: await r.json() }; } catch (e) { return { status: (e as { status: number }).status, d: { error: (e as Error).message } as never }; } };
  const a = (await call({ action: 'create', name: 'Familia', memberName: 'Santi' })).d, code = a.group.code, A = { code, member: a.me, secret: a.secret };
  const b = (await call({ action: 'join', code, memberName: 'Lucía' })).d, B = { code, member: b.me, secret: b.secret };
  await call({ action: 'push', ...A, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } } });
  assert.equal((await call({ action: 'ask', ...A, text: ' a ' })).status, 400); assert.equal((await call({ action: 'ask', ...A, secret: 'mala', text: 'Rezad por mi abuela' })).status, 403);
  const x = (await call({ action: 'ask', ...A, text: 'Rezad por mi abuela' })).d.intentions[0];
  assert.equal(x.text, 'Rezad por mi abuela'); assert.deepEqual(x.prays, []); assert.equal(x.mine, false);
  assert.equal((await call({ action: 'pray', ...A, id: x.id })).status, 400); // la propia no
  const p = (await call({ action: 'pray', ...B, id: x.id })).d; assert.equal(p.notified, true); assert.equal(p.intentions[0].mine, true); assert.deepEqual(p.intentions[0].prays, [b.me]);
  assert.equal(sent.length, 1); assert.match(sent[0].title, /Lucía reza por tu intención/); assert.doesNotMatch(JSON.stringify(sent), /abuela/); // el texto no sale en la pantalla bloqueada
  assert.equal((await call({ action: 'pray', ...B, id: x.id })).d.notified, false); assert.equal(sent.length, 1);
  assert.equal((await call({ action: 'unask', ...B, id: x.id })).status, 403); assert.equal((await call({ action: 'pray', ...B, id: 'nada' })).status, 404);
  await call({ action: 'ask', ...A, text: 'Dos' + 'x'.repeat(300) }); const three = await call({ action: 'ask', ...A, text: 'Tres' });
  assert.equal(three.d.intentions.length, 3); assert.ok(three.d.intentions.every((i: { text: string }) => i.text.length <= 160)); assert.equal((await call({ action: 'ask', ...A, text: 'Cuatro' })).status, 409);
  const left = (await call({ action: 'unask', ...A, id: x.id })).d.intentions; assert.equal(left.length, 2); assert.ok(left.every((i: { id: string }) => i.id !== x.id));
  await call({ action: 'pray', ...B, id: left[0].id }); await call({ action: 'leave', ...B });
  assert.deepEqual((await call({ action: 'state', ...A })).d.intentions.flatMap((i: { prays: string[] }) => i.prays), []);
  const c = (await call({ action: 'join', code, memberName: 'Ana' })).d; await call({ action: 'leave', ...A });
  assert.deepEqual((await call({ action: 'state', code, member: c.me, secret: c.secret })).d.intentions, []);
  setPushForTests(null);
});

test('avatares: se eligen, se quitan, y cada uno tiene su imagen', async () => {
  resetGroupsForTests();
  const call = async (body: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) }))).json();
  const a = await call({ action: 'create', name: 'Familia', memberName: 'Santi', avatar: 'paloma' }), A = { code: a.group.code, member: a.me, secret: a.secret };
  const b = await call({ action: 'join', code: a.group.code, memberName: 'Lucía' }), B = { code: a.group.code, member: b.me, secret: b.secret };
  const of = async (id: string) => (await call({ action: 'state', ...A })).members.find((m: { id: string }) => m.id === id).avatar;
  assert.equal(await of(a.me), 'paloma'); assert.equal(await of(b.me), undefined);
  await call({ action: 'settings', ...B, avatar: 'buen-pastor' }); await call({ action: 'log', ...B, kind: 'prayer', label: 'Ave María', ref: 'ave' }); assert.equal(await of(b.me), 'buen-pastor');
  await call({ action: 'settings', ...B, shareReading: false }); assert.equal(await of(b.me), 'buen-pastor'); // otro ajuste no lo toca
  await call({ action: 'settings', ...B, avatar: '../../x"><script>' }); assert.equal(await of(b.me), undefined);
  await call({ action: 'settings', ...A, avatar: '' }); assert.equal(await of(a.me), undefined);
  assert.equal(AVATARS.length, 20); for (const [id] of AVATARS) { assert.match(id, /^[a-z][a-z-]{1,23}$/); assert.ok(readFileSync(`public${avatarSrc(id)}`).length > 500, id); }
  assert.equal(avatarSrc('no-existe'), null); assert.equal(avatarSrc(''), null);
});

test('voy a esta misa: hasta cuándo se ve y el aviso del calendario', () => {
  const p = { church: { id: 7, name: 'San Juan; Ermita', town: 'Motril', address: 'Calle A, 1', lat: 36.74, lon: -3.51, url: 'https://misas.org/p/x' }, at: '2026-12-24T23:30' };
  assert.equal(massAt(p).getTime(), new Date(2026, 11, 24, 23, 30).getTime());
  assert.equal(massOver(p, new Date(2026, 11, 25, 1, 0)), false); assert.equal(massOver(p, new Date(2026, 11, 25, 1, 30)), true);
  assert.equal(massOver({ at: '2026-12-24T12:00' }, new Date(2026, 11, 24, 23, 59)), false); assert.equal(massOver({ at: '2026-12-24T12:00' }, new Date(2026, 11, 25, 0, 0)), true);
  const ics = misaIcs(p); assert.match(ics, /DTSTART:20261224T233000\r\n/); assert.match(ics, /TRIGGER:-PT45M/); assert.match(ics, /SUMMARY:Misa en San Juan\\; Ermita/); assert.match(ics, /destination=36\.74\\,-3\.51/);
  assert.match(googleCalendar(p), /dates=20261224T233000%2F20261225T001500/);
  const m = mergeDocs(doc({ misa: null, rev: { misa: 200 } }), { misa: p, rev: { misa: 100 } }); assert.equal(m.misa, null); // la quitaste aquí después
  assert.equal(mergeDocs(doc({ misa: p, rev: { misa: 100 } }), { rev: {} }).misa, p); // la nube de una versión anterior no la borra
});

const bookText = (code: string) => (JSON.parse(readFileSync(`public/bible/${code}.json`, 'utf8')) as { chapters: Record<string, Record<string, string>> }).chapters;
test('Biblia: 73 libros enteros, sin versículos vacíos ni restos de escaneo', () => {
  const { books, totalVerses } = JSON.parse(readFileSync('public/data/books.json', 'utf8')) as { books: BookMeta[]; totalVerses: number };
  assert.equal(books.length, 73); let n = 0;
  for (const b of books) {
    const ch = bookText(b.code); assert.equal(Object.keys(ch).length, b.chapters, b.name);
    for (const [c, vs] of Object.entries(ch)) {
      assert.equal(b.verses[c], Math.max(...Object.keys(vs).map(Number)), `${b.name} ${c}`);
      for (const [v, t] of Object.entries(vs)) { n++; assert.ok(/\p{L}/u.test(t) && !/[{}<>]|[a-záéíóú]I|\s{2}/.test(t), `${b.name} ${c},${v}: ${t}`); }
    }
  }
  assert.equal(n, totalVerses);
  assert.match(bookText('PSA')['22']['1'], /es mi pastor/); assert.match(bookText('JHN')['3']['16'], /así amó Dios al mundo/); assert.match(bookText('MAL')['4']['2'], /Sol de justicia/);
});

test('Biblia: el versículo del día sale de ella, y ninguno del historial de la gente se pierde', () => {
  const list = JSON.parse(readFileSync('public/data/verses.json', 'utf8')) as Verse[], letters = (x: string) => x.replace(/[^\p{L} ]/gu, '').replace(/\s+/g, ' ').trim();
  assert.equal(new Set(list.map((v) => v.id)).size, list.length);
  for (const v of list) { const ch = bookText(v.book)[String(v.c)], to = +(v.ref.match(/-(\d+)$/)?.[1] ?? v.v); let full = ''; for (let i = v.v; i <= to; i++) full += ` ${ch[i] ?? ''}`; assert.ok(letters(full).includes(letters(v.text)), v.ref); }
  const before = readFileSync('tests/versiculos-antes.txt', 'utf8').trim().split('\n'), now = new Set(list.map((v) => v.id));
  assert.equal(before.length, 1264); assert.deepEqual(before.filter((id) => !now.has(id)), []);
});

test('Biblia: Adviento, novena y felicitaciones copian el texto palabra por palabra', () => {
  const CODE: Record<string, string> = { Isaías: 'ISA', Lucas: 'LUK', Juan: 'JHN', Miqueas: 'MIC', Mateo: 'MAT' }, norm = (x: string) => x.replace(/[“”]/g, '').replace(/\s+/g, ' ').toLowerCase();
  for (const x of [...CANDLES, CHRISTMAS_CANDLE, ...NOVENA, ...CARD_VERSES]) {
    const [, book, c, rest] = x.reference.match(/^(\S+) (\d+),(.+)$/)!, ch = bookText(CODE[book])[c];
    const full = norm(rest.split('.').map((r) => { const [a, z = a] = r.split('-').map(Number); let t = ''; for (let i = a; i <= z; i++) t += ` ${ch[i]}`; return t; }).join(' '));
    // Se comprueba frase a frase: se puede omitir algo, pero nunca cambiar una palabra.
    for (const f of norm(x.text).split(/[….:!]\s*/).filter((f) => f.length > 3)) assert.ok(full.includes(f), `${x.reference}: ${f}`);
  }
});

test('Biblia: «el Señor» en lugar de «Yahvé», con su artículo y sin él al hablarle', () => {
  const v = (b: string, c: number, n: number): string => JSON.parse(fs.readFileSync(`public/bible/${b}.json`, 'utf8')).chapters[c][n];
  for (const f of fs.readdirSync('public/bible')) {
    const t = fs.readFileSync(`public/bible/${f}`, 'utf8');
    assert.doesNotMatch(t, /Yahv|(?<!\p{L})Yah(?!\p{L})|(?<!\p{L})(?:de|a) el Señor|(?<!\p{L})oh,? el Señor|Señor,? Señor (?!Dios)/u, f);
  }
  assert.match(v('PSA', 22, 1), /El Señor es mi pastor/);
  assert.match(v('PSA', 102, 1), /Bendice al Señor, alma mía/);
  assert.match(v('PSA', 129, 1), /clamo a Ti, Señor,/);
  assert.match(v('PSA', 138, 1), /Señor, Tú me penetras y me conoces/);
  assert.match(v('DEU', 6, 4), /el Señor, nuestro Dios, el Señor es uno solo/);
  assert.match(v('GEN', 2, 4), /el Señor Dios creó/);
  assert.match(v('PSA', 150, 6), /alabe al Señor! ¡Aleluya!/);
});

test('Biblia: versículo suelto sin comillas ni corchetes a medias', () => {
  assert.equal(quotable('“Bienaventurados los pobres.'), 'Bienaventurados los pobres.'); assert.equal(quotable('Le dijo: “No llores”.'), 'Le dijo: “No llores”.');
  assert.equal(quotable('“No temáis”.'), 'No temáis.'); assert.equal(quotable('un corazón contrito [y humillado].'), 'un corazón contrito y humillado.');
});

test('almacenamiento: si se llena, se borran las copias y se guarda lo del usuario', () => {
  const m = new Map<string, string>(); let cap = 60;
  const ls = new Proxy({ getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => { m.delete(k); }, setItem: (k: string, v: string) => { const size = [...m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0) + v.length; if (size > cap) throw new Error('QuotaExceededError'); m.set(k, v); } }, { ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'); Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
  try {
    m.set('zarzu.c.news', 'x'.repeat(50)); assert.equal(store('zarzu.v2', 'y'.repeat(40)), true); assert.equal(m.has('zarzu.c.news'), false); assert.equal(m.get('zarzu.v2')!.length, 40);
    cap = 1000; const now = Date.now(); m.set('zarzu.c.lit.a', JSON.stringify({ at: now - 20 * 86400000 })); m.set('zarzu.c.lit.b', JSON.stringify({ at: now })); m.set('zarzu.c.roto', '{');
    pruneCaches(now); assert.deepEqual([...m.keys()].sort(), ['zarzu.c.lit.b', 'zarzu.v2']);
  } finally { if (old) Object.defineProperty(globalThis, 'localStorage', old); else delete (globalThis as Record<string, unknown>).localStorage; }
});

// ---------- La Hora Zarzu ----------
import { attend, aviso, due, fielOf, golden, madridMs, mergeRacha, pick, readRacha, stale, view } from '../server/hora.ts';
import { horaTick } from '../server/groups.ts';
import { draw, tengo } from '../src/lib/album.ts';
import { TOTAL, enPeligro, faseDe, haloOf, parts, pendientes, seguidas } from '../src/lib/hora.ts';
import { COLECCIONES, CROMOS } from '../src/data/cromos.ts';

test('hora zarzu: siempre cabe entera entre las 11:00 y las 20:00, también en los cambios de hora', () => {
  assert.equal(new Date(madridMs('2027-01-14', 11)).toISOString(), '2027-01-14T10:00:00.000Z');
  assert.equal(new Date(madridMs('2027-07-14', 20)).toISOString(), '2027-07-14T18:00:00.000Z');
  assert.equal(new Date(madridMs('2027-03-28', 11)).toISOString(), '2027-03-28T09:00:00.000Z');
  const seen = new Set<number>();
  for (let i = 0; i < 400; i++) { const at = pick('2027-01-14', Date.parse('2027-01-14T03:00:00Z')); assert.ok(at >= madridMs('2027-01-14', 11) && at <= madridMs('2027-01-14', 19), String(at)); seen.add(new Date(at).getUTCHours()); }
  assert.equal(seen.size >= 8, true, 'sale a cualquier hora');
  assert.ok(pick('2027-01-14', madridMs('2027-01-14', 15)) >= madridMs('2027-01-14', 15)); assert.equal(pick('2027-01-14', madridMs('2027-01-14', 19)), 0);
  const d = '2027-01-14', at = madridMs(d, 15), mas = { [`at:${d}`]: String(at) };
  assert.equal(due(mas, d, at - 1), 0); assert.equal(due(mas, d, at + 5000), at + 5000); assert.equal(due(mas, d, madridMs(d, 19) + 9e5), madridMs(d, 19)); assert.equal(due(mas, d, madridMs(d, 20)), 0); assert.equal(due({ ...mas, [`go:${d}`]: '{}' }, d, at + 1), 0);
});
test('hora zarzu: un día con hora pedida no espera a la sorpresa', () => {
  const d = '2026-12-28', t = Date.parse('2026-12-28T11:35:00Z'), mas = { [`at:${d}`]: String(madridMs(d, 18)) };
  assert.equal(due(mas, d, t - 1), 0); assert.equal(due(mas, d, t + 9000), t + 9000); assert.equal(due({ ...mas, [`go:${d}`]: '{}' }, d, t + 9000), 0, 'si ya ha sido, no se repite'); assert.equal(due({ 'at:2026-12-29': String(madridMs('2026-12-29', 18)) }, '2026-12-29', Date.parse('2026-12-29T11:31:00Z')), 0, 'mañana, sorpresa otra vez');
});
test('hora zarzu: racha de asistencias, fases de la aureola y aviso para cada uno', () => {
  // Horas Zarzu los días 9, 10, 11, 14, 15, 16, 17 y 18 (el 12 y el 13 no hubo)
  const mas: Record<string, string> = {}; for (const d of ['09', '10', '11', '14', '15', '16', '17', '18']) mas[`go:2027-01-${d}`] = '{}';
  const llega = (d: string) => { mas[`a:2027-01-${d}:x`] = 't'; const f = attend(fielOf(mas, 'x'), `2027-01-${d}`, mas); mas['st:x'] = JSON.stringify(f); return fielOf(mas, 'x')!; };
  let s = llega('10'); assert.deepEqual([s.s, s.n], [1, 1]); s = llega('11'); s = llega('11'); assert.deepEqual([s.s, s.n], [2, 2]);
  s = llega('14'); assert.equal(s.s, 3, 'los días sin Hora Zarzu no la rompen');
  s = llega('09'); assert.deepEqual([s.s, s.n, s.l], [4, 4, '2027-01-14'], 'rezado sin conexión y enviado después');
  s = llega('16'); assert.deepEqual([s.s, s.n], [5, 5], 'faltar a una no la rompe'); s = llega('15'); assert.deepEqual([s.s, s.n], [6, 6], 'y si luego llega lo del día que faltaba, suma');
  mas['go:2027-01-19'] = '{}'; s = llega('19'); assert.deepEqual([s.s, s.n, s.b], [1, 7, 6], 'faltar a dos seguidas, sí');
  assert.deepEqual([0, 1, 2, 3, 6, 7, 29, 30, 99].map(faseDe), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
  const st = (s: number) => ({ l: 'a', f: 'a', s, n: s, b: s });
  assert.match(aviso('Coro', null, 0, '18:42').body, /Basta un avemaría.*18:42/); assert.match(aviso('Coro', st(6), 0, '18:42').body, /le salen rayos/); assert.match(aviso('Coro', st(2), 0, '18:42').body, /destellos/);
  assert.match(aviso('Coro', st(4), 0, '18:42').body, /Llevas 4 seguidas/); assert.match(aviso('Coro', st(4), 2, '18:42').body, /volver a encender/); assert.match(aviso('Coro', st(6), 1, '18:42').body, /A la última no llegaste.*se apaga.*18:42/); assert.equal(aviso('Coro', st(1), 0, '18:42').title, '🕯️ ¡Hora Zarzu en Coro!');
  assert.deepEqual(parts(42 * 60000 + 17000), ['00', '42', '17']); assert.deepEqual(parts(3600000), ['01', '00', '00']); assert.deepEqual(parts(-5), ['00', '00', '00']);
});
test('hora zarzu: la aureola aguanta una falta, avisa y se apaga a la segunda', () => {
  const H = 3600000, ini = (d: string) => madridMs(d, 15), hora = (mas: Record<string, string>, d: string, e: string[] = []) => { mas[`go:${d}`] = JSON.stringify({ s: ini(d), p: null, e }); };
  const ve = (mas: Record<string, string>, d: string, h: number) => { const now = madridMs(d, h) + 60000, v = view(mas, 'x', d, now, ['x']); return { hora: { ...v, skew: now - Date.now() } } as never; }, es = (st: never) => [haloOf(st, 'x'), enPeligro(st, 'x'), seguidas(st, 'x')];
  const mas: Record<string, string> = { 'st:x': JSON.stringify({ l: '2027-01-14', f: '2027-01-12', s: 3, n: 3, b: 3 }), 'a:2027-01-14:x': new Date(ini('2027-01-14') + H / 2).toISOString() }; hora(mas, '2027-01-14');
  assert.deepEqual(es(ve(mas, '2027-01-14', 17)), [2, false, 3]); assert.deepEqual(es(ve(mas, '2027-01-15', 9)), [2, false, 3]);
  hora(mas, '2027-01-15'); assert.deepEqual(es(ve(mas, '2027-01-15', 15)), [2, false, 3], 'mientras dura aún no ha faltado'); assert.deepEqual(es(ve(mas, '2027-01-15', 17)), [2, true, 3], 'una falta: la conserva, con aviso'); assert.deepEqual(es(ve(mas, '2027-01-16', 9)), [2, true, 3]);
  hora(mas, '2027-01-16'); assert.deepEqual(es(ve(mas, '2027-01-16', 15)), [2, true, 3], 'última oportunidad'); assert.deepEqual(es(ve(mas, '2027-01-16', 17)), [0, false, 0], 'dos faltas seguidas: apagada');
  assert.equal(haloOf({ hora: { last: null, st: {} } } as never, 'x'), 0); assert.equal(haloOf(ve(mas, '2027-01-16', 17), 'otra'), 0);
  // Copia guardada por la versión anterior, sin `m`
  const old = { hora: { last: { day: 'b', start: 0, end: 1, here: {}, expected: [], gold: false }, prev: { day: 'a', start: 0, end: 1, here: { x: 't' }, expected: [], gold: false }, st: { x: { last: 'a', s: 3, n: 3, b: 3 } } } } as never; assert.deepEqual(es(old), [2, true, 3]);
});
test('hora zarzu: quien la perdió con la regla de antes la recupera', () => {
  const go = (...d: string[]) => Object.fromEntries(d.map((x) => [`go:2026-12-${x}`, JSON.stringify({ s: madridMs(`2026-12-${x}`, 15), p: null, e: [] })])), a = (...d: string[]) => Object.fromEntries(d.map((x) => [`a:2026-12-${x}:x`, 't'])), st = (l: string, f: string, s: number, n: number) => ({ 'st:x': JSON.stringify({ l: `2026-12-${l}`, f: `2026-12-${f}`, s, n, b: s }) });
  const now = madridMs('2026-12-30', 21), es = (mas: Record<string, string>) => { const v = { hora: { ...view(mas, 'x', '2026-12-30', now, ['x']), skew: now - Date.now() } } as never; return [haloOf(v, 'x'), enPeligro(v, 'x'), seguidas(v, 'x')]; }, H = go('28', '29', '30');
  assert.deepEqual(es({ ...H, ...a('28', '29'), ...st('29', '28', 2, 2) }), [1, true, 2], 'ha faltado hoy: la conserva');
  assert.deepEqual(es({ ...H, ...a('28'), ...st('28', '28', 1, 1) }), [1, true, 1], 'faltó ayer, cuando falló la alarma, y hoy: también');
  assert.deepEqual(es({ ...H, ...a('28', '30'), ...st('30', '30', 1, 2) }), [1, false, 2], 'faltó ayer y ha vuelto hoy: recupera la racha');
  assert.deepEqual(es({ ...H, ...a('28', '29', '30'), ...st('30', '28', 3, 3) }), [2, false, 3]); assert.deepEqual(es(H), [0, false, 0]);
  const sig: Record<string, string> = { ...H, ...go('31'), ...a('28', '30', '31'), ...st('30', '30', 1, 2) }; assert.deepEqual(attend(fielOf(sig, 'x'), '2026-12-31', sig), { l: '2026-12-31', f: '2026-12-28', s: 3, n: 3, b: 3 }, 'y ya queda guardada');
});
test('hora zarzu: de principio a fin en el servidor', async (t) => {
  resetGroupsForTests(); t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-14T07:00:00Z') });
  const sent: { to: string; title: string; body: string; url: string }[] = []; setPushForTests(async (s, d) => { sent.push({ to: s.endpoint.split('/').pop()!, ...(d as { title: string; body: string; url: string }) }); return 201; });
  const call = async (body: object) => { const r = await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) })); return r.json(); }, tick = async () => (await horaTick(new Request('http://x/api/cron/hora'))).json(), at = (iso: string) => t.mock.timers.setTime(Date.parse(iso));
  const a = await call({ action: 'create', name: 'Coro', memberName: 'Ana' }), code = a.group.code, M: Record<string, { code: string; member: string; secret: string }> = { Ana: { code, member: a.me, secret: a.secret } };
  for (const n of ['Berto', 'Carla', 'Dani']) { const x = await call({ action: 'join', code, memberName: n }); M[n] = { code, member: x.me, secret: x.secret }; }
  for (const n in M) await call({ action: 'push', ...M[n], sub: { endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } } });
  const pray = (n: string, ref = 'ave-maria') => call({ action: 'log', ...M[n], kind: 'prayer', label: 'Ave María', ref });
  for (const n of ['Ana', 'Berto', 'Carla']) await pray(n); // Dani no ha rezado esta semana: no se le espera
  await call({ action: 'horaPush', ...M.Carla, on: false });
  let s = await call({ action: 'state', ...M.Ana }); assert.equal(s.hora.last, null); assert.deepEqual(s.hora.sobres, []); assert.ok(!/"at"|next|plan/.test(JSON.stringify(s.hora)), 'la hora sorpresa no se cuenta'); assert.ok(!('from' in s.hora || 'to' in s.hora) && s.hora.no === false, 'ni el margen');
  assert.deepEqual(await tick(), { ok: true, started: 0 });
  at('2027-01-14T18:00:00Z'); assert.equal((await tick()).started, 1); assert.equal((await tick()).started, 0, 'solo empieza una vez');
  assert.deepEqual(sent.map((x) => x.to).sort(), ['Ana', 'Berto', 'Dani'], 'Carla lo ha silenciado'); assert.equal(sent[0].url, `/grupos/${code}/hora`); assert.match(sent[0].body, /20:00/); sent.length = 0;
  await pray('Ana'); s = await call({ action: 'state', ...M.Ana }); assert.equal(s.hora.last.day, '2027-01-14'); assert.equal(s.hora.last.end - s.hora.last.start, 3600000); assert.deepEqual(Object.keys(s.hora.last.here), [M.Ana.member]); assert.equal(s.hora.last.gold, false); assert.deepEqual(s.hora.sobres.map((x: { day: string; gold: boolean }) => [x.day, x.gold]), [['2027-01-14', false]]);
  const before = s.total; await call({ action: 'presente', ...M.Berto }); s = await call({ action: 'state', ...M.Berto }); assert.equal(s.total, before, 'repetir una oración no suma'); assert.ok(s.hora.last.here[M.Berto.member], 'pero sí cuenta para llegar');
  await pray('Carla'); assert.deepEqual(sent.map((x) => [x.to, x.title]).sort(), [['Ana', '✨ ¡Estáis todos!'], ['Berto', '✨ ¡Estáis todos!']]); sent.length = 0;
  s = await call({ action: 'state', ...M.Ana }); assert.equal(s.hora.last.gold, true); assert.equal(s.hora.sobres[0].gold, true);
  at('2027-01-14T19:30:00Z'); await pray('Dani'); s = await call({ action: 'state', ...M.Dani }); assert.ok(!s.hora.last.here[M.Dani.member], 'fuera de la hora no cuenta'); assert.deepEqual(s.hora.sobres, []);
  // Al día siguiente
  at('2027-01-15T07:00:00Z'); await tick(); at('2027-01-15T18:00:00Z'); await tick(); assert.match(sent.find((x) => x.to === 'Ana')!.body, /Tu aureola está encendida/); await pray('Ana');
  s = await call({ action: 'state', ...M.Ana }); assert.equal(s.hora.st[M.Ana.member].s, 2); assert.equal(s.hora.prev.day, '2027-01-14'); assert.equal(s.hora.sobres.length, 2);
  // Rezado sin conexión durante la hora y enviado más tarde
  at('2027-01-15T20:00:00Z'); await call({ action: 'log', ...M.Berto, kind: 'prayer', label: 'Gloria', ref: 'gloria', at: '2027-01-15T18:20:00Z' }); s = await call({ action: 'state', ...M.Berto }); assert.equal(s.hora.st[M.Berto.member].s, 2);
  await call({ action: 'leave', ...M.Berto }); s = await call({ action: 'state', ...M.Ana }); assert.ok(!s.hora.st[M.Berto.member] && !s.hora.last.here[M.Berto.member]);
  // Un grupo en el que nadie entra en dos semanas deja de recibir avisos
  sent.length = 0; at('2027-02-02T18:00:00Z'); await tick(); assert.equal(sent.length, 0);
  await assert.rejects(async () => { const r = await call({ action: 'horaTest', ...M.Ana, what: 'ya' }); if (r.error) throw new Error(r.error); }, /rama de prueba/);
  setPushForTests(null);
});
test('hora zarzu: limpieza y sobre dorado', () => {
  const mas = { 'at:2027-01-01': '1', 'go:2027-01-01': '{}', 'a:2027-01-01:x': 'y', 'go:2027-01-20': '{"s":1,"p":null,"e":["a","b"]}', 'a:2027-01-20:a': 't', 'st:a': '{}', 'z:a': '{}' };
  assert.deepEqual(stale(mas, '2027-01-21').sort(), ['a:2027-01-01:x', 'at:2027-01-01', 'go:2027-01-01']);
  assert.equal(golden(mas, '2027-01-20', () => true), false); assert.equal(golden({ ...mas, 'a:2027-01-20:b': 't' }, '2027-01-20', () => true), true); assert.equal(golden(mas, '2027-01-20', (id) => id === 'a'), false, 'uno solo no es un grupo');
});
test('rachas en el grupo: la de Zarzu de cada uno, sin que un móvil con menos historial la baje', async (t) => {
  assert.deepEqual(mergeRacha({ n: 40, d: '2027-01-13' }, { n: 1, d: '2027-01-14' }), { n: 41, d: '2027-01-14' }); assert.deepEqual(mergeRacha({ n: 40, d: '2027-01-14' }, { n: 3, d: '2027-01-14' }), { n: 40, d: '2027-01-14' });
  assert.deepEqual(mergeRacha({ n: 40, d: '2027-01-10' }, { n: 2, d: '2027-01-14' }), { n: 2, d: '2027-01-14' }); assert.deepEqual(mergeRacha(null, { n: 5, d: '2027-01-14' }), { n: 5, d: '2027-01-14' });
  assert.equal(readRacha({ n: -1, d: '2027-01-14' }, '2027-01-14'), null); assert.equal(readRacha({ n: 5, d: '2027-03-14' }, '2027-01-14'), null); assert.equal(readRacha('x', '2027-01-14'), null);
  resetGroupsForTests(); t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-14T07:00:00Z') });
  const call = async (body: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(body) }))).json();
  const a = await call({ action: 'create', name: 'G', memberName: 'Ana' }), A = { code: a.group.code, member: a.me, secret: a.secret }, b = await call({ action: 'join', code: A.code, memberName: 'Berto' }), B = { code: A.code, member: b.me, secret: b.secret }, of = (s: { members: { name: string; racha: number }[] }) => Object.fromEntries(s.members.map((m) => [m.name, m.racha]));
  await call({ action: 'log', ...B, kind: 'prayer', label: 'x', ref: 'x' }); // versión antigua de la app: no manda su racha
  assert.deepEqual(of(await call({ action: 'state', ...A, racha: { n: 57, d: '2027-01-13' } })), { Ana: 57, Berto: 1 });
  t.mock.timers.setTime(Date.parse('2027-01-14T21:00:00Z')); assert.deepEqual(of(await call({ action: 'state', ...B })), { Ana: 57, Berto: 1 }); t.mock.timers.setTime(Date.parse('2027-01-15T09:00:00Z')); assert.equal(of(await call({ action: 'state', ...B })).Ana, 0, 'dos días sin rezar: racha terminada');
});
test('álbum de santos: siempre uno distinto hasta completarlo, y sin perder ninguno entre móviles', () => {
  assert.equal(CROMOS.length, 60); assert.equal(TOTAL, 60); assert.equal(new Set(CROMOS.map((c) => c.id)).size, 60); assert.ok(CROMOS.every((c) => c.text.length > 40 && c.text.length < 150 && c.feast)); assert.deepEqual(COLECCIONES.map((c) => c.cards.length), [9, 9, 9, 9, 9, 9, 6]);
  const have = new Set<string>(), oro = new Set(COLECCIONES[6].cards.map((c) => c.id)); for (let i = 0; i < 54; i++) { const c = draw(false, have)!; assert.ok(!have.has(c.id)); assert.ok(!oro.has(c.id), 'los dorados no salen en un sobre normal'); have.add(c.id); }
  for (let i = 0; i < 6; i++) { const c = draw(i % 2 === 0, have)!; assert.ok(!have.has(c.id)); have.add(c.id); } assert.equal(have.size, 60); assert.equal(draw(false, have), null); assert.equal(draw(true, have), null);
  assert.deepEqual([...tengo({ 'G:1': 'pedro', 'G:2': 'ines', 'pv:G:9': 'maria', 'G:3': 'noexiste' })], ['pedro', 'ines'], 'los de la prueba no cuentan en la app de verdad');
  const m = mergeDocs(doc({ album: { a: 'pedro', b: 'ines' } }), { album: { b: 'ana', c: 'lucia' } }); assert.deepEqual(m.album, { a: 'pedro', b: 'ana', c: 'lucia' }); assert.deepEqual(mergeDocs(doc({ album: m.album }), {}).album, m.album, 'un móvil con la versión antigua no borra el álbum');
  const st = { group: { code: 'G', name: 'Coro' }, hora: { sobres: [{ day: '2027-01-14', gold: true, start: 5 }] } } as never; assert.deepEqual(pendientes([st], { 'G:2027-01-14': 'pedro' }, '').map((x) => x.key), ['G:2027-01-14:o']);
});

test('alarmas de Vercel: caben en el plan gratuito, cubren toda la Hora Zarzu y se apunta que suenan', async (t) => {
  const { readFileSync } = await import('node:fs');
  const conf = JSON.parse(readFileSync('vercel.json', 'utf8')) as { crons?: unknown; schedules: Record<string, { schedule: string; timezone: string; path: string; requestMethod: string }> };
  assert.equal(conf.crons, undefined, 'las antiguas, fuera: si no, sonarían dos veces');
  const all = Object.values(conf.schedules).map((c) => { assert.deepEqual([c.timezone, c.path, c.requestMethod], ['Europe/Madrid', '/api/cron/hora', 'GET']); const [m, h, ...r] = c.schedule.split(' '); assert.equal(r.join(' '), '* * *'); assert.equal(h, '11-19'); return m.split(',').map(Number); });
  for (const m of all) assert.ok([...m, m[0] + 60].every((x, i, a) => !i || x - a[i - 1] >= 15), 'el plan gratuito pide 15 minutos entre toques');
  assert.deepEqual(all.flat().sort((a, b) => a - b), [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]); assert.ok(all.flat().length * 9 * 31 <= 5000, 'tope de toques al mes');
  resetGroupsForTests(); t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-14T10:03:00Z') });
  const toca = async (iso: string, v = true) => { t.mock.timers.setTime(Date.parse(iso)); return (await horaTick(new Request('http://x/api/cron/hora', v ? { headers: { 'x-vercel-cron-schedule': '0 11-19 * * *' } } : {}))).json(); };
  assert.deepEqual(await toca('2027-01-14T10:03:00Z', false), { ok: true, started: 0 });
  await toca('2027-01-14T10:03:00Z'); await toca('2027-01-14T19:10:00Z');
  assert.deepEqual((await toca('2027-01-15T10:09:00Z')).vercel, [{ day: '2027-01-15', n: 1, first: '11:09', last: '11:09' }, { day: '2027-01-14', n: 2, first: '11:03', last: '20:10' }]);
  assert.equal((await toca('2027-01-15T10:20:00Z', false)).vercel[0].n, 1, 'preguntar desde fuera no cuenta como toque');
});

test('página privada de grupos: solo con la clave, y sin códigos ni nombres de personas', async () => {
  const { route } = await import('../server/router.ts'), { setHuellaForTests } = await import('../server/panel.ts'), { createHash } = await import('node:crypto');
  resetGroupsForTests(); setHuellaForTests(createHash('sha256').update('clave-buena').digest('hex'));
  const post = (path: string, body: object, h = {}) => route(new Request(`http://x${path}`, { method: 'POST', body: JSON.stringify(body), headers: h }));
  const a = await (await post('/api/groups', { action: 'create', name: 'Coro', memberName: 'Ana' })).json(); await post('/api/groups', { action: 'join', code: a.group.code, memberName: 'Luis' });
  await post('/api/groups', { action: 'create', name: 'Familia', memberName: 'Eva' });
  for (const h of [{}, { 'x-clave': 'mala' }]) { const r = await post('/api/panel', {}, h); assert.equal(r.status, 403); assert.doesNotMatch(await r.text(), /Coro/); }
  const r = await post('/api/panel', {}, { 'x-clave': 'clave-buena' }), t = await r.text(), g = (JSON.parse(t) as { grupos: { nombre: string; miembros: number }[] }).grupos;
  assert.equal(r.status, 200); assert.deepEqual(g.map((x) => [x.nombre, x.miembros]).sort(), [['Coro', 2], ['Familia', 1]]); for (const no of [a.group.code, a.me, 'Ana', 'Luis']) assert.ok(!t.includes(no), no);
  const page = await route(new Request('http://x/api/panel')); assert.match(page.headers.get('content-type')!, /text\/html/); assert.doesNotMatch(await page.text(), /Coro/); setHuellaForTests('');
});

test('novedades: lo publicado sin avisar no sale, ni hace que vuelva a salir lo anterior', async () => {
  const { ANUNCIOS, LATEST, RELEASES, porVer } = await import('../src/data/novedades.ts'), ids = (s: string | null) => porVer(s).map((r) => r.id);
  assert.deepEqual(ids(LATEST), []); assert.deepEqual(ids('2026-12-aureola'), [], 'quien la vio antes de quitarla'); assert.deepEqual(ids('2026-12-hora'), [], 'quien aún no la había visto');
  assert.deepEqual(ids('2026-12-cristal'), ['2026-12-hora']); assert.deepEqual(ids(null), [ANUNCIOS[0].id]); assert.ok(ids(RELEASES.at(-1)!.id).length <= 3); assert.ok(!ANUNCIOS.some((r) => r.id === '2026-12-aureola'));
});

test('hora zarzu del 31 de diciembre: a las 11:00 en todos los grupos, y al día siguiente otra vez por sorpresa', async (t) => {
  resetGroupsForTests(); t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T08:00:00Z') }); const at = (h: string, d = '2026-12-31') => t.mock.timers.setTime(Date.parse(`${d}T${h}:00Z`));
  const call = async (b: object) => (await groupsRoute(new Request('http://x/api/groups', { method: 'POST', body: JSON.stringify(b) }))).json(), toca = async () => (await (await horaTick(new Request('http://x/api/cron/hora'))).json()).started;
  const g = await call({ action: 'create', name: 'Abierto antes', memberName: 'A' }), me = { code: g.group.code, member: g.me, secret: g.secret }; await call({ action: 'state', ...me });
  at('09:59'); assert.equal(await toca(), 0); assert.equal((await call({ action: 'state', ...me })).hora.last, null, 'ni un minuto antes');
  at('10:00'); assert.equal(await toca(), 1); assert.equal((await call({ action: 'state', ...me })).hora.last.start, madridMs('2026-12-31', 11)); at('10:20'); assert.equal(await toca(), 0, 'solo una vez');
  const horas = new Set<string>(); for (const d of ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']) for (let m = 0; m < 600; m += 5) { t.mock.timers.setTime(madridMs(d, 10) + m * 60000); if (await toca()) horas.add(`${m}`); }
  assert.ok(horas.size > 1, 'los demás días, por sorpresa');
});
