// Compila la app: React + TypeScript con esbuild y Tailwind CSS v4 mediante su API.
import { build, transform } from 'esbuild';
import { compile } from 'tailwindcss';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const preview = process.argv.includes('--preview');
const out = preview ? (process.env.PREVIEW_DIR ?? 'dist-preview') : 'dist';
// En Vercel la dirección de la web se conoce sola: hace falta para que al compartir un enlace salga la imagen de Zarzu.
const SITE = (process.env.PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');
const require = createRequire(import.meta.url);
const hash = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(`${out}/assets`, { recursive: true });

// La app se parte en trozos (ver src/lib/lazy.ts); la vista previa va en un solo archivo.
const js = await build({
  entryPoints: { app: 'src/main.tsx' }, bundle: true, minify: true, write: false, format: 'esm', target: 'es2021', jsx: 'automatic', metafile: true,
  splitting: !preview, outdir: path.resolve(out, 'assets'), entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]',
  define: { __PREVIEW__: String(preview), 'process.env.NODE_ENV': '"production"' }, legalComments: 'none',
});
const entry = js.outputFiles.find((f) => path.basename(f.path).startsWith('app-') && f.text.length && Object.entries(js.metafile.outputs).some(([k, v]) => v.entryPoint === 'src/main.tsx' && path.basename(k) === path.basename(f.path)));
const jsText = entry.text, jsName = path.basename(entry.path);
// Trozos que el arranque necesita sí o sí: se piden a la vez que el principal, sin esperar a leerlo.
const firstImports = Object.entries(js.metafile.outputs).find(([k]) => path.basename(k) === jsName)[1].imports.filter((i) => i.kind === 'import-statement').map((i) => path.basename(i.path));

// Tailwind recibe los candidatos encontrados en el código fuente.
const tailwindDir = path.dirname(require.resolve('tailwindcss/package.json'));
const compiler = await compile(fs.readFileSync('src/styles.css', 'utf8'), {
  base: 'src',
  loadStylesheet: async (id, base) => {
    const file = id === 'tailwindcss' ? path.join(tailwindDir, 'index.css') : id.startsWith('tailwindcss/') ? path.join(tailwindDir, id.slice(12)) : path.resolve(base, id);
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
  },
});
const candidates = new Set();
for (const f of walk('src').filter((x) => /\.tsx?$/.test(x))) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/[^\s"'`<>=;{}\\]+/g)) candidates.add(m[0]);
  // Las clases con «>», «=» o comillas dentro de corchetes ([&>div]:px-3, before:content-['«']) necesitan un corte más amplio.
  for (const m of src.matchAll(/[^\s"`;{}\\]*\[[^\s"`;{}\\]+\][^\s"`;{}\\]*/g)) candidates.add(m[0]);
}
let css = (await transform(compiler.build([...candidates]), { loader: 'css', minify: true })).code;
if (preview) css = css.replaceAll('/fonts/', 'fonts/');

const cssName = `app-${hash(css)}.css`;
for (const f of js.outputFiles) fs.writeFileSync(`${out}/assets/${path.basename(f.path)}`, f.contents);
fs.writeFileSync(`${out}/assets/${cssName}`, css);
fs.cpSync('public', out, { recursive: true });

