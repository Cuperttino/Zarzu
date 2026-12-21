// Adviento y Navidad: corona, novena de Navidad y felicitaciones.
// Lecturas: la Biblia de Zarzu (Straubinger), copiadas tal cual (sin las comillas de los diálogos); una prueba lo comprueba.
// Antífonas «Oh» (vísperas del 17 al 23 de diciembre): traducción propia del latín.
// Oraciones, reflexiones y propósitos: escritos para Zarzu. Conviene que un sacerdote los revise.

export interface Candle { week: 1 | 2 | 3 | 4; name: string; color: 'morado' | 'rosa'; reference: string; text: string; idea: string; prayer: string }

// Una tradición muy extendida en la catequesis da un sentido a cada vela.
export const CANDLES: Candle[] = [
  { week: 1, name: 'Esperanza', color: 'morado', reference: 'Isaías 7,14',
    text: 'Por tanto el Señor mismo os dará una señal: He aquí que la virgen concebirá y dará a luz un hijo, y le pondrá por nombre Emmanuel.',
    idea: 'Dios cumple sus promesas. El Adviento empieza esperando a Alguien que ya viene.',
    prayer: 'Señor Jesús, al encender esta primera vela te pedimos esperanza. Que esperemos tu venida con el corazón despierto. Ven, Señor Jesús.' },
  { week: 2, name: 'Paz', color: 'morado', reference: 'Isaías 9,6',
    text: 'Porque un Niño nos ha nacido, un Hijo nos ha sido dado, que lleva el imperio sobre sus hombros. Se llamará Maravilloso, Consejero, Dios poderoso, Padre de la eternidad, Príncipe de la paz.',
    idea: 'El que viene es el Príncipe de la paz. Preparar el camino es también hacer las paces.',
    prayer: 'Señor Jesús, al encender esta segunda vela te pedimos tu paz. Pon paz en nuestra casa, en nuestro corazón y en el mundo. Ven, Señor Jesús.' },
  { week: 3, name: 'Alegría', color: 'rosa', reference: 'Lucas 1,46-47',
    text: 'Y María dijo: Glorifica mi alma al Señor, y mi espíritu se goza en Dios mi Salvador…',
    idea: 'Es el domingo «Gaudete», de la alegría: por eso la vela es rosa. El Señor está cerca.',
    prayer: 'Señor Jesús, al encender esta tercera vela te pedimos la alegría de María. Que nuestra alegría hable de ti a los demás. Ven, Señor Jesús.' },
  { week: 4, name: 'Amor', color: 'morado', reference: 'Juan 1,14',
    text: 'Y el Verbo se hizo carne, y puso su morada entre nosotros —y nosotros vimos su gloria, gloria como del Unigénito del Padre— lleno de gracia y de verdad.',
    idea: 'Dios se hace uno de nosotros por amor. Ya casi es Navidad: hagamos sitio en casa y en el corazón.',
    prayer: 'Señor Jesús, al encender esta cuarta vela te pedimos amor. Que sepamos recibirte en los demás, sobre todo en quien más lo necesita. Ven, Señor Jesús.' },
];
export const CHRISTMAS_CANDLE = {
  name: 'Cristo', reference: 'Lucas 2,10-11',
  text: 'Díjoles el ángel: ¡No temáis! porque os anuncio una gran alegría que será para todo el pueblo: Hoy os ha nacido en la ciudad de David un Salvador, que es Cristo Señor.',
  idea: 'La vela blanca del centro es Cristo, luz del mundo. Ya ha nacido: ¡Feliz Navidad!',
  prayer: 'Señor Jesús, luz del mundo, gracias por venir a nosotros. Que tu luz llegue a todos los hogares esta Navidad. Amén.',
};

export interface NovenaDay { day: number; date: string; title: string; reference: string; text: string; antiphon?: { title: string; text: string }; reflection: string; purpose: string }

