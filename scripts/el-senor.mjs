// «El Señor» en lugar de «Yahvé», como se lee en la liturgia. Decide el artículo («del Señor», «al Señor»),
// cuándo se le habla a Él («Señor», sin artículo) y evita repetir «Señor» donde el hebreo dice «Adonai Yahvé» («el Señor Dios»).

// Entre signos de puntuación, «Yahvé» casi siempre es una invocación; en estos versículos se habla de Él, no a Él.
const NOT_CALLED = new Set(`EZR.1.2 1KI.8.57 1KI.19.11 NUM.23.21 GEN.4.10 GEN.18.20 GEN.24.7 GEN.24.40 EXO.3.15 EXO.3.16 EXO.3.18 EXO.4.26 EXO.7.16 EXO.20.2 EXO.33.9
ZEP.3.15 ZEP.3.17 EZK.5.11 EZK.16.23 EZK.16.30 2CH.6.8 2CH.18.21 2CH.28.5 2CH.32.12 2CH.32.25 2CH.36.15 2CH.36.23 HAB.2.1 ISA.12.2 ISA.30.15 ISA.33.22 ISA.37.21 ISA.54.10 JER.23.6 JER.26.10
JER.33.2 JER.33.16 JER.44.26 2KI.6.18 2KI.13.7 JDG.11.27 JOS.1.13 JOS.22.22 JOS.23.5 DEU.1.6 DEU.1.10 DEU.1.30 DEU.2.33 DEU.3.18 DEU.5.2 DEU.5.24 DEU.6.4 DEU.7.22 DEU.7.23 DEU.9.6 DEU.11.25
DEU.18.15 DEU.21.10 DEU.28.1 DEU.30.6 DEU.31.3 DEU.31.23 HOS.1.6 HOS.1.9 PRO.19.16 AMO.4.13 2SA.12.13 2SA.14.17 2SA.24.23 PSA.10.4 PSA.23.8 PSA.109.5 PSA.117.7 PSA.119.3 PSA.134.13 PSA.137.6
1CH.15.13 1CH.23.25 1CH.28.4`.split(/\s+/));

// Casos que se escriben a mano. Se aplican antes que las reglas.
const HAND = {
  'AMO.7.2': [['Yahvé, Señor,', 'Señor Yahvé,']], 'AMO.7.5': [['Yahvé, Señor,', 'Señor Yahvé,']], 'EZK.37.3': [['Yahvé, Señor,', 'Señor Yahvé,']],
  'EXO.6.3': [['mi nombre de Yahvé', 'mi nombre de «El Señor»']],
  'EXO.17.15': [['Yahvé Nisí', '«El Señor es mi estandarte»']], 'EXO.20.2': [['Yo soy. Yahvé', 'Yo soy Yahvé']],
  'ISA.12.2': [['es Yah, Yahvé, el cual', 'es Yahvé, el cual']], 'ISA.51.22': [['Yahvé, tu Señor y tu Dios', 'Yahvé, tu Dueño y tu Dios']],
  'ISA.61.1': [['del Señor, Yahvé, está', 'del Señor Yahvé está']], 'JER.26.10': [['(la Casa de) Yahvé', '(la Casa) de Yahvé']],
  'JOS.3.13': [['Yahvé, Señor de toda', 'Yahvé, Dueño de toda']], 'NEH.10.29': [['Yahvé, nuestro Señor', 'Dios, nuestro Señor']],
  'PSA.9.20': [['Levántate Yahvé', 'Levántate, oh Yahvé']],
  'PSA.129.3': [['oh Yah, Señor ¿', 'oh Yahvé, ¿']], 'PSA.134.3': [['es un Señor bueno', 'es bueno']],
};

const SAYS = /(?<!\p{L})(?:di(?:ce|cen|ces|go|jo|je|jeron|jiste|jisteis|jimos|rás|réis|rán|rá|ré|les|le|ciendo|cho|ga|gan)|decid|decidles|decía|decían|respond\p{L}*|contest\p{L}*|exclam\p{L}*)(?!\p{L})[^:.;]{0,60}:\s*$/iu;

export function elSenor(ref, text) {
  let t = text;
  for (const [a, b] of HAND[ref] ?? []) { if (!t.includes(a)) throw new Error(`${ref}: no está «${a}»`); t = t.replace(a, b); }
  t = t.replace(/Hallelú Yah/g, 'Aleluya').replace(/(?<!\p{L})Yah(?!\p{L})/gu, 'Yahvé');
  if (!t.includes('Yahvé')) return t;
  t = t.replace(/(Señor[,;]?) Yahvé de los ejércitos/g, 'Señor, Dios de los ejércitos')
    .replace(/(?:Señor|Adonai)[,;]? Yahvé/g, 'Señor Dios')
    .replace(/Yahvé, Señor (nuestro|mío)/g, 'Yahvé, Dueño $1')
    .replace(/Yahvé,? (?:el )?Señor(?=[^\p{L}]|$)(?! de)/gu, 'Yahvé Dios')
    .replace(/(Yahvé Dios), (?=(?:no hará|por su santidad|me|llamaba|a|respecto|sobre|acerca|es|viene|acabará|hizo|tocará) )/g, '$1 ')
    .replace(/de \(Yahvé\)/g, '(de Yahvé)');
  return t.replace(/(?<![\p{L}])((?:de|a) )?Yahvé/giu, (m, prep, at) => {
    const before = t.slice(0, at), after = t.slice(at + m.length);
    if (prep) return prep[0] === 'D' ? 'Del Señor' : prep[0] === 'A' ? 'Al Señor' : prep[0] === 'd' ? 'del Señor' : 'al Señor';
    if (/(?<!\p{L})(?:oh|ay),?\s+$/iu.test(before)) return 'Señor';
    if (/(?<!\p{L})(?:mismo|gran)\s$/u.test(before)) return 'Señor';
    const open = !before.trim() || /[,;:.!?¡¿“«‘(—\]\)”»…]\s*$/.test(before), close = /^\s*(?:[,;:.!?”»)—]|$|Dios (?:mío|nuestro))/.test(after);
    if (open && close && !/(?<!\p{L})yo,\s*$/iu.test(before) && !NOT_CALLED.has(ref)) return 'Señor';
    // Mayúscula al empezar frase o cita.
    const start = !/\p{L}/u.test(before) || SAYS.test(before) || /[.!?…][”»’)]*\s*[“«‘(¡¿—\s]*$/.test(before) || /[“«‘][¡¿\s]*$/.test(before);
    return start ? 'El Señor' : 'el Señor';
  });
}
