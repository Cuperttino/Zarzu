// Todo lo que se puede hacer en Zarzu, en un solo sitio: alimenta la pantalla «Todo» y su buscador.
// `words`: otras maneras de llamarlo, para encontrarlo aunque no se sepa su nombre.
import type { Area } from '../components/ui.tsx';
export interface Funcion { to: string; icon: string; title: string; words: string }
export const FUNCIONES: { area: Area; title: string; items: Funcion[] }[] = [
  { area: 'hoy', title: 'Hoy', items: [
    { to: '/?dia=1', icon: 'home', title: 'Tu día', words: 'empezar 5 pasos racha resumen mañana' },
    { to: '/liturgia', icon: 'book', title: 'Evangelio y lecturas', words: 'misa salmo primera lectura palabra comentario escuchar audio' },
    { to: '/oracion/dios-te-habla', icon: 'chat', title: 'Dios te habla', words: 'tarjeta carta mensaje azar' },
    { to: '/biblia/versiculos', icon: 'quotes', title: 'Versículos diarios', words: 'historial versiculo del dia anteriores' },
    { to: '/descubrir/calendario', icon: 'calendar', title: 'Calendario litúrgico', words: 'fiestas adviento cuaresma semana santa color domingo' },
  ] },
  { area: 'rezar', title: 'Rezar', items: [
    { to: '/oracion/rosario', icon: 'rosary', title: 'Rosario', words: 'misterios ave maria virgen cuentas gozosos dolorosos gloriosos luminosos' },
    { to: '/oracion/coronilla', icon: 'sacred', title: 'Coronilla', words: 'divina misericordia faustina' },
    { to: '/oracion', icon: 'pray', title: 'Oraciones', words: 'padre nuestro ave maria gloria credo salve angelus' },
    { to: '/oracion/examen', icon: 'candle', title: 'Examen de conciencia', words: 'confesion confesarse pecados perdon' },
    { to: '/grupos', icon: 'users', title: 'Grupos de oración', words: 'racha rachas amigos juntos animar codigo invitar vidriera avatar foto dibujo intenciones intencion pedir oracion rezad por' },
    { to: '/grupos', icon: 'candle', title: 'Hora Zarzu', words: 'hora sorpresa grupo vela cuenta atras aureola halo aviso notificacion' },
    { to: '/oracion/rezo-por-ti', icon: 'hand', title: 'Rezo por ti', words: 'whatsapp tarjeta enviar amigo' },
    { to: '/adviento/novena', icon: 'star', title: 'Novena de Navidad', words: 'nueve dias diciembre' },
    { to: '/adviento', icon: 'candle', title: 'Corona de Adviento', words: 'velas navidad belen antifonas' },
    { to: '/adviento/felicitar', icon: 'gift', title: 'Felicita la Navidad', words: 'felicitacion postal tarjeta navidad' },
  ] },
  { area: 'biblia', title: 'Biblia', items: [
    { to: '/biblia', icon: 'book', title: 'Leer la Biblia', words: 'libros antiguo nuevo testamento salmos evangelios' },
    { to: '/biblia/buscar', icon: 'search', title: 'Buscar en la Biblia', words: 'cita palabra frase versiculo' },
    { to: '/biblia/plan', icon: 'books', title: 'Leer la Biblia entera', words: 'plan lectura año meses' },
    { to: '/biblia/fondo', icon: 'image', title: 'Fondo de pantalla', words: 'wallpaper movil bloqueo versiculo imagen' },
    { to: '/biblia/fondo?formato=historia', icon: 'share', title: 'Versículo para historias', words: 'instagram tiktok whatsapp estado compartir' },
  ] },
  { area: 'iglesia', title: 'Iglesia', items: [
    { to: '/descubrir/misas', icon: 'target', title: 'Radar de misas', words: 'horario misa adoracion santisimo cerca parroquia voy a esta misa aviso como llegar' },
    { to: '/descubrir/templos', icon: 'map', title: 'Templos en el mapa', words: 'iglesias parroquias catedral ermita santuario cerca' },
    { to: '/perfil/pasaporte', icon: 'stamp', title: 'Pasaporte de iglesias', words: 'sellos sellar visitar' },
    { to: '/descubrir/santos', icon: 'saint', title: 'Santos', words: 'santo del dia santoral vida biografia' },
    { to: '/descubrir/noticias', icon: 'news', title: 'Noticias', words: 'papa vaticano diocesis hermandades cofradias' },
    { to: '/descubrir/musica', icon: 'music', title: 'Música católica', words: 'canciones hakuna spotify escuchar' },
    { to: '/descubrir/reflexiones', icon: 'plant', title: 'Reflexiones', words: 'temas ansiedad paz tristeza gratitud' },
    { to: '/descubrir/frases', icon: 'quotes', title: 'Frases de santos', words: 'citas' },
  ] },
  { area: 'yo', title: 'Yo', items: [
    { to: '/perfil/diario', icon: 'pen', title: 'Mi diario', words: 'escribir espiritual notas' },
    { to: '/perfil/favoritos', icon: 'heart', title: 'Favoritos', words: 'guardados' },
    { to: '/perfil/santo', icon: 'saint', title: 'Tu santo', words: 'onomastica felicidades' },
    { to: '/perfil/album', icon: 'saint', title: 'Álbum de santos', words: 'cromos sobre coleccion cartas estampas' },
    { to: '/perfil/insignias', icon: 'medal', title: 'Insignias', words: 'logros premios' },
    { to: '/perfil/estadisticas', icon: 'chart', title: 'Estadísticas', words: 'racha dias numeros' },
    { to: '/perfil/historial', icon: 'history', title: 'Historial', words: 'actividad rezado leido' },
    { to: '/perfil/ajustes', icon: 'gear', title: 'Ajustes y temas', words: 'animaciones movimiento lento color colores tema temas apariencia oscuro letra recordatorios avisos nombre tour datos tema' },
    { to: '/perfil/novedades', icon: 'star', title: 'Novedades', words: 'nuevo cambios' },
    { to: '/privacidad', icon: 'shield', title: 'Privacidad y fuentes', words: 'datos creditos' },
  ] },
];
