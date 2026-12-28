// Artículo y foto de un santo en Wikipedia y Wikidata: para el santoral y para los cromos del álbum.
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export interface Wiki { title: string; extract: string; image: string | null; url: string }
/** Artículo exacto de Wikipedia para los santos con biografía (buscar «San José» trae iglesias y ciudades). */
export const WIKI_EXACT: Record<string, string[]> = {
  'Santos Miguel, Gabriel y Rafael': ['Miguel (arcángel)', 'Gabriel (arcángel)', 'Rafael (arcángel)'],
  'San José': ['José de Nazaret'], 'San Pedro': ['Simón Pedro'], 'San Pablo': ['Pablo de Tarso'], 'Santiago, apóstol': ['Santiago el Mayor'],
  'Santa María Magdalena': ['María Magdalena'], 'San Agustín': ['Agustín de Hipona'], 'Santa Mónica': ['Mónica de Hipona'], 'San Benito': ['Benito de Nursia'],
  'San Francisco de Asís': ['Francisco de Asís'], 'Santa Clara de Asís': ['Clara de Asís'], 'Santo Domingo de Guzmán': ['Domingo de Guzmán'],
  'Santo Tomás de Aquino': ['Tomás de Aquino'], 'Santa Catalina de Siena': ['Catalina de Siena'], 'San Ignacio de Loyola': ['Ignacio de Loyola'],
  'San Francisco Javier': ['Francisco Javier'], 'Santa Teresa de Jesús': ['Teresa de Jesús'], 'San Juan de la Cruz': ['Juan de la Cruz'],
  'San Juan de Ávila': ['Juan de Ávila'], 'San Juan de Dios': ['Juan de Dios'], 'Santa Teresa del Niño Jesús': ['Teresa de Lisieux'],
  'San Juan Bosco': ['Juan Bosco'], 'San Juan María Vianney': ['Juan María Vianney'], 'San Maximiliano María Kolbe': ['Maximiliano Kolbe'],
  'Santa Teresa Benedicta de la Cruz': ['Edith Stein'], 'Santa Teresa de Calcuta': ['Teresa de Calcuta'], 'San Pío de Pietrelcina': ['Pío de Pietrelcina'],
  'San Juan Pablo II': ['Juan Pablo II'], 'San Josemaría Escrivá': ['Josemaría Escrivá de Balaguer'], 'Santa Faustina Kowalska': ['Faustina Kowalska'],
  'Santa Inés': ['Inés de Roma'], 'Santa Cecilia': ['Cecilia de Roma'], 'San Antonio de Padua': ['Antonio de Padua'], 'San Isidoro de Sevilla': ['Isidoro de Sevilla'],
  'San Isidro Labrador': ['Isidro Labrador'], 'San Fernando III de Castilla': ['Fernando III de Castilla'], 'San Óscar Romero': ['Óscar Arnulfo Romero'],
};
/** Palabras que indican que el artículo trata de un santo (y no de una ciudad, un futbolista o una calle con su nombre). */
const HOLY = /\b(sant[oa]|santoral|santidad|beat[oa]s?|beatifica\w*|arcangel(es)?|martir(es)?|obispo|papa|presbitero|sacerdote|religios[oa]|monje|monja|fraile|apostol(es)?|evangelista|virgen|canoniza\w*|venerad[oa]|iglesia catolica|doctor de la iglesia|ermitan[oa]|abad(esa)?|misioner[oa]|angel(es)?)\b/;
/** Artículos de edificios y lugares que llevan el nombre del santo: iglesias, catedrales, ciudades, calles… */
const PLACE_TITLE = /^(iglesia|catedral|basilica|parroquia|ermita|capilla|convento|monasterio|santuario|colegio|hospital|calle|plaza|puerta|puente|estacion|castillo|palacio|museo|municipio|provincia|isla|rio|cerro)\b/;
const PLACE_TEXT = /\b(templo|edificio|ciudad|localidad|municipio|pueblo|barrio|distrito|condado|provincia|capital|estado de|calle|plaza|isla|estacion|aeropuerto|habitantes|poblacion|equipo|club|pelicula|album|cancion)\b/;
/** «San José (California)», «San Agustín (Florida)»…: un paréntesis que no es de santo indica otra cosa con el mismo nombre. */
const OTHER_QUALIFIER = /\(([^)]+)\)/;
const SAINT_QUALIFIER = /^(santo|santa|san|arcangel|apostol|evangelista|papa|obispo|martir|religios[oa]|beat[oa]|profeta|personaje biblico|biblia)$/;
type WikiPage = { index?: number; title: string; extract?: string; thumbnail?: { source: string }; fullurl: string; missing?: string; pageprops?: { wikibase_item?: string } };
const isSaint = (x: WikiPage) => {
  const title = fold(x.title), head = fold(x.title + ' ' + (x.extract ?? '').slice(0, 400)), first = fold((x.extract ?? '').split(/(?<=\.)\s/)[0] ?? '');
  const q = OTHER_QUALIFIER.exec(title)?.[1]?.trim();
  if (q && !SAINT_QUALIFIER.test(q)) return false;
  return HOLY.test(head) && !PLACE_TITLE.test(title) && !PLACE_TEXT.test(first);
};
/** La foto oficial del santo en Wikidata (su retrato o una pintura); la «imagen principal» que elige Wikipedia
 *  a veces es una iglesia o un paisaje (en san José salía su basílica). */