// Colores desde el primer instante (oscuro, color elegido y Navidad), antes de que cargue la app: sin destello.
const BOOT = `(function(){var r=document.documentElement,h=r.dataset.theme,d=false,s={};try{s=JSON.parse(localStorage.getItem('zarzu.v2')||'{}').settings||{}}catch(e){}try{if(localStorage.getItem('zarzu.anim')==='off')r.classList.add('sin-anim')}catch(e){}if(s.theme==='dark')d=true;if(s.theme==='auto')d=h?h==='dark':matchMedia('(prefers-color-scheme: dark)').matches;if(d)r.classList.add('dark');r.dataset.accent=s.accent||'rosa';var n=new Date(),m=n.getMonth(),x=n.getDate();if(s.navidad!=='off'&&((m===11&&x>=8)||(m===0&&x<=6)))r.setAttribute('data-navidad','')})()`;
const title = 'Zarzu: tu fe católica, un rato cada día';
const desc = 'Evangelio y lecturas de cada día, versículos que no se repiten, rosario, santos, noticias de la Iglesia y templos cercanos.';
const prefix = preview ? '' : '/';
const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${preview ? 'Zarzu app católica' : title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#5f1221">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Zarzu">
<meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
${SITE ? `<meta property="og:url" content="${SITE}/"><meta property="og:image" content="${SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Zarzu. Tu fe, un rato cada día"><link rel="canonical" href="${SITE}/">` : ''}
<meta name="twitter:card" content="summary_large_image">
${preview ? '' : `<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icons/icon.svg?v=2" type="image/svg+xml"><link rel="apple-touch-icon" href="/icons/icon-180.png?v=2">`}
${preview ? `<style>${css}</style>` : `<link rel="preload" href="/fonts/Unbounded.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/Onest.woff2" as="font" type="font/woff2" crossorigin>${firstImports.map((f) => `<link rel="modulepreload" href="/assets/${f}">`).join('')}<link rel="stylesheet" href="${prefix}assets/${cssName}">`}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Zarzu', description: desc, applicationCategory: 'LifestyleApplication', inLanguage: 'es', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } })}</script>
<script>${BOOT}</script>
</head>
<body>
<div id="root"></div>
<noscript><main style="font-family:serif;padding:2rem;max-width:40rem;margin:auto"><h1>Zarzu</h1><p>${desc}</p><p>Activa JavaScript para usar la aplicación.</p></main></noscript>
${preview ? `<script type="module">${jsText.replaceAll('</script', '<\\/script')}</script>` : `<script type="module" src="${prefix}assets/${jsName}"></script>`}
</body>
</html>`;
fs.writeFileSync(`${out}/index.html`, html);

if (!preview) {
  const shell = ['/', ...js.outputFiles.map((f) => `/assets/${path.basename(f.path)}`), `/assets/${cssName}`, '/fonts/Unbounded.woff2', '/fonts/Onest.woff2', '/fonts/Literata.woff2', '/fonts/Literata-Italic.woff2', '/img/belen.webp', '/img/vidrio.webp', '/data/books.json', '/data/verses.json', '/icons/icon.svg', '/manifest.webmanifest'];
  fs.writeFileSync(`${out}/sw.js`, fs.readFileSync('src/sw.js', 'utf8').replace('__VERSION__', hash(js.outputFiles.map((f) => f.path).join() + css + html + fs.readFileSync('public/data/books.json') + fs.readFileSync('public/data/verses.json'))).replace('__SHELL__', JSON.stringify(shell)));
  const routes = ['', 'biblia', 'oracion', 'oracion/rosario', 'descubrir', 'descubrir/noticias', 'descubrir/templos', 'descubrir/misas', 'descubrir/calendario', 'descubrir/santos', 'liturgia', 'privacidad'];
  if (SITE) fs.writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((r) => `<url><loc>${SITE}/${r}</loc></url>`).join('')}</urlset>`);
  fs.writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);
}
if (preview) {
  // Vista previa publicable en claude.ai: un solo archivo con fuentes incrustadas y sin envoltura HTML.
  const font = (f) => `data:font/woff2;base64,${fs.readFileSync(`public/fonts/${f}`).toString('base64')}`;
  const inlineCss = ['Unbounded', 'Onest', 'Literata', 'Literata-Italic'].reduce((c, n) => c.replaceAll(`fonts/${n}.woff2`, font(`${n}.woff2`)), css);
  const body = `<title>Zarzu app católica</title>\n<meta name="description" content="${desc}">\n<style>${inlineCss}</style>\n<script>${BOOT}</script>\n<div id="root"></div>\n<script type="module">${jsText.replaceAll('</script', '<\\/script')}</script>\n`;
  fs.writeFileSync(`${out}/zarzu.html`, body);
}
console.log(`Compilado en ${out}: JS al abrir ${((jsText.length + firstImports.reduce((n, f) => n + js.outputFiles.find((x) => path.basename(x.path) === f).text.length, 0)) / 1024).toFixed(0)} KB (total ${(js.outputFiles.reduce((n, f) => n + f.text.length, 0) / 1024).toFixed(0)} KB en ${js.outputFiles.length} archivos), CSS ${(css.length / 1024).toFixed(0)} KB`);