// Novena de Navidad: del 16 al 24 de diciembre.
export const NOVENA: NovenaDay[] = [
  { day: 1, date: '12-16', title: 'La promesa', reference: 'Isaías 7,14',
    text: 'Por tanto el Señor mismo os dará una señal: He aquí que la virgen concebirá y dará a luz un hijo, y le pondrá por nombre Emmanuel.',
    reflection: 'Siglos antes de Belén, Dios ya había prometido venir a estar con nosotros. Empezamos estos nueve días fiándonos de que Él cumple lo que promete.',
    purpose: 'Busca un sitio en casa para el Belén, o mira el que ya tienes, y reza allí un momento.' },
  { day: 2, date: '12-17', title: 'Luz en la oscuridad', reference: 'Isaías 9,2',
    text: 'El pueblo que andaba en tinieblas vio una gran luz; sobre los habitantes de la tierra de sombras de muerte resplandeció una luz.',
    antiphon: { title: 'Oh Sabiduría', text: 'Oh Sabiduría, que brotaste de los labios del Altísimo, que abarcas el universo de un extremo a otro y todo lo ordenas con firmeza y suavidad: ven a enseñarnos el camino de la prudencia.' },
    reflection: 'Todos tenemos rincones oscuros. Jesús no viene a juzgarlos desde lejos, sino a iluminarlos desde dentro.',
    purpose: 'Ofrece a Dios esa preocupación que llevas dentro y pídele luz para ella.' },
  { day: 3, date: '12-18', title: 'Un brote nuevo', reference: 'Isaías 11,1-2',
    text: 'Saldrá un retoño del tronco de Isaí, y de sus raíces brotará un renuevo. Descansará sobre él el Espíritu del Señor; espíritu de sabiduría e inteligencia, espíritu de consejo y de fortaleza, espíritu de conocimiento y temor del Señor.',
    antiphon: { title: 'Oh Adonai', text: 'Oh Adonai, Pastor de la casa de Israel, que te apareciste a Moisés en la llama de la zarza ardiente y en el Sinaí le diste tu ley: ven a librarnos con el poder de tu brazo.' },
    reflection: 'De un tronco que parecía muerto sale un brote. Dios sabe sacar vida nueva de lo que creíamos perdido.',
    purpose: 'Retoma algo bueno que habías dejado: una oración, una visita, una llamada.' },
  { day: 4, date: '12-19', title: 'Belén, la pequeña', reference: 'Miqueas 5,2',
    text: 'Pero tú, Belén de Efrata, pequeña (para figurar) entre los millares de Judá, de ti me saldrá el que ha de ser dominador de Israel, cuyos orígenes son desde los tiempos antiguos, desde los días de la eternidad.',
    antiphon: { title: 'Oh Renuevo de Jesé', text: 'Oh Renuevo del tronco de Jesé, que te alzas como estandarte de los pueblos, ante quien los reyes enmudecen y a quien invocan las naciones: ven a librarnos, no tardes más.' },
    reflection: 'Dios elige lo pequeño. No hace falta ser importante para que Él quiera nacer en tu vida.',
    purpose: 'Haz hoy un favor pequeño a alguien sin que se note.' },
  { day: 5, date: '12-20', title: 'El sí de María', reference: 'Lucas 1,30-31.38',
    text: 'No temas, María, porque has hallado gracia cerca de Dios. He aquí que vas a concebir en tu seno, y darás a luz un hijo, y le pondrás por nombre Jesús. Entonces María dijo: He aquí la esclava del Señor: Séame hecho según tu palabra.',
    antiphon: { title: 'Oh Llave de David', text: 'Oh Llave de David y cetro de la casa de Israel, que abres y nadie puede cerrar, cierras y nadie puede abrir: ven y saca de la prisión al cautivo que vive en tinieblas y en sombra de muerte.' },
    reflection: 'María no lo entendía todo, pero se fió. Su «sí» abrió la puerta a Dios.',
    purpose: 'Reza despacio un Ave María pensando en cada palabra.' },
  { day: 6, date: '12-21', title: 'María va a ver a Isabel', reference: 'Lucas 1,42-45',
    text: 'Y exclamó en alta voz y dijo: ¡Bendita tú entre las mujeres, y bendito el fruto de tu seno! ¿Y de dónde me viene, que la madre de mi Señor venga a mí? Pues, desde el mismo instante en que tu saludo sonó en mis oídos, el hijo saltó de gozo en mi seno. Y dichosa la que creyó, porque tendrá cumplimiento lo que se le dijo de parte del Señor.',
    antiphon: { title: 'Oh Sol que naces de lo alto', text: 'Oh Sol que naces de lo alto, resplandor de la luz eterna y sol de justicia: ven ahora a iluminar a los que viven en tinieblas y en sombra de muerte.' },
    reflection: 'María, recién llena de Dios, se pone en camino para ayudar. Quien lleva a Jesús dentro sale al encuentro de los demás.',
    purpose: 'Visita o llama a alguien mayor o que esté solo estos días.' },
  { day: 7, date: '12-22', title: 'El canto de María', reference: 'Lucas 1,46-49',
    text: 'Y María dijo: Glorifica mi alma al Señor, y mi espíritu se goza en Dios mi Salvador, porque ha mirado la pequeñez de su esclava. Y he aquí que desde ahora me felicitarán todas las generaciones; porque en mí obró grandezas el Poderoso. Santo es su nombre…',
    antiphon: { title: 'Oh Rey de las naciones', text: 'Oh Rey de las naciones y Deseado de los pueblos, piedra angular que de dos pueblos haces uno solo: ven y salva al hombre, que formaste del barro de la tierra.' },
    reflection: 'María canta las cosas grandes que Dios ha hecho en ella. Dar gracias nos abre los ojos para ver las que ha hecho en nosotros.',
    purpose: 'Escribe tres cosas por las que hoy das gracias a Dios.' },
  { day: 8, date: '12-23', title: 'José, el justo', reference: 'Mateo 1,20-21.24',
    text: 'José, hijo de David, no temas recibir a María tu esposa, porque su concepción es del Espíritu Santo. Dará a luz un hijo, y le pondrás por nombre Jesús (Salvador), porque Él salvará a su pueblo de sus pecados. Cuando despertó del sueño, hizo José como el ángel del Señor le había mandado, y recibió a su esposa.',
    antiphon: { title: 'Oh Emmanuel', text: 'Oh Emmanuel, Rey y Legislador nuestro, esperanza de las naciones y Salvador de los pueblos: ven a salvarnos, Señor Dios nuestro.' },
    reflection: 'José no dice ni una palabra en el Evangelio, pero hace lo que Dios le pide. Su silencio está lleno de confianza.',
    purpose: 'Si puedes, confiésate estos días para recibir a Jesús con el corazón limpio.' },
  { day: 9, date: '12-24', title: 'No había sitio', reference: 'Lucas 2,6-7',
    text: 'Ahora bien, mientras estaban allí, llegó para ella el tiempo de su alumbramiento. Y dio a luz a su hijo primogénito; y lo envolvió en pañales, y lo acostó en un pesebre, porque no había lugar para ellos en la hostería.',
    reflection: 'Esta noche Jesús nace en un pesebre porque no había sitio para Él. Que en nuestra casa y en nuestro corazón sí lo haya.',
    purpose: 'Bendice la mesa de Nochebuena y, si puedes, ve a la Misa del Gallo.' },
];

