// «Novedades de Zarzu»: cada vez que se publiquen funciones nuevas, se añade una entrada ARRIBA del todo con un id nuevo.
// Los usuarios que ya usaban la app la verán una vez al abrirla; los nuevos no (a ellos se les enseña el tour).
// Para publicar algo sin avisar, se deja la lista de esa entrada vacía.
export interface NewsItem { icon: string; title: string; text: string; to: string }
export interface Release { id: string; date: string; items: NewsItem[] }

export const RELEASES: Release[] = [
  // Publicado sin avisar. La entrada se queda vacía para que quien ya la vio no vuelva a ver la anterior.
  { id: '2026-12-aureola', date: '2026-12-30', items: [] },
  { id: '2026-12-hora', date: '2026-12-28', items: [
    { icon: 'candle', title: 'La Hora Zarzu', text: 'Una vez al día, a una hora sorpresa, tu grupo tiene 60 minutos para rezar. Activa los avisos para enterarte.', to: '/grupos' },
    { icon: 'sun', title: 'Tu aureola', text: 'Si llegas, tu avatar brilla. Con 3 seguidas tiene destellos, con 7 le salen rayos y con 30 se ilumina entera.', to: '/grupos' },
    { icon: 'saint', title: 'Álbum de santos', text: 'En cada Hora Zarzu abres un sobre con un santo distinto. Son 60, y seis de ellos solo salen en los sobres dorados.', to: '/perfil/album' },
    { icon: 'flame', title: 'Las rachas de tu grupo', text: 'En tu grupo ves los días seguidos que lleva cada uno en Zarzu.', to: '/grupos' },
  ] },
  { id: '2026-12-cristal', date: '2026-12-22', items: [
    { icon: 'sun', title: 'Vidrieras de cristal', text: 'La tuya y la de tu grupo son ahora de cristal transparente: se ven las luces de detrás y el brillo recorre los bordes.', to: '/' },
    { icon: 'play', title: 'Animaciones suaves', text: 'Las pantallas y los botones se mueven con más suavidad. Si tu móvil va lento, quítalas en Ajustes.', to: '/perfil/ajustes' },
  ] },
  { id: '2026-12-temas', date: '2026-12-22', items: [
    { icon: 'palette', title: 'Elige tu tema', text: 'Hay nueve para poner Zarzu a tu gusto. Toca la paleta, arriba a la derecha, en cualquier pantalla.', to: '/' },
  ] },
  { id: '2026-12-juntos', date: '2026-12-22', items: [
    { icon: 'users', title: 'La vidriera de tu grupo', text: 'Cada cosa que rezáis enciende un cristal con el color de quien reza. A ver si la completáis cada día.', to: '/grupos' },
    { icon: 'user', title: 'Ponte un avatar', text: 'Elige entre 20 dibujos y saldrás así en tus grupos, en vez de con tu inicial.', to: '/grupos' },
    { icon: 'hand', title: 'Pide oración', text: 'Escribe tu intención en el grupo y verás quién reza por ella. Con los avisos activados, te llega al momento.', to: '/grupos' },
    { icon: 'church', title: 'Voy a esta misa', text: 'Toca una hora en el radar y la tendrás en Hoy, con cómo llegar y un aviso para tu calendario.', to: '/descubrir/misas' },
  ] },
  { id: '2026-12-vidriera', date: '2026-12-21', items: [
    { icon: 'home', title: 'Zarzu estrena diseño', text: 'Una vidriera que se enciende con lo que rezas cada día. Tus datos, tu novena y tus grupos siguen igual.', to: '/' },
    { icon: 'search', title: 'Todo a mano', text: 'Toca «Todo», abajo a la derecha, y encuentra cualquier función, oración o santo.', to: '/todo' },
    { icon: 'compass', title: '¿Dónde está cada cosa?', text: 'Hoy, Rezar, Biblia, Iglesia y Yo: un color para cada apartado. El tour te lo enseña.', to: '/perfil/ajustes?tour=1' },
  ] },
  { id: '2026-12-mejoras', date: '2026-12-21', items: [
    { icon: 'book', title: 'Una Biblia más clara', text: 'Zarzu estrena la traducción católica de Straubinger, completa y con un lenguaje más cercano.', to: '/biblia' },
    { icon: 'flame', title: 'Más rápida y sin cortes', text: 'Abre antes, también con mala cobertura, y lo que rezas sin conexión se suma luego a tu grupo.', to: '/grupos' },
  ] },
  { id: '2026-12-avisos', date: '2026-12-16', items: [
    { icon: 'heart', title: 'Avisos cuando te animan', text: 'Actívalo en tu grupo y te llegará una notificación cuando un amigo te anime a rezar.', to: '/grupos' },
    { icon: 'user', title: 'Grupos en todos tus dispositivos', text: 'Con Puter conectado, tus grupos de oración están en el móvil y en la tablet.', to: '/grupos' },
  ] },
  { id: '2026-12-grupos', date: '2026-12-15', items: [
    { icon: 'user', title: 'Grupos de oración', text: 'Crea un grupo con tus amigos: lo que rezáis se va sumando y podéis animaros unos a otros.', to: '/grupos' },
    { icon: 'book', title: 'Lo que leen tus amigos', text: 'Toca a un amigo del grupo para ver lo último que ha leído de la Biblia y leerlo tú también.', to: '/grupos' },
  ] },
  { id: '2026-12-jovenes', date: '2026-12-15', items: [
    { icon: 'share', title: 'Versículo para tus historias', text: 'Sube el versículo de hoy a Instagram, TikTok o tu estado de WhatsApp.', to: '/biblia/fondo?formato=historia' },
    { icon: 'heart', title: 'Rezo por ti', text: 'Manda a un amigo una tarjeta para decirle que rezas por él.', to: '/oracion/rezo-por-ti' },
    { icon: 'headphones', title: 'Música católica', text: 'Hakuna, Trigo 13, Athenas y más, en Spotify, Apple Music y YouTube.', to: '/descubrir/musica' },
  ] },
  { id: '2026-12-pasaporte', date: '2026-12-11', items: [
    { icon: 'passport', title: 'Pasaporte de iglesias', text: 'Sella las iglesias en las que has estado y hojea tu pasaporte página a página.', to: '/perfil/pasaporte' },
    { icon: 'calendar', title: 'Leer la Biblia entera', text: 'Un plan de 6 meses a 3 años, con la Biblia de Zarzu o con tu Biblia de papel.', to: '/biblia/plan' },
    { icon: 'image', title: 'Fondo de pantalla', text: 'Un versículo del evangelio del domingo, o el que tú elijas, en tu pantalla de bloqueo.', to: '/biblia/fondo' },
    { icon: 'compass', title: 'Tour por la app', text: 'Un repaso rápido de todo lo que tiene Zarzu. Está en Ajustes siempre que quieras.', to: '/perfil/ajustes?tour=1' },
  ] },
];
export const LATEST = RELEASES[0].id;
/** Lo que se anuncia, de lo más nuevo a lo más antiguo. */
export const ANUNCIOS = RELEASES.filter((r) => r.items.length > 0);
/** Lo anunciado desde la última vez que entró (como mucho tres tandas), para que quien lleva días sin abrir la app no se pierda nada. */
export function porVer(seen: string | null): Release[] {
  const n = RELEASES.findIndex((r) => r.id === seen); return n < 0 ? ANUNCIOS.slice(0, 1) : RELEASES.slice(0, n).filter((r) => r.items.length > 0).slice(0, 3);
}
