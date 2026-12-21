// Versículos para la tarjeta «Rezo por ti». Texto literal de la Biblia de la app (Straubinger); una prueba lo comprueba.
// Cuando el versículo se corta, se marca con «…» y la referencia sigue siendo la del versículo entero.
export interface RezoVerse { id: string; book: string; chapter: number; from: number; to: number; reference: string; text: string }
export const REZO_VERSES: RezoVerse[] = [
  { id: 'tes3', book: '2TH', chapter: 3, from: 16, to: 16, reference: '2 Tesalonicenses 3, 16', text: 'El mismo Señor de la paz os conceda la paz en todo tiempo y en toda forma. El Señor sea con vosotros todos.' },
  { id: 'nm6', book: 'NUM', chapter: 6, from: 24, to: 26, reference: 'Números 6, 24-26', text: '¡El Señor te bendiga y te guarde! ¡Haga el Señor brillar sobre ti su Rostro y tenga misericordia de ti! ¡Vuelva el Señor su Rostro hacia ti y te conceda la paz!' },
  { id: 'sal90', book: 'PSA', chapter: 90, from: 11, to: 11, reference: 'Salmo 90, 11', text: 'Pues Él te ha encomendado a sus ángeles, para que te guarden en todos tus caminos.' },
  { id: 'is41', book: 'ISA', chapter: 41, from: 10, to: 10, reference: 'Isaías 41, 10', text: 'No temas, que Yo estoy contigo; no desmayes, que Yo soy tu Dios; Yo te he dado fuerza y te ayudo; te sostengo con la diestra de mi justicia.' },
  { id: 'rom15', book: 'ROM', chapter: 15, from: 13, to: 13, reference: 'Romanos 15, 13', text: 'El Dios de la esperanza os colme de todo gozo y paz en la fe, para que abundéis en esperanza por la virtud del Espíritu Santo.' },
  { id: 'mt11', book: 'MAT', chapter: 11, from: 28, to: 28, reference: 'Mateo 11, 28', text: 'Venid a Mí todos los agobiados y los cargados, y Yo os haré descansar.' },
  { id: 'jn14', book: 'JHN', chapter: 14, from: 27, to: 27, reference: 'Juan 14, 27', text: 'Os dejo la paz, os doy la paz mía; no os doy Yo como da el mundo. No se turbe vuestro corazón, ni se amedrente.' },
];