async function wikidataImage(qid?: string): Promise<string | null> {
  if (!qid) return null;
  try {
    const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&origin=*&property=P18&entity=${qid}`);
    const file = (await r.json()).claims?.P18?.[0]?.mainsnak?.datavalue?.value as string | undefined;
    return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, '_'))}?width=720` : null;
  } catch { return null; }
}
const toWiki = async (p: WikiPage): Promise<Wiki> => ({ title: p.title, extract: p.extract!, image: (await wikidataImage(p.pageprops?.wikibase_item)) ?? p.thumbnail?.source ?? null, url: p.fullurl });
const API = 'https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=extracts|pageimages|info|pageprops&ppprop=wikibase_item&exintro=1&explaintext=1&exsentences=5&piprop=thumbnail&pithumbsize=720&inprop=url';
async function wikiPages(q: string): Promise<WikiPage[]> { const r = await fetch(`${API}&${q}`); if (!r.ok) throw new Error('wiki'); return Object.values((await r.json()).query?.pages ?? {}) as WikiPage[]; }
/** El artículo con ese título exacto, elegido a mano: se usa sin más comprobaciones (o null si no existe). */
export async function wikiExact(title: string): Promise<Wiki | null> {
  const p = (await wikiPages(`titles=${encodeURIComponent(title)}`)).find((x) => !('missing' in x) && x.extract);
  const t = fold(p?.title ?? ''), q = OTHER_QUALIFIER.exec(t)?.[1]?.trim();
  return p && !PLACE_TITLE.test(t) && !(q && !SAINT_QUALIFIER.test(q)) ? toWiki(p) : null;
}
export async function wikipedia(name: string): Promise<Wiki | null> {
  const group = / y /.test(name) && /^(santos|santas)\b/i.test(name);
  // «San Juan, apóstol» → «San Juan»; pero en «Santos Miguel, Gabriel y Rafael» la coma separa nombres y no se corta.
  const clean = group ? name.replace(/,/g, '') : name.replace(/,.*$/, '');
  const pages = await wikiPages(`generator=search&gsrlimit=6&gsrsearch=${encodeURIComponent(clean)}`);
  const words = fold(clean).split(/\s+/).filter((w) => w.length > 3 && !['santo', 'santa', 'santos', 'santas', 'beato', 'beata'].includes(w));
  const p = pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).find((x) => {
    if (!x.extract) return false;
    const head = fold(x.title + ' ' + x.extract.slice(0, 400));
    return words.length > 0 && words.every((w) => head.includes(w)) && isSaint(x);
  });
  return p ? toWiki(p) : null;
}