export const NOVENA_PRAYER = 'Señor Jesús, que por amor quisiste hacerte niño y nacer en Belén: prepara nuestro corazón para recibirte. Que, como María y José, sepamos esperarte, acogerte y llevarte a los demás. Ven, Señor Jesús, no tardes más. Amén.';

export interface CardVerse { id: string; reference: string; text: string }
// Versículos para las felicitaciones (Straubinger, palabra por palabra; «…» marca lo que se omite).
export const CARD_VERSES: CardVerse[] = [
  { id: 'lc2-11', reference: 'Lucas 2,11', text: 'Hoy os ha nacido en la ciudad de David un Salvador, que es Cristo Señor.' },
  { id: 'lc2-14', reference: 'Lucas 2,14', text: 'Gloria a Dios en las alturas, y en la tierra paz…' },
  { id: 'jn1-14', reference: 'Juan 1,14', text: 'Y el Verbo se hizo carne, y puso su morada entre nosotros…' },
  { id: 'is9-6', reference: 'Isaías 9,6', text: 'Un Niño nos ha nacido, un Hijo nos ha sido dado… Se llamará Maravilloso, Consejero, Dios poderoso, Padre de la eternidad, Príncipe de la paz.' },
  { id: 'mt1-23', reference: 'Mateo 1,23', text: 'La virgen concebirá y dará a luz un hijo, y le pondrán el nombre de Emmanuel, que se traduce: Dios con nosotros.' },
];
