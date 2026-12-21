// Convierte la Biblia de Mons. Juan Straubinger (Biblia Platense) al formato de la app.
// Texto: módulo SpaPlatense de CrossWire («DistributionLicense=Public Domain»), en JSON:
//   https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/SpaPlatense.json
// Uso: node scripts/build-bible.mjs SpaPlatense.json && node scripts/build-verses.mjs
// Único cambio de texto: «el Señor» en lugar de «Yahvé», como en la liturgia (scripts/el-senor.mjs). Por lo demás solo se corrigen erratas de escaneo (I por l) y las que se listan abajo, y se quitan versículos vacíos.
import fs from 'node:fs';
import { elSenor } from './el-senor.mjs';
const CODES = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH TOB JDT EST JOB PSA PRO ECC SNG WIS SIR ISA JER LAM BAR EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL 1MA 2MA MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const FIX = [
  ['MAT', 18, 7, 'escándalosPorque', 'escándalos! Porque'], ['PSA', 134, 1, 'ciervos de Yahvé', 'siervos de Yahvé'], ['MRK', 9, 35, 'sentose, llamo a', 'sentose, llamó a'],
  ['MRK', 9, 22, 'ayúdanos, Y ten', 'ayúdanos, y ten'], ['1CH', 29, 19, '{}', ''], ['SNG', 8, 6, '}¡Ponme', '¡Ponme'], ['DAN', 9, 9, 'hemos revelado', 'hemos rebelado'], ['GAL', 5, 14, '“Amaras', '“Amarás'],
  ['EPH', 5, 1, 'sois sus, hijos', 'sois sus hijos'], ['1JN', 5, 3, 'que, guardemos', 'que guardemos'],
];
const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).books;
const index = JSON.parse(fs.readFileSync('public/data/books.json', 'utf8'));
let total = 0; const used = new Set();
CODES.forEach((code, i) => {
  const meta = index.books.find((b) => b.code === code), chapters = {};
  for (const ch of src[i].chapters) {
    const out = {}; let carry = '';
    for (const v of ch.verses) {
      let t = v.text.replace(/\s+/g, ' ').trim();
      while (/[a-záéíóúüñ]I/.test(t)) t = t.replace(/([a-záéíóúüñ])I/, '$1l');
      t = t.replace(/\blsrael/g, 'Israel').replace(/\bIo\b/g, 'lo').replace(/\bAI\b/g, 'Al').replace(/^Para él maestro/, 'Para el maestro');
      for (const f of FIX) if (f[0] === code && f[1] === ch.chapter && f[2] === v.verse && t.includes(f[3])) { t = t.replace(f[3], f[4]); used.add(f); }
      if (carry && !/^\]\.?$/.test(t)) t = carry + t; // corchete que en el módulo quedó al final del versículo anterior
      carry = ''; if (/ \[$/.test(t)) { t = t.slice(0, -2); carry = '['; }
      if (/[\p{L}]/u.test(t)) out[v.verse] = elSenor(`${code}.${ch.chapter}.${v.verse}`, t.trim());
    }
    chapters[ch.chapter] = out;
  }
  if (Object.keys(chapters).length !== meta.chapters) throw new Error(`${code}: ${Object.keys(chapters).length} capítulos y debían ser ${meta.chapters}`);
  // Se guarda el número del último versículo (en algún capítulo falta uno intermedio).
  meta.verses = Object.fromEntries(Object.entries(chapters).map(([c, vs]) => [c, Math.max(...Object.keys(vs).map(Number))]));
  delete meta.partial; total += Object.values(chapters).reduce((n, vs) => n + Object.keys(vs).length, 0);
  fs.writeFileSync(`public/bible/${code}.json`, JSON.stringify({ code, name: meta.name, abbr: meta.abbr, chapters }));
});
if (used.size !== FIX.length) console.warn('Correcciones sin usar:', FIX.filter((f) => !used.has(f)).map((f) => f.slice(0, 3).join(' ')));
fs.writeFileSync('public/data/books.json', JSON.stringify({ ...index, edition: 'Biblia de Mons. Juan Straubinger (1944-1951), con «el Señor» en lugar de «Yahvé»', totalVerses: total }));
console.log(`${CODES.length} libros, ${total} versículos`);
