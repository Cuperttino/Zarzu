// Página privada para quien lleva Zarzu: qué grupos hay, cuánta gente tienen y cuándo se usaron por última vez.
// No enseña códigos, nombres de personas ni intenciones. La clave va detrás de la almohadilla del enlace (no viaja en la dirección
// ni queda en registros) y aquí solo está su huella, de la que no se puede sacar.
import { createHash, timingSafeEqual } from 'node:crypto';
import { HttpError, json } from './http.js';
import { limit, resumenGrupos } from './groups.js';

const HUELLA = '6d6169971b8fb5b1ef1ca7447ee3aa7bdab560970876dec4d3432d8579bcdbd4';
let huella = HUELLA;
/** Solo para las pruebas. */
export const setHuellaForTests = (h: string) => { huella = h || HUELLA; };

export async function panelDatos(req: Request): Promise<Response> {
  await limit(req, 'panel', 60);
  const k = req.headers.get('x-clave') ?? '';
  if (!timingSafeEqual(createHash('sha256').update(k).digest(), Buffer.from(huella, 'hex'))) throw new HttpError(403, 'La clave no es correcta.', 'forbidden');
  return json({ grupos: await resumenGrupos() });
}
export const panelPagina = () => new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });

const HTML = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#640f20">
<title>Grupos de Zarzu</title><link rel="apple-touch-icon" href="/icons/icon-180.png">
<style>
@font-face{font-family:Onest;src:url(/fonts/Onest.woff2) format('woff2');font-weight:100 900;font-display:swap}
@font-face{font-family:Unbounded;src:url(/fonts/Unbounded.woff2) format('woff2');font-weight:200 900;font-display:swap}
:root{--paper:#fff;--ink:#2e0a13;--muted:#7d5e64;--line:#efe2e1;--deep:#640f20;--on:#fff4e4;--on2:#ecc2b8;--sol:#f7d36a;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--paper:#1d060c;--ink:#fdf0ee;--muted:#be9a9d;--line:#431822;--deep:#701427}}
*{box-sizing:border-box;margin:0}
body{background:var(--paper);color:var(--ink);font:16px/1.45 Onest,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
header{background:var(--deep);color:var(--on);padding:calc(env(safe-area-inset-top) + 28px) 20px 24px}
header>div,main{max-width:640px;margin:0 auto}
h1{font:600 26px/1.15 Unbounded,sans-serif;letter-spacing:-.02em}
#sum{margin-top:8px;color:var(--on2)}
main{padding:8px 20px calc(env(safe-area-inset-bottom) + 40px)}
ul{list-style:none;padding:0}
li{padding:16px 0;border-bottom:1px solid var(--line)}
h2{font-size:18px;font-weight:650;overflow-wrap:anywhere}
li p{color:var(--muted);margin-top:2px}
#msg{padding:28px 0 6px;color:var(--muted)}
button{margin-top:22px;min-height:48px;padding:0 22px;border:0;border-radius:14px;background:var(--sol);color:#2e0a13;font:600 16px Onest,sans-serif}
button:disabled{opacity:.6}
button:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
</style></head><body>
<header><div><h1>Grupos de Zarzu</h1><p id="sum" role="status">Cargando…</p></div></header>
<main><ul id="list"></ul><p id="msg" hidden></p><button id="again" type="button" hidden>Actualizar</button></main>
<script>
const el=(i)=>document.getElementById(i),dia=(t)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(new Date(t)),fecha=(t)=>new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',day:'numeric',month:'long',year:'numeric'}).format(new Date(t));
const hace=(t)=>{const n=Math.round((Date.parse(dia(Date.now()))-Date.parse(dia(t)))/864e5);return n<=0?'hoy':n===1?'ayer':n<31?'hace '+n+' días':'el '+fecha(t)};
const cuantos=(n,uno,mas)=>n+' '+(n===1?uno:mas);
async function carga(){
  el('again').disabled=true;el('msg').hidden=true;
  try{
    const r=await fetch('/api/panel',{method:'POST',headers:{'x-clave':location.hash.slice(1)}}),d=await r.json();
    if(!r.ok)throw new Error(r.status===403?'A este enlace le falta la clave o no es la correcta. Abre el enlace completo.':d.error);
    const g=d.grupos;el('sum').textContent=cuantos(g.length,'grupo','grupos')+', '+cuantos(g.reduce((a,x)=>a+x.miembros,0),'miembro','miembros')+' en total';
    el('list').replaceChildren(...g.map((x)=>{const li=document.createElement('li'),h=document.createElement('h2'),a=document.createElement('p'),b=document.createElement('p');h.textContent=x.nombre;a.textContent=cuantos(x.miembros,'miembro','miembros')+(x.ultima?'. Última oración: '+hace(x.ultima):'. Aún no ha rezado nadie');b.textContent='Creado el '+fecha(x.creado);li.append(h,a,b);return li}));
    if(!g.length){el('msg').textContent='Todavía no hay ningún grupo.';el('msg').hidden=false}
  }catch(e){el('sum').textContent='No se ha podido cargar';el('list').replaceChildren();el('msg').textContent=e.message||'Comprueba la conexión y vuelve a probar.';el('msg').hidden=false}
  el('again').hidden=false;el('again').disabled=false;
}
el('again').onclick=carga;addEventListener('hashchange',carga);carga();
</script></body></html>`;
