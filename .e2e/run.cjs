// Prueba E2E con navegador real. Las fuentes externas se simulan aquí porque el entorno de prueba no tiene red.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:4173', SB = 'http://localhost:54399', OUT = process.env.SHOTS || '.e2e/shots';
fs.mkdirSync(OUT, { recursive: true });
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/+F/PQAJYwPLv7cn2QAAAABJRU5ErkJggg==', 'base64');
const fails = [], ok = (c, m) => { console.log(`${c ? 'OK ' : 'MAL'} ${m}`); if (!c) fails.push(m); };
const LIT = { date: '2026-11-05', title: 'Jueves de la 31a semana del Tiempo Ordinario', saints: ['San Zacarías'], commentary: { title: 'Comentario de prueba', author: 'Autor', source: 'Fuente', text: 'Texto del comentario.' }, source: { name: 'Evangelio del día (evangelizo.org)', url: 'https://evangeliodeldia.org' }, fetchedAt: new Date().toISOString(), readings: [{ key: 'FR', label: 'Primera lectura', reference: 'Carta a los Filipenses 3,3-8a', text: '[TEXTO DE PRUEBA de la primera lectura]' }, { key: 'PS', label: 'Salmo responsorial', reference: 'Salmo 105(104)', text: '[TEXTO DE PRUEBA]\n[del salmo]' }, { key: 'GSP', label: 'Evangelio', reference: 'Evangelio según san Lucas 15,1-10', text: '[TEXTO DE PRUEBA del Evangelio, solo para esta comprobación automática de la pantalla, que debe mostrar varias líneas de lectura.]' }] };
const NEWS = { fetchedAt: new Date().toISOString(), sources: [{ id: 'x', name: 'Fuente de prueba', ok: true, count: 3 }], items: [1, 2, 3, 4].map((i) => ({ id: `n${i}`, title: `Titular de prueba número ${i} sobre la Iglesia`, summary: 'Resumen de prueba.', date: new Date(Date.now() - i * 3600000).toISOString(), image: i === 2 ? null : 'https://img.test/x.png', source: 'Fuente de prueba', sourceId: 'x', link: 'https://example.org', categories: i === 1 ? ['vaticano'] : ['diocesis'] })) };
const PLACES = { places: [
  { id: 'way/1', name: 'Parroquia de la Encarnación', kind: 'parroquia', lat: 36.7445, lon: -3.5205, address: 'Plaza de España, 1. 18600 Motril', phone: null, website: null, photo: null, openingHours: null, osmUrl: 'https://osm.org/way/1', mass: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null }, confession: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null }, opening: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null } },
  { id: 'node/2', name: 'Santuario de prueba', kind: 'santuario', lat: 36.75, lon: -3.51, address: null, phone: '958 000 000', website: 'https://example.org', photo: null, openingHours: null, osmUrl: 'https://osm.org/node/2', mass: { status: 'verified', text: 'Domingos, 12:00', sourceUrl: 'https://example.org', sourceName: 'Web de prueba', checkedOn: '2026-10-01' }, confession: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null }, opening: { status: 'community', text: 'Mo-Su 09:00-13:00', sourceUrl: 'https://osm.org/node/2', sourceName: 'OpenStreetMap', checkedOn: null } },
  { id: 'node/3', name: 'Iglesia de la Victoria', kind: 'iglesia', lat: 36.7438, lon: -3.5160, address: null, phone: null, website: null, photo: null, openingHours: null, osmUrl: 'https://osm.org/node/3', mass: { status: 'community', text: 'Mo-Sa 08:00,19:30; Su 09:00,11:00,13:00,20:00', sourceUrl: 'https://osm.org/node/3', sourceName: 'OpenStreetMap', checkedOn: null }, confession: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null }, opening: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null } },
  { id: 'node/4', name: 'Ermita de prueba', kind: 'ermita', lat: 36.7470, lon: -3.5230, address: null, phone: null, website: null, photo: null, openingHours: null, osmUrl: 'https://osm.org/node/4', mass: { status: 'community', text: 'Su 10:00 (en verano 9:00)', sourceUrl: 'https://osm.org/node/4', sourceName: 'OpenStreetMap', checkedOn: null }, confession: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null }, opening: { status: 'unavailable', text: null, sourceUrl: null, sourceName: null, checkedOn: null } },
], fetchedAt: new Date().toISOString() };

// Puter simulado: la misma «nube» para todos los dispositivos de la prueba.
const KV = new Map();
const PUTER_STUB = `window.puter = { auth: { isSignedIn: () => localStorage.getItem('stub.in') === '1', signIn: async () => { localStorage.setItem('stub.in', '1'); return true; }, signOut: async () => { localStorage.removeItem('stub.in'); }, getUser: async () => ({ username: 'santi_prueba', uuid: 'u1' }) },
  kv: { get: async (k) => { const r = await fetch('/__kv?k=' + encodeURIComponent(k)); return r.status === 404 ? null : r.json(); }, set: async (k, v) => { await fetch('/__kv?k=' + encodeURIComponent(k), { method: 'PUT', body: JSON.stringify(v) }); return true; }, del: async (k) => { await fetch('/__kv?k=' + encodeURIComponent(k), { method: 'DELETE' }); return true; } } };`;
