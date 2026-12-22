// Avatares para los grupos de oración (imágenes de Santi). El archivo de cada uno es /avatares/<id>.webp.
// Si se cambia un dibujo, dale un id nuevo: los móviles guardan la imagen y no la vuelven a pedir.
export const AVATARS: [id: string, name: string][] = [
  ['jesus', 'Jesús'], ['maria', 'La Virgen María'], ['sagrado-corazon', 'Sagrado Corazón de Jesús'], ['virgen-flores', 'La Virgen con corona de flores'], ['buen-pastor', 'El Buen Pastor'],
  ['inmaculado-corazon', 'Inmaculado Corazón de María'], ['angel', 'Un ángel'], ['guadalupe', 'Virgen de Guadalupe'], ['jesus-orante', 'Jesús en oración'], ['sagrada-familia', 'La Sagrada Familia'],
  ['cruz', 'La cruz'], ['paloma', 'La paloma'], ['olivo', 'Una rama de olivo'], ['vela', 'Una vela'], ['biblia', 'La Biblia'],
  ['pez', 'El pez'], ['rosario', 'El rosario'], ['estrella', 'La estrella'], ['capilla', 'La capilla'], ['sol', 'El sol'],
];
const IDS = new Set(AVATARS.map(([id]) => id));
export const avatarSrc = (id: string | null | undefined): string | null => (id && IDS.has(id) ? `/avatares/${id}.webp` : null);
