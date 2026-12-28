// Cromos del álbum de santos. Los textos son de elaboración propia. `wiki`: artículos donde buscar la foto (el primero que exista).
// Los ids se guardan en los álbumes de la gente: no se cambian ni se reutilizan.
export interface Cromo { id: string; name: string; when: string; feast: string; text: string; wiki?: string[] }
export interface Coleccion { id: string; title: string; icon: string; c: [string, string]; cards: Cromo[] }
const k = (id: string, name: string, when: string, feast: string, text: string, ...wiki: string[]): Cromo => ({ id, name, when, feast, text, ...(wiki.length ? { wiki } : {}) });

export const COLECCIONES: Coleccion[] = [
  { id: 'primeros', title: 'Los primeros', icon: 'users', c: ['#2f6f8f', '#123a55'], cards: [
    k('pedro', 'San Pedro', 'Siglo I', '29 de junio', 'Pescador de Galilea. Negó a Jesús tres veces, y tres veces le dijo después que lo quería. Fue el primer papa.'),
    k('pablo', 'San Pablo', 'Siglo I', '29 de junio', 'Perseguía a los cristianos hasta que Jesús se le apareció camino de Damasco. Llevó el Evangelio por medio mundo.'),
    k('andres', 'San Andrés', 'Siglo I', '30 de noviembre', 'Hermano de Pedro. En cuanto conoció a Jesús, fue corriendo a contárselo y lo llevó hasta él.', 'Andrés el Apóstol'),
    k('santiago', 'Santiago, apóstol', 'Siglo I', '25 de julio', 'Uno de los tres amigos más cercanos de Jesús y el primer apóstol mártir. Patrón de España.'),
    k('juan', 'San Juan, apóstol', 'Siglo I', '27 de diciembre', 'El más joven de los apóstoles, según la tradición. Se quedó al pie de la cruz, y Jesús le confió a su Madre.', 'Juan el Apóstol', 'Juan el Evangelista'),
    k('mateo', 'San Mateo', 'Siglo I', '21 de septiembre', 'Cobraba impuestos y nadie lo quería. Jesús le dijo «Sígueme», y él se levantó y lo siguió.', 'Mateo el Apóstol', 'Mateo el Evangelista'),
    k('tomas', 'Santo Tomás, apóstol', 'Siglo I', '3 de julio', 'No creyó hasta ver las llagas de Jesús resucitado. Entonces dijo: «¡Señor mío y Dios mío!».', 'Tomás el Apóstol'),
    k('magdalena', 'Santa María Magdalena', 'Siglo I', '22 de julio', 'Fue la primera en ver a Jesús resucitado y corrió a decírselo a los demás.'),
    k('marta', 'Santa Marta', 'Siglo I', '29 de julio', 'Abría su casa de Betania a Jesús. A ella le dijo: «Yo soy la resurrección y la vida».', 'Marta de Betania'),
  ] },
  { id: 'martires', title: 'Mártires', icon: 'flame', c: ['#b5303a', '#5c0f1f'], cards: [
    k('esteban', 'San Esteban', 'Siglo I', '26 de diciembre', 'El primer mártir. Mientras lo apedreaban, pidió perdón para los que lo mataban.', 'Esteban (mártir)', 'Esteban protomártir'),
    k('lorenzo', 'San Lorenzo', 'Murió en 258', '10 de agosto', 'Diácono de Roma. Cuando le exigieron los tesoros de la Iglesia, según la tradición, presentó a los pobres.', 'Lorenzo (mártir)', 'Lorenzo de Roma'),
    k('ines', 'Santa Inés', 'Siglos III-IV', '21 de enero', 'Una niña de Roma que prefirió morir antes que renunciar a Jesús. Se la pinta con un cordero.'),
    k('cecilia', 'Santa Cecilia', 'Siglo III', '22 de noviembre', 'Mártir romana. La tradición cuenta que cantaba a Dios en su corazón, y es la patrona de la música.'),
    k('lucia', 'Santa Lucía', 'Murió hacia el 304', '13 de diciembre', 'Joven de Siracusa, en Sicilia. Su nombre viene de «luz», y es patrona de la vista.', 'Lucía de Siracusa'),
    k('jorge', 'San Jorge', 'Siglos III-IV', '23 de abril', 'Soldado y mártir. La leyenda del dragón cuenta en imágenes cómo la fe vence al mal.', 'Jorge de Capadocia', 'San Jorge (mártir)'),
    k('kolbe', 'San Maximiliano Kolbe', '1894-1941', '14 de agosto', 'En Auschwitz se ofreció a morir en lugar de un padre de familia.', 'Maximiliano Kolbe'),
    k('edith', 'Santa Edith Stein', '1891-1942', '9 de agosto', 'Filósofa judía. Leyó la vida de santa Teresa, se bautizó y se hizo carmelita. Murió en Auschwitz.', 'Edith Stein'),
    k('romero', 'San Óscar Romero', '1917-1980', '24 de marzo', 'Arzobispo de San Salvador. Defendió a los pobres y lo mataron mientras celebraba la misa.'),
  ] },
  { id: 'jovenes', title: 'Santos jóvenes', icon: 'star', c: ['#e07a3a', '#8a3410'], cards: [
    k('acutis', 'San Carlo Acutis', '1991-2006', '12 de octubre', 'Vaqueros, zapatillas y ordenador. Hizo una web sobre milagros eucarísticos y murió con 15 años.', 'Carlo Acutis'),
    k('frassati', 'San Pier Giorgio Frassati', '1901-1925', '4 de julio', 'Montañero, bromista y amigo de los pobres de Turín. Murió con 24 años.', 'Pier Giorgio Frassati'),
    k('savio', 'Santo Domingo Savio', '1842-1857', '6 de mayo', 'Alumno de don Bosco. Quería ser santo estando siempre alegre. Murió con 14 años.', 'Domingo Savio'),
    k('pastorcitos', 'Santos Francisco y Jacinta', '1908-1920', '20 de febrero', 'Dos hermanos pastores que vieron a la Virgen en Fátima en 1917.', 'Francisco y Jacinta Marto', 'Jacinta Marto'),
    k('gonzaga', 'San Luis Gonzaga', '1568-1591', '21 de junio', 'Renunció a ser marqués para ser jesuita. Murió con 23 años por cuidar a enfermos de peste.', 'Luis Gonzaga', 'Luis de Gonzaga'),
    k('juana', 'Santa Juana de Arco', 'Hacia 1412-1431', '30 de mayo', 'Campesina francesa que se fio de Dios y guio a un ejército con 17 años.', 'Juana de Arco'),
    k('joselito', 'San José Sánchez del Río', '1913-1928', '10 de febrero', 'Mexicano, mártir con 14 años. No quiso renunciar a Cristo para salvar la vida.', 'José Sánchez del Río'),
    k('teresita', 'Santa Teresa del Niño Jesús', '1873-1897', '1 de octubre', 'Carmelita de Lisieux. Enseñó que se puede llegar a Dios haciendo con amor las cosas pequeñas.', 'Teresa de Lisieux'),
    k('bernardita', 'Santa Bernardita', '1844-1879', '16 de abril', 'Con 14 años vio a la Virgen en la gruta de Lourdes.', 'Bernadette Soubirous'),
  ] },
  { id: 'tierra', title: 'De nuestra tierra', icon: 'sun', c: ['#c2902c', '#6e4708'], cards: [
    k('teresa', 'Santa Teresa de Jesús', '1515-1582', '15 de octubre', 'De Ávila. Reformó el Carmelo, fundó conventos por toda España y enseñó que rezar es tratar con un amigo.'),
    k('juancruz', 'San Juan de la Cruz', '1542-1591', '14 de diciembre', 'Preso en Toledo por los suyos, escribió allí algunos de los poemas más bellos de nuestra lengua.'),
    k('ignacio', 'San Ignacio de Loyola', '1491-1556', '31 de julio', 'Soldado herido en Pamplona. Leyó vidas de santos en la cama y cambió la suya. Fundó los jesuitas.'),
    k('javier', 'San Francisco Javier', '1506-1552', '3 de diciembre', 'Navarro. Llevó el Evangelio hasta la India y Japón, y murió a las puertas de China.'),
    k('domingo', 'Santo Domingo de Guzmán', '1170-1221', '8 de agosto', 'De Caleruega, en Burgos. Vendió sus libros para dar de comer a los pobres y fundó los dominicos.'),
    k('isidro', 'San Isidro Labrador', 'Hacia 1080-1172', '15 de mayo', 'Labrador de Madrid. Se hizo santo trabajando el campo, rezando y compartiendo lo que tenía.'),
    k('isidoro', 'San Isidoro de Sevilla', 'Hacia 560-636', '26 de abril', 'Arzobispo de Sevilla. Reunió en un libro todo el saber de su tiempo.'),
    k('avila', 'San Juan de Ávila', 'Hacia 1500-1569', '10 de mayo', 'El apóstol de Andalucía. Oírlo predicar en Granada cambió la vida de san Juan de Dios.'),
    k('fernando', 'San Fernando', '1199-1252', '30 de mayo', 'Rey de Castilla y León, recordado por su fe y su justicia. Está enterrado en la catedral de Sevilla.', 'Fernando III de Castilla'),
  ] },
  { id: 'siempre', title: 'Los de siempre', icon: 'books', c: ['#4f7a45', '#1f3b22'], cards: [
    k('agustin', 'San Agustín', '354-430', '28 de agosto', 'Buscó la felicidad por todas partes hasta que encontró a Dios. Lo contó en sus Confesiones.'),
    k('monica', 'Santa Mónica', 'Hacia 331-387', '27 de agosto', 'La madre de san Agustín. Rezó años por él, sin rendirse, hasta verlo bautizado.'),
    k('jeronimo', 'San Jerónimo', 'Hacia 347-420', '30 de septiembre', 'Tradujo la Biblia al latín para que la gente pudiera leerla. Se retiró a vivir en Belén.', 'Jerónimo de Estridón'),
    k('benito', 'San Benito', 'Hacia 480-547', '11 de julio', 'Padre de los monjes de Occidente y patrón de Europa. Unió la oración y el trabajo.'),
    k('francisco', 'San Francisco de Asís', '1182-1226', '4 de octubre', 'Lo dejó todo para vivir como Jesús, pobre y alegre. En Greccio preparó el primer belén viviente.'),
    k('clara', 'Santa Clara de Asís', '1194-1253', '11 de agosto', 'Se escapó de casa para seguir a san Francisco y fundó las clarisas.'),
    k('antonio', 'San Antonio de Padua', '1195-1231', '13 de junio', 'Franciscano nacido en Lisboa y gran predicador. Muchos le piden ayuda para encontrar lo perdido.'),
    k('aquino', 'Santo Tomás de Aquino', '1225-1274', '28 de enero', 'Sus compañeros lo llamaban «buey mudo». Fue uno de los mayores pensadores de la historia. Patrón de los estudiantes.'),
    k('catalina', 'Santa Catalina de Siena', '1347-1380', '29 de abril', 'Apenas sabía escribir y convenció al papa para que volviera a Roma. Es doctora de la Iglesia.'),
  ] },
  { id: 'corazon', title: 'Corazón grande', icon: 'heart', c: ['#8a4fa0', '#3f1c54'], cards: [
    k('juandios', 'San Juan de Dios', '1495-1550', '8 de marzo', 'Fundó en Granada un hospital para pobres. Se metió en el fuego para salvar a sus enfermos.'),
    k('porres', 'San Martín de Porres', '1579-1639', '3 de noviembre', 'Fraile de Lima, conocido como «fray Escoba». Cuidaba a los enfermos sin mirar si eran ricos o pobres.', 'Martín de Porres'),
    k('bosco', 'San Juan Bosco', '1815-1888', '31 de enero', 'Hacía juegos y trucos para reunir a los chicos de la calle y hablarles de Dios. Fundó los salesianos.'),
    k('ars', 'San Juan María Vianney', '1786-1859', '4 de agosto', 'El cura de Ars. Le costó mucho estudiar, y luego pasaba el día confesando a miles de personas.'),
    k('bakhita', 'Santa Josefina Bakhita', 'Hacia 1869-1947', '8 de febrero', 'De Sudán. La vendieron como esclava siendo niña. Ya libre, perdonó a quienes la raptaron.', 'Josefina Bakhita'),
    k('pio', 'San Pío de Pietrelcina', '1887-1968', '23 de septiembre', 'El padre Pío. Confesaba horas y horas, llevó los estigmas 50 años y levantó un gran hospital.'),
    k('faustina', 'Santa Faustina Kowalska', '1905-1938', '5 de octubre', 'Monja polaca. Gracias a su diario el mundo conoció la devoción a la Divina Misericordia.'),
    k('calcuta', 'Santa Teresa de Calcuta', '1910-1997', '5 de septiembre', 'Recogía a los moribundos de la calle para que murieran queridos. Recibió el Nobel de la Paz.'),
    k('juanpablo', 'San Juan Pablo II', '1920-2005', '22 de octubre', 'El papa que vino de Polonia, viajó a más de cien países y puso en marcha las Jornadas de la Juventud.'),
  ] },
  { id: 'oro', title: 'Dorados', icon: 'sacred', c: ['#f0c04a', '#9a6206'], cards: [
    k('maria', 'La Virgen María', 'Madre de Dios', '1 de enero', 'Dijo que sí a Dios, y por ella nos llegó Jesús. Desde la cruz, él nos la dio como Madre.', 'María (madre de Jesús)', 'Virgen María'),
    k('jose', 'San José', 'Siglo I', '19 de marzo', 'Cuidó de María y de Jesús trabajando en silencio. El Evangelio no recoge ni una palabra suya.'),
    k('bautista', 'San Juan Bautista', 'Siglo I', '24 de junio', 'Preparó el camino del Señor y lo señaló: «Este es el Cordero de Dios».', 'Juan el Bautista', 'Juan Bautista'),
    k('miguel', 'San Miguel', 'Arcángel', '29 de septiembre', 'Su nombre significa «¿Quién como Dios?». Defiende al pueblo de Dios contra el mal.', 'Miguel (arcángel)'),
    k('gabriel', 'San Gabriel', 'Arcángel', '29 de septiembre', 'Llevó a María la mejor noticia de la historia: que iba a ser la madre de Jesús.', 'Gabriel (arcángel)'),
    k('rafael', 'San Rafael', 'Arcángel', '29 de septiembre', 'Acompañó al joven Tobías en su viaje. Su nombre significa «Dios cura».', 'Rafael (arcángel)'),
  ] },
];
export const CROMOS = COLECCIONES.flatMap((s) => s.cards.map((c) => ({ ...c, set: s })));
export type CromoDe = (typeof CROMOS)[number];
export const DORADOS = CROMOS.filter((c) => c.set.id === 'oro'), NORMALES = CROMOS.filter((c) => c.set.id !== 'oro');
const BY = new Map(CROMOS.map((c, i) => [c.id, { ...c, n: i + 1 }]));
export const cromo = (id: string) => BY.get(id);
