// Versículos para la tarjeta «Rezo por ti». Texto literal de la Biblia de la app (Torres Amat); una prueba lo comprueba.
// Cuando el versículo se corta, se marca con «…» y la referencia sigue siendo la del versículo entero.
export interface RezoVerse { id: string; book: string; chapter: number; from: number; to: number; reference: string; text: string }
export const REZO_VERSES: RezoVerse[] = [
  { id: 'nm6', book: 'NUM', chapter: 6, from: 24, to: 26, reference: 'Números 6, 24-26', text: 'El Señor te bendiga y te guarde. El Señor te muestre apacible su rostro y haya misericordia de ti. Vuelva el Señor su rostro hacia ti y te conceda la paz.' },
  { id: 'sal120', book: 'PSA', chapter: 120, from: 7, to: 8, reference: 'Salmo 120, 7-8', text: 'El Señor te preservará de todo mal. Guardará el Señor tu alma. El Señor te guardará en todos los pasos de tu vida, desde ahora y para siempre.' },
  { id: 'jos1', book: 'JOS', chapter: 1, from: 9, to: 9, reference: 'Josué 1, 9', text: '…No temas ni desmayes; porque contigo está el Señor Dios tuyo a cualquier parte que vayas.' },
  { id: 'sof3', book: 'ZEP', chapter: 3, from: 17, to: 17, reference: 'Sofonías 3, 17', text: 'Está en medio de ti el Señor, el Dios tuyo, el fuerte; él te salvará; en ti hallará él su gozo y su alegría…' },
  { id: 'rom15', book: 'ROM', chapter: 15, from: 13, to: 13, reference: 'Romanos 15, 13', text: 'El Dios de la esperanza nuestra os colme de toda suerte de gozo y de paz en vuestra creencia, para que crezca vuestra esperanza siempre más y más, por la virtud del Espíritu Santo.' },
  { id: 'mt11', book: 'MAT', chapter: 11, from: 28, to: 28, reference: 'Mateo 11, 28', text: 'Venid a mí todos los que andáis agobiados con trabajos y cargas, que yo os aliviaré.' },
  { id: 'jn14', book: 'JHN', chapter: 14, from: 27, to: 27, reference: 'Juan 14, 27', text: 'La paz os dejo, la paz mía os doy; no os la doy yo, como la da el mundo. No se turbe vuestro corazón, ni se acobarde.' },
];