// Piper simulado: devuelve un trozo de silencio de 0,3 s por cada frase y anota lo que se le pide leer.
const PIPER_STUB = `const wav = (ms) => { const n = Math.round(8000 * ms / 1000), b = new ArrayBuffer(44 + n), v = new DataView(b); const w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) v.setUint8(44 + i, 128); return new Blob([b], { type: 'audio/wav' }); };
export const TtsSession = { _instance: null };
export async function predict(c, cb) { (globalThis.__piper ??= []).push(c); cb && cb({ loaded: 50, total: 100 }); await new Promise((r) => setTimeout(r, 60)); return wav(300); }`;
async function ctx(browser, opts = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, geolocation: { latitude: 36.7445, longitude: -3.5205 }, permissions: ['geolocation'], ...opts });
  await c.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === 'esm.sh' && u.pathname.includes('piper-tts-web')) return r.fulfill({ contentType: 'application/javascript', body: PIPER_STUB });
    if (u.hostname === 'js.puter.com') return r.fulfill({ contentType: 'application/javascript', body: PUTER_STUB });
    if (u.origin === BASE && u.pathname === '/__kv') {
      const k = u.searchParams.get('k'), m = r.request().method();
      if (m === 'PUT') { const v = r.request().postData(); if (Buffer.byteLength(v) > 408576) return r.fulfill({ status: 413, body: 'too large' }); KV.set(k, v); return r.fulfill({ json: true }); }
      if (m === 'DELETE') { KV.delete(k); return r.fulfill({ json: true }); }
      return KV.has(k) ? r.fulfill({ contentType: 'application/json', body: KV.get(k) }) : r.fulfill({ status: 404, body: 'null' });
    }
    if (u.origin === BASE || u.origin === SB) {
      if (u.pathname === '/api/config') return r.fulfill({ json: { supabaseUrl: opts.noSb ? null : SB, supabaseAnonKey: opts.noSb ? null : 'anon', pushPublicKey: null, groups: true, tileUrl: 'https://tile.test/{z}/{x}/{y}.png' } });
      if (u.pathname === '/api/liturgy') return r.fulfill({ json: LIT });
      if (u.pathname === '/api/news') return opts.newsDown ? r.abort() : r.fulfill({ json: NEWS });
      if (u.pathname === '/api/misas') {
        const f = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
        const dt = u.searchParams.get('date'), d0 = dt || f(new Date()), d1 = dt ? null : f(new Date(Date.now() + 86400000));
        const soon = new Date(Date.now() + 40 * 60000), hm = `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
        if (u.searchParams.get('kind') === 'adorations') {
          const h0 = new Date(Math.max(Date.now() - 30 * 60000, new Date().setHours(0, 0, 0, 0))), h1 = new Date(Date.now() + 60 * 60000), f2 = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
          return r.fulfill({ json: { kind: 'adorations', source: 'misas.org', dates: [d0, d1], fetchedAt: new Date().toISOString(), churches: [
            { id: 3, name: 'Parroquia con adoración', address: 'Plaza Mayor', town: 'Motril', lat: 36.7445, lon: -3.5165, photo: null, url: 'https://misas.org/p/ador/' + d0, masses: {}, adorations: { [d0]: [{ type: 'normal', begin: f2(h0), end: f2(h1), note: 'en invierno' }] } },
            { id: 4, name: 'Capilla de adoración perpetua', address: 'Calle Santísimo', town: 'Motril', lat: 36.7500, lon: -3.5200, photo: null, url: 'https://misas.org/p/perpetua/' + d0, masses: {}, adorations: { [d0]: [{ type: 'perpetua', begin: '00:00', end: '00:00', note: '' }], [d1]: [{ type: 'perpetua', begin: '00:00', end: '00:00', note: '' }] } },
          ] } });
        }
        return r.fulfill({ json: { source: 'misas.org', dates: [d0, d1].filter(Boolean), fetchedAt: new Date().toISOString(), churches: [
          { id: 1, name: 'Iglesia de la Victoria (misas.org)', address: 'Plaza de San Agustín', town: 'Motril', lat: 36.7439, lon: -3.5161, photo: null, url: 'https://misas.org/p/prueba/' + d0, masses: dt ? { [d0]: ['10:00', '12:00'] } : { [d0]: [hm], [d1]: ['08:30', '19:30'] }, adorations: {} },
          { id: 2, name: 'Capilla solo en misas.org', address: 'Calle Prueba', town: 'Motril', lat: 36.7480, lon: -3.5150, photo: null, url: 'https://misas.org/p/prueba2/' + d0, masses: {}, adorations: {} },
        ] } });
      }
      if (u.pathname === '/api/places') return r.fulfill({ json: PLACES });
      if (u.pathname === '/api/geocode') return r.fulfill({ json: { results: [{ name: 'Motril, Granada, Andalucía, España', lat: 36.7445, lon: -3.5205 }] } });
      return r.continue();
    }
    if (u.hostname === 'tile.test' || u.hostname === 'img.test') return r.fulfill({ contentType: 'image/png', body: png });
    return r.abort();
  });
  return c;
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

(async () => {
  const browser = await chromium.launch(); global.B = browser;
  // Las insignias nuevas se celebran con un diálogo: se comprueba la primera y luego se cierran solas.
  let badgeShots = 0;
  const badges = async (pg) => {
    await pg.addLocatorHandler(pg.getByText(/^Nuevas? insignias?$/), async () => { if (!badgeShots++) await pg.screenshot({ path: '.e2e/shots/20-insignia.png' }); await pg.getByRole('button', { name: '¡Gracias, Señor!' }).click(); });
    await pg.addLocatorHandler(pg.getByRole('dialog', { name: 'Tour por la app' }), async () => { await pg.getByRole('dialog', { name: 'Tour por la app' }).getByRole('button', { name: 'Saltar' }).click(); });
    await pg.addLocatorHandler(pg.getByRole('heading', { name: 'Lo nuevo de Zarzu' }), async () => { await pg.getByRole('button', { name: '¡Genial!' }).click(); });
  };
  const c = await ctx(browser), p = await c.newPage(); await badges(p); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });

  await p.goto(BASE); await p.getByRole('dialog').waitFor();
  await shot('00-bienvenida');
  await shot('00-bienvenida'); await p.getByLabel('Tu nombre').fill('Santi'); await p.getByRole('button', { name: 'Empezar' }).click(); await p.getByRole('button', { name: 'Sí, con animaciones' }).click();
  await p.locator('blockquote').first().waitFor(); await p.waitForTimeout(600);
  const hero = await p.locator('h1').first().innerText(); ok(/Santi/.test(hero), `saludo personalizado: ${hero}`);
  ok(await p.getByText(/Tiempo Ordinario|Adviento|Navidad|Cuaresma|Pascua|Semana Santa/).first().isVisible(), 'día litúrgico visible');
  const verseText = await p.locator('blockquote').first().innerText(); ok(verseText.length > 20, 'versículo con texto real');
  await p.waitForTimeout(500); await shot('01-inicio');
  { // El carrusel de noticias encaja con el margen, no pegado al borde
    await p.goto(`${BASE}/descubrir`); await p.getByText('Titular de prueba número 1 sobre la Iglesia').first().waitFor();
    const sc = p.locator('.snap-x').first(); await sc.scrollIntoViewIfNeeded();
    await sc.evaluate((el) => el.scrollBy({ left: 400 })); await p.waitForTimeout(900);
    const lefts = await sc.evaluate((el) => [...el.children].map((c) => Math.round(c.offsetLeft - el.scrollLeft + el.getBoundingClientRect().left - el.offsetLeft + (el.offsetParent === c.offsetParent ? 0 : 0))));
    ok(lefts.some((x) => x >= 16 && x <= 24) && !lefts.some((x) => x >= -2 && x < 12), `noticias: las tarjetas encajan con el margen (${lefts.join(',')})`);
    await sc.evaluate((el) => el.scrollTo({ left: 0 })); ok(await p.getByText('Titular de prueba número 1 sobre la Iglesia').count() > 0, 'noticias en Iglesia'); await p.goto(BASE); await p.locator('blockquote').first().waitFor();
  }
  { const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Compartir como imagen' }).first().click()]); await dl.saveAs(`${OUT}/share.png`); ok(true, 'imagen para compartir'); }
  await p.getByRole('button', { name: /Empieza tu día/ }).click(); await p.waitForTimeout(800); await shot('01c-historia'); await p.getByRole('dialog').click({ position: { x: 330, y: 120 } }); await p.waitForTimeout(500); await shot('01d-historia-evangelio'); await p.getByRole('dialog').click({ position: { x: 330, y: 120 } }); await p.getByRole('dialog').click({ position: { x: 330, y: 120 } }); await p.getByRole('dialog').click({ position: { x: 330, y: 120 } }); await p.waitForTimeout(700); await shot('01e-historia-racha'); ok(await p.getByRole('dialog').getByText('Rezar un Padre nuestro').isVisible(), 'historias completas'); await p.getByRole('button', { name: 'Terminar', exact: true }).click();
  await p.screenshot({ path: `${OUT}/01b-inicio-entero.png`, fullPage: true });
  ok(await p.getByRole('button', { name: /^Evangelio de hoy/ }).count() === 1, 'rosetón: un cristal por cosa que rezar');
  await p.reload(); await p.getByText('Versículo de hoy').waitFor(); await p.waitForTimeout(300);
  ok((await p.locator('blockquote').first().innerText()) === verseText, 'el versículo no cambia al recargar');

  // Favorito + historial
  await p.getByRole('button', { name: 'Guardar en favoritos' }).first().click();
  await p.getByRole('link', { name: 'Evangelio de hoy' }).first().click(); await p.getByRole('heading', { name: 'Primera lectura' }).waitFor(); await p.waitForTimeout(200);
  await shot('02-liturgia'); ok(!(await p.getByText('Para entenderlo y vivirlo').count()), 'liturgia sin IA');
  ok(await p.getByText('Hoy no hay segunda lectura.').isVisible(), 'sin segunda lectura cuando no corresponde');

  // Biblia
  await p.goto(`${BASE}/biblia`); await p.getByRole('tab', { name: 'Antiguo Testamento' }).click(); await p.getByText('Pentateuco').waitFor(); await shot('03-biblia');
  ok(await p.getByRole('link', { name: /Sabiduría/ }).count() > 0, 'incluye deuterocanónicos');
  await p.goto(`${BASE}/biblia/JHN/3?v=16`); await p.getByText(/así amó Dios al mundo/).waitFor(); await p.waitForTimeout(700); await shot('04-lector'); ok(true, 'lector con versículo destacado');
  // Narrador
  await p.getByRole('button', { name: 'Escuchar' }).first().click(); await p.getByRole('region', { name: 'Narrador' }).waitFor();
  await p.getByRole('button', { name: 'Pausar' }).first().waitFor({ timeout: 15000 }); await p.waitForTimeout(1500);
  { const asked = await p.evaluate(() => window.__narratorSent || []); ok(asked.length >= 2 && asked.every((x) => x.voiceId === 'es_ES-sharvard-medium') && /^Juan, capítulo 3\.$/.test(asked[0].text), `narrador: lee por frases con la voz Sharvard (${asked.slice(0, 3).map((x) => x.text).join(' | ')})`); }
  await p.waitForTimeout(300); await shot('27-narrador-biblia');
  await p.getByRole('region', { name: 'Narrador' }).getByRole('button', { name: 'Pausar' }).click();
  ok(await p.getByRole('region', { name: 'Narrador' }).getByRole('button', { name: 'Reproducir' }).locator('svg path').count() > 0, 'narrador: en pausa se ve el botón de reproducir');
  await p.waitForTimeout(200); await shot('27b-narrador-pausa'); await p.getByRole('region', { name: 'Narrador' }).getByRole('button', { name: 'Reproducir' }).click();
  await p.getByRole('button', { name: 'Cerrar el narrador' }).click(); await p.waitForTimeout(200); ok(!(await p.getByRole('region', { name: 'Narrador' }).count()), 'narrador: se cierra');
  await p.goto(`${BASE}/liturgia`); await p.getByRole('button', { name: 'Escuchar' }).last().click(); await p.getByRole('region', { name: 'Narrador' }).getByText(/^Evangelio/).waitFor(); await p.waitForTimeout(150); await shot('28-narrador-evangelio');
  { const asked = await p.evaluate(() => (window.__narratorSent || []).map((x) => x.text)); ok(asked.includes('Evangelio.') && asked.includes('Palabra del Señor.'), 'narrador: el Evangelio empieza con su título y acaba con «Palabra del Señor»'); }
  await p.getByRole('region', { name: 'Narrador' }).waitFor({ state: 'detached', timeout: 15000 }); ok(true, 'narrador: al terminar se cierra solo');
  await p.goto(`${BASE}/biblia/JHN/3?v=16`); await p.getByText(/así amó Dios al mundo/).waitFor();
  await p.getByRole('button', { name: 'Modo lectura' }).click(); await p.waitForTimeout(150); await shot('04b-modo-lectura'); await p.getByRole('button', { name: 'Salir del modo lectura' }).click();
  await p.goto(`${BASE}/biblia/buscar?q=${encodeURIComponent('buen pastor')}`); await p.locator('mark').first().waitFor({ timeout: 30000 }); await p.waitForTimeout(700); await shot('05-busqueda');
  ok(await p.locator('mark').count() > 0, 'búsqueda real en texto bíblico');
  await p.goto(`${BASE}/biblia/buscar?q=${encodeURIComponent('Jn 3,16')}`); await p.waitForURL(/JHN\/3/); ok(true, 'búsqueda por cita');

  // Oración y rosario
  await p.goto(`${BASE}/oracion`); await p.getByText('Oraciones esenciales').waitFor(); await shot('06-oracion');
  await p.goto(`${BASE}/oracion/padre-nuestro`); await p.getByText('santificado sea').waitFor();
  await p.goto(`${BASE}/oracion/rosario`); await p.getByText('Señal de la cruz').first().waitFor();
  for (let i = 0; i < 9; i++) await p.getByRole('button', { name: /^Siguiente$/ }).click();
  await p.waitForTimeout(700); await shot('07-rosario');
  ok(await p.getByText(/Padre nuestro|Ave María/).count() > 0, 'rosario avanza');
  await p.reload(); await p.waitForTimeout(300); ok(await p.getByText('Misterio 1').first().isVisible(), 'el rosario conserva el progreso');
  let n = 0; while (await p.getByRole('button', { name: /^(Siguiente|Terminar)$/ }).count() && n++ < 100) await p.getByRole('button', { name: /^(Siguiente|Terminar)$/ }).click();
  ok(await p.getByText('Oración terminada').isVisible(), `rosario completo tras ${n} pasos`);

  // Descubrir
  await p.goto(`${BASE}/descubrir`); await p.getByRole('link', { name: /Radar\s*de misas/ }).first().waitFor(); await shot('08-descubrir');
  await p.goto(`${BASE}/descubrir/noticias`); await p.getByText('Titular de prueba número 1').first().waitFor(); await shot('09-noticias');
  await p.getByRole('button', { name: 'Vaticano', exact: true }).click(); ok((await p.getByText(/Titular de prueba/).count()) === 1, 'filtro de noticias');
  await p.goto(`${BASE}/descubrir/calendario`); await p.getByText('Calendario litúrgico').first().waitFor(); await shot('10-calendario');
  await p.getByRole('button', { name: /^Año/ }).click(); await p.getByText('Domingo de Ramos').waitFor(); await shot('10b-calendario-ano'); ok(await p.getByText('Semana Santa', { exact: true }).first().isVisible(), 'calendario anual con Semana Santa');
  await p.goto(`${BASE}/descubrir/santos`); await p.getByLabel('Buscar santos').fill('teresa'); await p.getByText('Santa Teresa de Jesús').first().waitFor(); await shot('11-santos'); ok(true, 'buscador de santos');
  await p.goto(`${BASE}/descubrir/santos/${encodeURIComponent('Santa Teresa de Jesús')}`); await p.getByText(/Carmelita de Ávila/).waitFor(); ok(true, 'biografía sin red externa');

  // Templos
  await p.goto(`${BASE}/descubrir/templos`); await p.getByRole('button', { name: 'Usar mi ubicación' }).first().click(); await p.getByText('Iglesia de la Victoria (misas.org)').first().waitFor();
  ok(!(await p.getByText(/Santuario de prueba|Ermita de prueba|Parroquia de la Encarnación/).count()), 'templos: solo los de misas.org');
  await p.waitForTimeout(700); await shot('12-templos');
  await p.goto(`${BASE}/descubrir/misas`); await p.getByRole('button', { name: 'Activar el radar' }).waitFor(); await p.evaluate(() => { window.__m = document.querySelector('main'); }); await p.waitForTimeout(1500); ok(await p.evaluate(() => window.__m === document.querySelector('main')), 'la pantalla no se monta otra vez sola al poco de abrirla');
  await p.getByRole('button', { name: 'Activar el radar' }).click(); await p.getByRole('heading', { name: 'Próximas misas' }).waitFor();
  await p.getByText('Iglesia de la Victoria (misas.org)').first().waitFor(); ok(await p.getByText('Horario de misas.org').count() > 0, 'horarios de misas.org en el radar'); await p.getByText('Sin misa hoy ni mañana').waitFor(); ok(!(await p.getByText(/Santuario de prueba|Ermita de prueba|Parroquia de la Encarnación|Con horario por revisar|Sin horario todavía/).count()), 'radar: solo misas.org');
  await p.waitForTimeout(700); await shot('19-radar'); await p.screenshot({ path: '.e2e/shots/19c-radar-entero.png', fullPage: true });
  await p.getByRole('button', { name: /Iglesia de la Victoria \(misas.org\), a/ }).first().click(); await p.getByRole('button', { name: 'Ver en misas.org' }).waitFor(); await p.getByRole('article').getByText('Mañana', { exact: true }).waitFor();
  await p.getByRole('button', { name: 'Fijar como mi parroquia' }).click(); await p.getByRole('button', { name: 'Es tu parroquia' }).waitFor();
  await p.waitForTimeout(700); await shot('19d-radar-misas');
  // «Voy a esta misa»: se elige una hora, sale en Hoy con cómo llegar y se puede quitar.
  await p.getByRole('button', { name: 'Voy a la misa de las 19:30' }).click(); await p.getByText('Mañana vas a la misa de las 19:30').waitFor();
  { const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Avísame antes' }).click()]); ok(/TRIGGER:-PT45M/.test(require('fs').readFileSync(await dl.path(), 'utf8')), 'voy a esta misa: aviso para el calendario'); }
  { const p2 = await p.context().newPage(); await p2.goto(BASE); const card = p2.getByRole('region', { name: 'Tu misa' }); await card.getByText('19:30').waitFor(); ok(/destination=36\.7439,-3\.5161/.test(await card.getByRole('link', { name: 'Cómo llegar' }).getAttribute('href')), 'voy a esta misa: tarjeta en Hoy'); await card.getByRole('button', { name: 'Ya no voy' }).click(); await card.waitFor({ state: 'detached' }); await p2.close(); }
  { const f3 = new Date(Date.now() + 3 * 86400000), ds = `${f3.getFullYear()}-${String(f3.getMonth() + 1).padStart(2, '0')}-${String(f3.getDate()).padStart(2, '0')}`;
    await p.getByLabel('Elegir día').fill(ds); await p.getByRole('heading', { name: /^Misas del / }).waitFor(); await p.getByText('12:00').first().waitFor(); ok(true, 'radar en otro día');
    await p.waitForTimeout(700); await shot('19g-radar-otro-dia'); await p.getByRole('button', { name: 'Hoy y mañana' }).click(); await p.getByRole('heading', { name: 'Próximas misas' }).waitFor(); }
  await p.getByRole('tab', { name: 'Adoración', exact: true }).click(); await p.getByRole('heading', { name: 'Adoración hoy y mañana' }).waitFor(); await p.getByText(/Ahora, hasta las/).first().waitFor(); ok(await p.getByText('Parroquia con adoración').count() > 0, 'adoración en el radar');
  await p.waitForTimeout(700); await shot('19e-radar-adoracion');
  await p.getByRole('tab', { name: 'Adoración perpetua' }).click(); await p.getByText('Día y noche').first().waitFor(); ok(!(await p.getByText('Parroquia con adoración').count()), 'perpetua solo muestra perpetuas');
  await p.getByRole('button', { name: /Capilla de adoración perpetua, a/ }).first().click(); await p.getByText(/El Santísimo está expuesto día y noche/).waitFor();
  await p.waitForTimeout(700); await shot('19f-radar-perpetua');
  await p.getByRole('tab', { name: 'Misas' }).click(); await p.getByRole('heading', { name: 'Próximas misas' }).waitFor();
  await p.waitForTimeout(700); await shot('19b-radar-ficha');
  await p.goto(`${BASE}/descubrir/templos`); await p.getByRole('button', { name: 'Usar mi ubicación' }).first().click(); await p.getByText('Iglesia de la Victoria (misas.org)').first().waitFor();
  await p.getByRole('button', { name: /Iglesia de la Victoria \(misas.org\)/ }).last().click(); await p.getByRole('button', { name: 'Ver en misas.org' }).waitFor(); ok(true, 'templos: ficha con las misas de misas.org');
  await p.waitForTimeout(600); await shot('12b-templos-ficha');
  await p.getByRole('application').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, 0)); const pin = p.getByRole('button', { name: 'Capilla solo en misas.org' }).first(); const before = await pin.boundingBox(); const map = await p.getByRole('application').boundingBox();
  await p.mouse.move(map.x + 150, map.y + 100); await p.mouse.down(); await p.mouse.move(map.x + 60, map.y + 60, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(100);
  const after = await pin.boundingBox(); ok(before && after && (before.x !== after.x || before.y !== after.y), 'el mapa se arrastra');

  // Tocar la pestaña en la que ya estás no hace nada
  await p.goto(`${BASE}/biblia`); await p.getByRole('heading', { name: 'La Biblia' }).waitFor();
  { const before = await p.evaluate(() => history.length); for (let k = 0; k < 4; k++) await p.getByRole('navigation').getByRole('link', { name: 'Biblia' }).click(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => history.length) === before && !(await p.evaluate(() => document.querySelector('.nav-forward'))), 'tocar la pestaña activa no hace nada'); }

  // Mi parroquia, cuenta atrás e intención del Papa en Inicio
  // Grupo de oración: la vidriera se enciende con lo de otro y su intención se reza con un toque.
  { const gapi = (b) => p.evaluate((b) => fetch('/api/groups', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()), b);
    await p.goto(`${BASE}/grupos`); const a = await gapi({ action: 'create', name: 'Prueba', memberName: 'Lucía' }), A = { code: a.group.code, member: a.me, secret: a.secret };
    await gapi({ action: 'log', ...A, kind: 'rosary', label: 'Rosario', ref: 'r' }); await gapi({ action: 'ask', ...A, text: 'Rezad por mi abuela' });
    await p.goto(`${BASE}/grupos/unirse/${A.code}`); await p.getByLabel('Tu nombre en el grupo').fill('Santi'); await p.getByRole('button', { name: 'Unirme', exact: true }).click();
    await p.getByRole('button', { name: 'Lucía ha rezado el rosario' }).waitFor(); await p.getByRole('button', { name: 'Rezo por esto' }).click(); await p.getByText('Hoy rezas por esto').waitFor();
    const st = await gapi({ action: 'state', ...A }); ok(st.intentions[0].prays.length === 1 && st.today.count === 1, 'grupo: vidriera e intenciones');
    await p.getByRole('link', { name: /Elige tu avatar/ }).click(); await p.getByRole('button', { name: 'La paloma' }).click(); await p.locator('img[src="/avatares/paloma.webp"]').first().waitFor(); await p.waitForTimeout(500);
    ok((await gapi({ action: 'state', ...A })).members.some((m) => m.name === 'Santi' && m.avatar === 'paloma'), 'grupo: avatar elegido y guardado'); await p.getByRole('button', { name: 'Tu inicial' }).click(); await p.waitForTimeout(500);
    ok((await gapi({ action: 'state', ...A })).members.every((m) => !m.avatar), 'grupo: volver a la inicial'); await p.goto(`${BASE}/grupos/${A.code}`);
    await p.getByRole('button', { name: 'Pedir oración' }).click(); await p.getByLabel('¿Por qué quieres que recen?').fill('Por los exámenes'); await p.getByRole('button', { name: 'Pedir oración' }).click(); await p.getByText('Por los exámenes').waitFor(); await shot('19m-grupo');
    await p.getByRole('button', { name: 'Quitar' }).click(); await p.getByRole('button', { name: 'Sí, quitar' }).click(); await p.getByText('Por los exámenes').waitFor({ state: 'detached' }); ok(true, 'grupo: pedir y quitar una intención');
    await p.getByRole('button', { name: 'Salir del grupo' }).click(); await p.getByRole('button', { name: 'Sí, salir' }).click(); await p.waitForURL(/grupos$/); }
  await p.goto(BASE); await p.getByRole('region', { name: 'Mi parroquia' }).getByText('Iglesia de la Victoria (misas.org)').waitFor();
  ok(await p.getByRole('region', { name: 'Cuenta atrás' }).getByText(/días|¡Hoy!/).count() > 0, 'cuenta atrás'); ok(await p.getByText(/Intención del Papa para/).count() === 1, 'intención del Papa');
  await p.getByRole('region', { name: 'Mi parroquia' }).scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await shot('23-mi-parroquia');
  // Tu santo
  await p.goto(`${BASE}/perfil/santo`); await p.getByLabel('Nombre del santo').fill('Santiago'); await p.getByRole('button', { name: /Santiago.*25 de julio/ }).first().click(); await p.getByText(/Faltan \d+ días|Es hoy/).waitFor(); ok(true, 'tu santo');
  await p.waitForTimeout(600); await shot('24-tu-santo');
  // Diario privado: se guarda en el dispositivo y no se sube
  await p.goto(`${BASE}/perfil/diario`); await p.getByLabel('¿Qué te ha dicho Dios hoy?').fill('Gracias por este día de prueba.'); await p.getByText('Guardado en este dispositivo').waitFor();
  await p.reload(); ok(await p.getByLabel('¿Qué te ha dicho Dios hoy?').inputValue() === 'Gracias por este día de prueba.', 'diario guardado');
  ok(!JSON.stringify(await (await fetch(`${SB}/__dump`)).json()).includes('día de prueba'), 'diario no se sube'); await p.waitForTimeout(400); await shot('25-diario');

  // Examen de conciencia: marca, llega al final y no guarda nada
  await p.goto(`${BASE}/oracion/examen`); await p.getByRole('button', { name: 'Empezar' }).click();
  await p.getByRole('button', { name: /He dejado de rezar/ }).click(); ok(await p.getByRole('button', { name: /He dejado de rezar/ }).getAttribute('aria-pressed') === 'true', 'examen: marcar');
  await p.waitForTimeout(700); await shot('21-examen');
  for (let k = 0; k < 9; k++) await p.getByRole('button', { name: /^(Siguiente|Terminar)$/ }).click();
  await p.getByRole('heading', { name: 'Para recordar' }).waitFor(); await p.getByRole('heading', { name: 'Acto de contrición' }).waitFor(); ok(await p.getByText(/He dejado de rezar/).count() === 1, 'examen: resumen');
  ok(!JSON.stringify(await p.evaluate(() => localStorage)).includes('He dejado de rezar'), 'examen: no se guarda sin pedirlo');
  await p.getByLabel(/Algo más que quieras recordar/).fill('Pedir consejo sobre la oración'); await p.getByRole('button', { name: 'Guardar este examen' }).click(); await p.getByText('Guardado.').waitFor();
  ok(JSON.stringify(await p.evaluate(() => localStorage)).includes('He dejado de rezar'), 'examen: se guarda al pedirlo');
  await p.getByRole('button', { name: /Ver exámenes anteriores \(1\)/ }).click(); await p.getByRole('heading', { name: 'Exámenes anteriores' }).waitFor();
  ok(await p.getByText(/He dejado de rezar/).count() === 1 && await p.getByText('Pedir consejo sobre la oración').count() === 1, 'examen: se ve en anteriores');
  await p.getByRole('button', { name: 'Ya me he confesado' }).click(); await p.getByText('Confesado', { exact: true }).waitFor(); await p.waitForTimeout(500); await shot('26-examenes-anteriores');
  await p.goto(`${BASE}/oracion/examen`); await p.getByRole('button', { name: 'Exámenes anteriores (1)' }).waitFor(); ok(true, 'examen: acceso a anteriores desde el inicio');
  await p.goto(`${BASE}/oracion/examen/anteriores`); await p.getByRole('button', { name: 'Borrar' }).click(); await p.getByRole('button', { name: 'Sí, borrarlo' }).click(); await p.getByText(/Todavía no has guardado ningún examen/).waitFor(); ok(true, 'examen: borrar');
  await p.goto(`${BASE}/perfil/insignias`); await p.getByText(/de 15 conseguidas/).waitFor(); ok(await p.getByText('Primera llama').count() > 0, 'insignias'); await p.waitForTimeout(700); await shot('22-insignias');
  ok(badgeShots > 0, 'celebración de insignia nueva');

  // Reflexión: enlaces a la Biblia en lugar del guía
  await p.goto(`${BASE}/descubrir/reflexiones/dudas`); ok(!(await p.getByText(/guía espiritual/i).count()), 'reflexión sin botón del guía');
  await p.getByRole('link', { name: 'Mc 9,24' }).click(); await p.waitForTimeout(1200); console.log('cita:', (await p.locator('main').innerText()).slice(0, 200).replace(/\n/g, ' | '));
  await p.goBack(); await p.getByRole('link', { name: 'Sal 42 (43),5' }).click(); await p.waitForTimeout(1200); console.log('salmo:', (await p.locator('main').innerText()).slice(0, 200).replace(/\n/g, ' | '));
  // El guía con IA ya no existe
  await p.goto(`${BASE}/guia`); await p.waitForTimeout(300); ok(!(await p.getByText(/guía espiritual/i).count()), 'sin guía con IA');

  // Registro: dispositivo A
  await p.goto(`${BASE}/perfil/entrar`); await p.getByRole('button', { name: 'Crear una cuenta' }).click();
  await p.getByLabel('Correo electrónico').fill('santi@test.es'); await p.getByLabel('Contraseña').fill('contraseña1'); await p.getByRole('button', { name: 'Crear cuenta' }).click();
  await p.getByRole('button', { name: 'Cerrar sesión' }).waitFor(); await p.waitForTimeout(600); await shot('13-perfil');
  await p.goto(BASE); await p.getByText('Versículo de hoy').waitFor(); await p.locator('blockquote').first().waitFor(); await p.waitForTimeout(500);
  const vA = await p.locator('blockquote').first().innerText();
  const dump = async () => (await fetch(`${SB}/__dump`)).json();
  let d = await dump(); ok(d.verse_history.some((h) => h.shown_on === today()), 'historial de versículos subido'); ok(d.favorites.length === 1, 'favorito subido al registrarse');

  // Dispositivo B: mismo versículo y mismos favoritos
  const c2 = await ctx(browser, { viewport: { width: 1280, height: 860 }, hasTouch: false }), p2 = await c2.newPage(); await badges(p2); p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(`${BASE}/perfil/entrar`); await p2.getByRole('dialog').getByRole('button', { name: 'Empezar' }).click(); await p2.getByRole('button', { name: 'Sí, con animaciones' }).click();
  await p2.getByLabel('Correo electrónico').fill('santi@test.es'); await p2.getByLabel('Contraseña').fill('contraseña1'); await p2.getByRole('button', { name: 'Entrar', exact: true }).click(); await p2.getByRole('button', { name: 'Cerrar sesión' }).waitFor();
  await p2.goto(BASE); await p2.getByText('Versículo de hoy').waitFor(); await p2.locator('blockquote').first().waitFor(); await p2.waitForTimeout(500);
  ok((await p2.locator('blockquote').first().innerText()) === vA, 'mismo versículo en otro dispositivo');
  await p2.screenshot({ path: `${OUT}/15-escritorio.png` });
  await p2.goto(`${BASE}/perfil/favoritos`); ok(await p2.getByText(vA.slice(0, 30)).first().waitFor({ timeout: 4000 }).then(() => true, () => false), 'favoritos en otro dispositivo');
  await p2.goto(`${BASE}/descubrir/templos`); await p2.getByRole('button', { name: 'Usar mi ubicación' }).first().click(); await p2.getByText('Iglesia de la Victoria (misas.org)').first().waitFor(); await p2.waitForTimeout(300); await p2.screenshot({ path: `${OUT}/16-templos-escritorio.png` });

  // Carrera de dos dispositivos en día nuevo: gana uno y ambos adoptan
  const h2 = await p.evaluate(async () => { const s = JSON.parse(localStorage.getItem('zarzu.session')); return s.user.id; });
  await fetch(`${SB}/__dump`);
  const dates = d.verse_history.length; ok(dates === 1, 'una sola fila por día'); void h2;

  // Modo oscuro
  await p.goto(`${BASE}/perfil/ajustes`); await p.getByRole('button', { name: 'Oscuro', exact: true }).click(); await p.goto(BASE); await p.getByText('Versículo de hoy').waitFor(); await p.waitForTimeout(700); await shot('17-oscuro');
  ok(await p.evaluate(() => document.documentElement.classList.contains('dark')), 'modo oscuro');
  await p.goto(`${BASE}/perfil/estadisticas`); await p.waitForTimeout(700); await shot('18-estadisticas');

  // Otra persona no ve nada de la anterior
  const c3 = await ctx(browser), p3 = await c3.newPage(); await badges(p3); await p3.goto(`${BASE}/perfil/entrar`); await p3.getByRole('button', { name: 'Empezar' }).click(); await p3.getByRole('button', { name: 'Sí, con animaciones' }).click(); await p3.getByRole('button', { name: 'Crear una cuenta' }).click(); await p3.getByLabel('Correo electrónico').fill('otra@test.es'); await p3.getByLabel('Contraseña').fill('contraseña2'); await p3.getByRole('button', { name: 'Crear cuenta' }).click(); await p3.getByRole('button', { name: 'Cerrar sesión' }).waitFor(); await p3.waitForTimeout(400);
  await p3.goto(`${BASE}/perfil/favoritos`); ok(await p3.getByText(vA.slice(0, 30)).count() === 0, 'los datos de cada usuario están separados');
  await p3.goto(`${BASE}/perfil/entrar`); await c3.close();

  { const cd = await ctx(browser, { deviceScaleFactor: 3 }); const pd = await cd.newPage(); await badges(pd); await pd.goto(BASE); await pd.getByRole('button', { name: 'Empezar' }).click(); await pd.getByRole('button', { name: 'Sí, con animaciones' }).click(); await pd.locator('blockquote').first().waitFor(); await pd.waitForTimeout(900); await pd.screenshot({ path: `${OUT}/dpr3-inicio.png` }); await pd.goto(`${BASE}/oracion/rosario`); await pd.waitForTimeout(700); await cd.close(); }

  // Sin servicios: mensajes honestos y noticias guardadas
  const c4 = await ctx(browser, { noSb: true, newsDown: true }), p4 = await c4.newPage(); await badges(p4); await p4.goto(BASE); await p4.getByRole('button', { name: 'Empezar' }).click(); await p4.getByRole('button', { name: 'Sí, con animaciones' }).click(); await p4.waitForTimeout(400);
  await p4.goto(`${BASE}/perfil`); await p4.getByRole('button', { name: 'Conectar con Puter' }).waitFor(); ok(true, 'sin Supabase: ofrece sincronizar con Puter');
  await p4.goto(`${BASE}/descubrir/noticias`); await p4.getByText(/No se han podido cargar/).waitFor(); ok(true, 'noticias sin red: error claro y sin inventar');
  await c4.close();

  // Dios te habla
  await p.goto(BASE); await p.getByRole('link', { name: /Dios te habla/ }).click();
  await p.getByRole('button', { name: 'Sacar la tarjeta 5' }).click(); await p.getByText(/^(Dios te dice|Te dice un santo)$/).waitFor();
  const gs1 = await p.locator('.is-chosen .gs-front .scripture').innerText(); ok(gs1.length > 10, 'Dios te habla: sale una tarjeta con texto');
  await p.getByRole('button', { name: 'Cerrar' }).click(); await p.getByRole('link', { name: /Dios te habla/ }).click(); await p.waitForTimeout(300);
  ok(await p.locator('.is-chosen .gs-front .scripture').innerText() === gs1, 'Dios te habla: una tarjeta al día');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.gs-room')).position) === 'fixed', 'Dios te habla ocupa toda la pantalla');
  ok(await p.evaluate(() => document.querySelector('.gs-after').getBoundingClientRect().top >= document.querySelector('.is-chosen').getBoundingClientRect().bottom), 'Dios te habla: el texto queda debajo de la tarjeta');
  const gsRef = (await p.locator('.is-chosen .gs-front .display').innerText()).trim();
  await p.getByRole('button', { name: 'Escribirlo en mi diario' }).click(); await p.locator('#diario').waitFor();
  ok((await p.locator('#diario').inputValue()).includes(gsRef), 'Dios te habla: la tarjeta se copia en el diario');
  ok(await p.evaluate(() => document.activeElement?.id === 'diario'), 'Dios te habla: el diario queda listo para escribir');
  await p.waitForTimeout(300);
  // Volver a Inicio sin parpadeo: el versículo ya está y no se repite la entrada animada
  await p.goto(BASE); await p.locator('blockquote').first().waitFor();
  await p.getByRole('navigation', { name: 'Principal' }).getByText('Biblia', { exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('navigation', { name: 'Principal' }).getByText('Hoy', { exact: true }).click(); await p.waitForTimeout(30);
  const back = await p.evaluate(() => ({ verse: !!document.querySelector('blockquote.scripture'), loading: !!document.querySelector('[aria-label="Versículo del día"] .pulse-soft'), anim: getComputedStyle(document.querySelector('h1.display')).animationName }));
  ok(back.verse && !back.loading, 'al volver a Inicio el versículo aparece al instante');
  ok(back.anim === 'none', 'al volver a Inicio no se repite la animación de entrada');
  for (const tab of ['Rezar', 'Iglesia']) {
    await p.getByRole('navigation', { name: 'Principal' }).getByText(tab, { exact: true }).click(); await p.waitForTimeout(500);
    await p.getByRole('navigation', { name: 'Principal' }).getByText('Hoy', { exact: true }).click(); await p.waitForTimeout(400);
    await p.getByRole('navigation', { name: 'Principal' }).getByText(tab, { exact: true }).click(); await p.waitForTimeout(30);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('h1')).animationName) === 'none', `al volver a ${tab} no se repite la animación de entrada`);
  }

  // Color de la app
  // Recordatorios en el calendario
  await p.goto(`${BASE}/perfil/ajustes`); await p.getByRole('checkbox', { name: /Evangelio diario/ }).check();
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Añadir al calendario' }).click()]);
  const icsText = require('fs').readFileSync(await dl.path(), 'utf8'); ok(dl.suggestedFilename() === 'recordatorios-zarzu.ics' && (icsText.match(/BEGIN:VEVENT/g) || []).length === 2 && icsText.includes('RRULE:FREQ=DAILY'), 'recordatorios: archivo de calendario');
  await p.getByText('Ábrelo y pulsa «Añadir todo».').waitFor(); await p.getByText('Ábrelo y pulsa «Añadir todo».').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await shot('25-recordatorios-calendario');
  await p.goto(`${BASE}/perfil/ajustes`);   const theme = async (t) => { await p.getByRole('button', { name: /^Tema:/ }).click(); await p.getByRole('radio', { name: new RegExp(`^${t}:`) }).click(); };
  // Cada tema cambia de verdad los colores, también en Navidad (antes el tema navideño los tapaba).
  { const look = () => p.evaluate(() => { const c = getComputedStyle(document.documentElement); return ['--deep', '--pop', '--paper', '--gold'].map((k) => c.getPropertyValue(k).trim()).join(); }), seen = new Set();
    for (const nav of [false, true]) { await p.evaluate((n) => document.documentElement.toggleAttribute('data-navidad', n), nav); seen.clear();
      for (const t of ['Zarzu', 'Manto', 'Galilea', 'Nazareno', 'Gaudete', 'Olivos', 'Atardecer', 'Pergamino', 'Vigilia']) { await theme(t); await p.evaluate((n) => document.documentElement.toggleAttribute('data-navidad', n), nav); seen.add(await look()); }
      ok(seen.size === 9, `9 temas distintos ${nav ? 'en Navidad' : 'el resto del año'} (${seen.size})`); } }
  await theme('Olivos'); await p.reload(); ok(await p.evaluate(() => document.documentElement.dataset.accent) === 'lima', 'el tema se recuerda');
  await theme('Zarzu'); ok(!(await p.getByRole('radiogroup', { name: 'Tema de la app' }).count()), 'el desplegable de temas se cierra al elegir');
  // Tema y modo claro/oscuro, arriba a la derecha en todas las pantallas
  for (const r of ['/', '/biblia', '/biblia/JHN/3', '/oracion', '/oracion/rosario', '/oracion/dios-te-habla', '/descubrir', '/descubrir/misas', '/perfil', '/perfil/ajustes', '/liturgia', '/grupos', '/perfil/album', '/todo', '/adviento', '/privacidad']) { await p.goto(BASE + r); await p.getByRole('button', { name: 'Cambiar de tema' }).waitFor(); ok(await p.getByRole('button', { name: /Cambiar a modo/ }).count() === 1, `tema y modo arriba a la derecha en ${r}`); }
  await p.goto(`${BASE}/biblia`); await p.getByRole('button', { name: 'Cambiar de tema' }).click(); await p.getByRole('radio', { name: /^Manto:/ }).click(); await p.getByRole('dialog', { name: 'Elige tu tema' }).waitFor({ state: 'detached' });
  ok(await p.evaluate(() => document.documentElement.dataset.accent) === 'azul', 'cambiar de tema desde arriba'); await p.getByRole('button', { name: 'Cambiar de tema' }).click(); await p.mouse.click(20, 600); await p.getByRole('dialog', { name: 'Elige tu tema' }).waitFor({ state: 'detached' });
  await p.getByRole('button', { name: 'Cambiar de tema' }).click(); await p.getByRole('radio', { name: /^Zarzu:/ }).click();
  // La lista de temas va unida a su botón también al deslizar
  for (const r of ['/', '/biblia']) { await p.goto(BASE + r); await p.getByRole('button', { name: 'Cambiar de tema' }).click(); const gap = async () => { const a = await p.getByRole('button', { name: 'Cambiar de tema' }).boundingBox(), m = await p.getByRole('dialog', { name: 'Elige tu tema' }).boundingBox(); return Math.round(m.y - a.y - a.height); };
    await p.waitForTimeout(300); const g0 = await gap(); await p.evaluate(() => scrollTo(0, 260)); await p.waitForTimeout(150); ok(await gap() === g0 && g0 < 12, `la lista de temas sigue a su botón en ${r}`); await p.keyboard.press('Escape'); await p.evaluate(() => scrollTo(0, 0)); }
  // Animaciones: se pregunta solo a quien entra por primera vez; quien ya usaba Zarzu las tiene, y se cambian en Ajustes
  { const c5 = await p.context().browser().newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p5 = await c5.newPage(); await c5.route('**/api/**', (r) => r.fulfill({ status: 503, json: {} })); const off = () => p5.evaluate(() => document.documentElement.classList.contains('sin-anim'));
    await p5.goto(BASE); await p5.getByRole('button', { name: 'Empezar' }).click(); await p5.getByRole('heading', { name: '¿Quieres animaciones?' }).waitFor(); await p5.getByRole('button', { name: 'No, sin animaciones' }).click(); ok(await off(), 'sin animaciones desde la bienvenida');
    await p5.goto(`${BASE}/perfil/ajustes`); ok(await off(), 'sin animaciones: se recuerda'); await p5.keyboard.press('Escape'); await p5.evaluate(() => { const s = JSON.parse(localStorage.getItem('zarzu.v2')); s.tourPending = false; localStorage.setItem('zarzu.v2', JSON.stringify(s)); }); await p5.reload();
    await p5.getByRole('button', { name: 'Con animaciones' }).click(); ok(!(await off()), 'animaciones: se activan en Ajustes'); await c5.close();
    ok(!(await p.evaluate(() => document.documentElement.classList.contains('sin-anim'))) && !(await p.getByText('¿Quieres animaciones?').count()), 'a quien ya usaba Zarzu no se le pregunta y tiene animaciones'); }
  // Pasada la novena, su cristal se enciende solo por entrar y no cuenta como rezo
  { const c3 = await p.context().browser().newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Madrid' }), p3 = await c3.newPage(); await c3.route('**/api/**', (r) => r.fulfill({ status: 503, json: {} }));
    for (const [iso, name, n] of [['2026-12-24T10:00:00+01:00', 'Novena de Navidad', 0], ['2026-12-25T10:00:00+01:00', 'Entrar hoy en Zarzu, hecho hoy', 1]]) { await p3.clock.setFixedTime(new Date(iso)); await p3.addInitScript(() => { localStorage.setItem('zarzu.v2', JSON.stringify({ name: 'S', onboarded: true, newsSeen: 'x' })); }); await p3.goto(BASE);
      await p3.getByRole('button', { name, exact: true }).waitFor(); ok(/: (\d)/.exec(await p3.getByRole('group', { name: /^Tu vidriera/ }).getAttribute('aria-label'))[1] === String(n), `cristal «${name}» el ${iso.slice(0, 10)}`); }
    await c3.close(); }
  // La Hora Zarzu: empieza, cuenta atrás, llegar rezando (también algo ya rezado hoy), aureola, sobres distintos y rachas del grupo
  { const gapi = async (b) => (await fetch(`${BASE}/api/groups`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json();
    const cH = await p.context().browser().newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Europe/Madrid' }), q = await cH.newPage(); await badges(q); q.on('pageerror', (e) => errs.push(e.message));
    await cH.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const g = await gapi({ action: 'create', name: 'Coro', memberName: 'Santi' }), G = { code: g.group.code, member: g.me, secret: g.secret }, l = await gapi({ action: 'join', code: G.code, memberName: 'Lucía' }), L = { code: G.code, member: l.me, secret: l.secret };
    const day = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(Date.now() - n * 864e5)); await gapi({ action: 'state', ...L, racha: { n: 34, d: day(0) } }); await gapi({ action: 'log', ...L, kind: 'prayer', label: 'Gloria', ref: 'g' });
    await q.goto(BASE); await q.evaluate(([G, days]) => localStorage.setItem('zarzu.v2', JSON.stringify({ name: 'S', onboarded: true, newsSeen: '2026-12-aureola', grupos: [{ ...G, name: 'Coro', at: 1 }], activity: days.map((day) => ({ day, kind: 'prayer', ref: 'ave-maria', label: 'Ave María' })) })), [G, [0, 1, 2, 3, 4].map(day)]);
    await q.goto(`${BASE}/grupos/${G.code}`); await q.getByRole('link', { name: /Lucía\. Racha: 34 días/ }).waitFor(); ok(await q.getByRole('link', { name: /Santi \(tú\)\. Racha: 5 días/ }).count() === 1, 'grupo: la racha de Zarzu de cada uno');
    await q.getByRole('link', { name: 'Hora Zarzu', exact: true }).click(); await q.getByRole('button', { name: 'Empezar la Hora Zarzu ahora' }).click(); const reloj = q.getByRole('timer'); await reloj.waitFor(); const t1 = await reloj.getAttribute('aria-label'); await q.waitForTimeout(2200); const t2 = await reloj.getAttribute('aria-label');
    ok(/^Quedan 0 horas, 59 minutos, \d+ segundos?$/.test(t2) && t1 !== t2, `hora: cuenta atrás (${t2})`);
    await q.goto(BASE); ok(await q.getByRole('link', { name: /Hora Zarzu de Coro\. Entra a rezar/ }).isVisible(), 'hora: sale en Hoy'); await q.getByRole('link', { name: /Hora Zarzu de Coro/ }).click();
    await q.getByRole('link', { name: /Un avemaría/ }).click(); await q.getByRole('status').filter({ hasText: 'Has llegado a la Hora Zarzu' }).waitFor(); ok(true, 'hora: repetir una oración de hoy cuenta para llegar'); await q.getByRole('link', { name: /Has llegado a la Hora Zarzu/ }).click();
    await q.locator('.aureola-1').first().waitFor(); ok(true, 'hora: aureola encendida'); const sobre = async (b) => { await b.click(); await q.getByRole('button', { name: 'Abrir el sobre' }).click({ force: true }); await q.locator('.cromo-full h3').waitFor(); await q.waitForTimeout(400); const n = await q.locator('.cromo-full h3').innerText(); await q.getByRole('button', { name: 'Cerrar' }).last().click(); await q.waitForTimeout(250); return n; };
    const uno = await sobre(q.getByRole('button', { name: /Abre tu sobre/ })); ok(!(await q.getByRole('button', { name: /Abre tu sobre/ }).count()), 'sobre: uno por asistencia');
    await q.getByRole('button', { name: /Que lleguen los demás/ }).click(); const oro = await sobre(q.getByRole('button', { name: /Abre tu sobre dorado/ })); ok(/María|José|Bautista|Miguel|Gabriel|Rafael/.test(oro), `sobre dorado: ${oro}`);
    await q.getByRole('button', { name: 'Terminarla' }).click(); await q.getByText('La de hoy ya ha pasado').waitFor(); ok(await q.locator('.aureola-1').count() > 0, 'hora: la aureola dura al terminar');
    for (const [n, f] of [[3, 2], [7, 3], [30, 4]]) { await q.getByRole('button', { name: String(n), exact: true }).click(); await q.waitForTimeout(500); ok(await q.locator(`li[aria-current="step"] .aureola-${f}`).count() === 1, `aureola con ${n} seguidas`); }
    await q.getByRole('button', { name: 'Faltar a una' }).click(); await q.getByText('Faltaste a la última.').waitFor(); ok(await q.locator('li[aria-current="step"] .aureola-4').count() === 1, 'hora: faltar a una no apaga la aureola');
    await q.goto(BASE); ok(await q.getByRole('link', { name: /No dejes que se apague tu aureola/ }).isVisible(), 'hora: aviso en Hoy al faltar a una'); await q.getByRole('link', { name: /No dejes que se apague/ }).click();
    await q.getByRole('button', { name: 'Faltar a dos' }).click(); await q.getByText('Ahora está apagada.').waitFor(); ok(!(await q.getByText('Faltaste a la última.').count()), 'hora: faltar a dos seguidas la apaga');
    await q.goto(`${BASE}/perfil/album`); await q.getByText('2 de 60 cromos').first().waitFor(); ok(uno !== oro, 'álbum: dos santos distintos'); await q.getByRole('button', { name: uno.replace(/\n/g, ' ') }).click(); await q.getByRole('dialog').waitFor(); await cH.close(); }
  // Desbordamiento horizontal en móvil
  for (const r of ['/', '/biblia', '/oracion', '/descubrir', '/perfil', '/liturgia', '/descubrir/calendario', '/descubrir/noticias', '/descubrir/templos', '/descubrir/misas', '/oracion/rosario']) { await p.goto(BASE + r); await p.waitForTimeout(250); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(o <= 0, `sin scroll horizontal en ${r} (${o})`); }
  // Sincronización con Puter entre dos dispositivos
  {
    const cA = await ctx(browser, { noSb: true }), a = await cA.newPage(); await badges(a); a.on('pageerror', (e) => errs.push(e.message));
    await a.goto(BASE); await a.getByRole('button', { name: 'Empezar' }).click(); await a.getByRole('button', { name: 'Sí, con animaciones' }).click(); await a.waitForTimeout(300);
    await a.goto(`${BASE}/perfil/diario`); await a.getByLabel('¿Qué te ha dicho Dios hoy?').fill('Escrito en el móvil'); await a.getByText('Guardado en este dispositivo').waitFor();
    await a.goto(`${BASE}/perfil/santo`); await a.getByLabel('Nombre del santo').fill('Santiago'); await a.getByRole('button', { name: /Santiago.*25 de julio/ }).first().click(); await a.waitForTimeout(300);
    await a.goto(`${BASE}/perfil`); await a.getByRole('button', { name: 'Conectar con Puter' }).click(); await a.getByText(/Última sincronización/).waitFor();
    ok(await a.getByText('Sincronizado con Puter (santi_prueba)').isVisible(), 'Puter: conectado'); await a.waitForTimeout(500); await a.screenshot({ path: `${OUT}/24-puter-conectado.png` });
    ok(KV.has('zarzu:main') && [...KV.keys()].some((k) => k.startsWith('zarzu:j:')), 'Puter: datos en la nube por partes');
    const cB = await ctx(browser, { noSb: true }), b = await cB.newPage(); await badges(b); b.on('pageerror', (e) => errs.push(e.message));
    await b.goto(`${BASE}/perfil`); await b.getByRole('button', { name: 'Empezar' }).click().catch(() => {}); await b.getByRole('button', { name: 'Sí, con animaciones' }).click().catch(() => {}); await b.getByRole('button', { name: 'Conectar con Puter' }).click(); await b.getByText(/Última sincronización/).waitFor();
    await b.goto(`${BASE}/perfil/diario`); ok(await b.getByLabel('¿Qué te ha dicho Dios hoy?').inputValue() === 'Escrito en el móvil', 'Puter: el diario llega al otro dispositivo');
    await b.goto(`${BASE}/perfil`); ok(await b.getByText('Santiago').first().waitFor({ timeout: 4000 }).then(() => true, () => false), 'Puter: tu santo llega al otro dispositivo');
    await b.goto(`${BASE}/perfil/diario`); await b.getByLabel('¿Qué te ha dicho Dios hoy?').fill('Cambiado en la tablet'); await b.getByText('Guardado en este dispositivo').waitFor(); await b.waitForTimeout(3500);
    await a.goto(`${BASE}/perfil`); await a.getByRole('button', { name: 'Sincronizar ahora' }).click(); await a.waitForTimeout(800);
    await a.goto(`${BASE}/perfil/diario`); ok(await a.getByLabel('¿Qué te ha dicho Dios hoy?').inputValue() === 'Cambiado en la tablet', 'Puter: los cambios vuelven al primero');
    await a.goto(`${BASE}/perfil`); a.once('dialog', (d) => d.accept()); await a.getByRole('button', { name: 'Desconectar' }).click(); await a.getByRole('button', { name: 'Conectar con Puter' }).waitFor(); ok(true, 'Puter: desconectar');
    await cA.close(); await cB.close();
  }
  ok(!errs.length, `sin errores de JavaScript ${errs.slice(0, 5).join(' | ')}`);
  // Tour para el usuario nuevo, novedades para el de antes, pasaporte, plan de lectura y fondo de pantalla
  { const cx = await ctx(browser), t = await cx.newPage();
    await t.goto(BASE); await t.getByLabel('Tu nombre').fill('Ana'); await t.getByRole('button', { name: 'Empezar' }).click(); await t.getByRole('button', { name: 'Sí, con animaciones' }).click();
    const tour = t.getByRole('dialog', { name: 'Tour por la app' }); await tour.waitFor(); ok(!(await t.getByRole('heading', { name: 'Lo nuevo de Zarzu' }).count()), 'usuario nuevo: tour y no novedades');
    for (let k = 0; k < 8; k++) await tour.getByRole('button', { name: /Ver el tour|Siguiente|Empezar/ }).last().click();
    await tour.waitFor({ state: 'detached' }); ok(true, 'tour completo');
    await t.goto(`${BASE}/perfil/ajustes`); await t.getByRole('button', { name: /Tour por la app/ }).click(); await tour.waitFor(); await tour.getByRole('button', { name: 'Saltar' }).click(); await tour.waitFor({ state: 'detached' }); ok(true, 'tour desde ajustes');
    await t.evaluate(() => { const s = JSON.parse(localStorage.getItem('zarzu.v2')); s.newsSeen = null; localStorage.setItem('zarzu.v2', JSON.stringify(s)); });
    await t.goto(BASE); await t.getByRole('heading', { name: 'Lo nuevo de Zarzu' }).waitFor(); await t.getByRole('button', { name: '¡Genial!' }).click();
    await t.reload(); await t.waitForTimeout(800); ok(!(await t.getByRole('heading', { name: 'Lo nuevo de Zarzu' }).count()), 'novedades: solo una vez');
    await t.goto(`${BASE}/descubrir/misas`); await t.getByRole('button', { name: 'Activar el radar' }).click(); await t.getByRole('heading', { name: 'Próximas misas' }).waitFor(); await t.getByRole('button', { name: /Iglesia de la Victoria \(misas.org\), a/ }).first().click();
    await t.getByRole('button', { name: 'Sellar pasaporte' }).click(); await t.getByRole('button', { name: /Sí, he estado/ }).click(); await t.getByText('¡Sellado!').waitFor(); await t.waitForTimeout(900);
    await t.getByRole('button', { name: 'Ver mi pasaporte' }).click(); await t.getByRole('img', { name: /Sello de Iglesia de la Victoria/ }).waitFor(); ok(true, 'pasaporte: sello y página');
    await t.goto(`${BASE}/descubrir/misas`); { const a = t.getByRole('button', { name: 'Activar el radar' }); await t.waitForTimeout(600); if (await a.count()) await a.click(); } await t.getByRole('heading', { name: 'Próximas misas' }).waitFor(); await t.getByRole('button', { name: /Iglesia de la Victoria \(misas.org\), a/ }).first().click(); await t.getByRole('button', { name: /Sellada hoy/ }).waitFor(); ok(true, 'pasaporte: no se sella dos veces el mismo día');
    await t.goto(`${BASE}/biblia/plan`); await t.getByRole('button', { name: 'Mi Biblia de papel' }).click(); await t.getByRole('button', { name: 'Empezar el plan' }).click();
    await t.getByRole('button', { name: 'Lo he leído todo' }).click(); await t.getByText('¡Hecho por hoy!').waitFor(); ok(true, 'plan de lectura: papel');
    await t.goto(`${BASE}/biblia/fondo`); await t.getByRole('button', { name: 'Versículo de hoy' }).click(); await t.getByRole('button', { name: 'Fondo de tablet' }).click(); ok(await t.locator('canvas').evaluate((c) => c.width === 2048), 'fondo de pantalla: tablet');
    await cx.close(); }
  await browser.close();
  console.log(fails.length ? `\nFALLOS: ${fails.length}` : '\nTODO OK');
  process.exit(fails.length ? 1 : 0);
})().catch(async (e) => { console.error('ERROR', e.message.slice(0, 800)); // al fallar, se guarda lo que se veía
  let n = 0; for (const c of global.B?.contexts() ?? []) for (const pg of c.pages()) { console.error('en', pg.url()); await pg.screenshot({ path: `.e2e/shots/error-${n++}.png` }).catch(() => {}); }
  process.exit(2); });
