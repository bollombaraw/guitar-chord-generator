/**
 * The shapes chord books print, one character per string from the string a
 * chord diagram draws leftmost to the last: "x" is a muted string, a digit is
 * a fret. There is one chord book for each tuning the generator knows.
 *
 * The generator finds every playable shape of a chord, but it cannot tell a
 * famous chord from an obscure one that happens to contain the same notes:
 * both are "a few fingers near the nut". On its own it ranked B minor as
 * x20402 before the barre chord every player knows (x24432), C minor as
 * x31013 before x35543, and the C power chord as x35013 instead of x355xx.
 *
 * So the famous shapes are listed here, and the generator puts one first
 * whenever its search finds it. Nothing is returned that the search did not
 * find itself; chords without an entry are ranked purely by the algorithm.
 *
 * Roots are spelled with sharps, so Bb7 is looked up as A#7.
 */

import { NOTE_NAMES } from './notes.js'
import { GUITAR_STANDARD, UKULELE_STANDARD } from './tunings.js'

/**
 * The guitar book. Its five common families hold the open chords and, for
 * every other root, the barre chord nearest the nut: the E-shape (root on the
 * low E string) or the A-shape (root on the A string), whichever is lower.
 */
const GUITAR: Readonly<Record<string, string>> = {
  // Major
  C: 'x32010',
  'C#': 'x46664',
  D: 'xx0232',
  'D#': 'x68886',
  E: '022100',
  F: '133211',
  'F#': '244322',
  G: '320003',
  'G#': '466544',
  A: 'x02220',
  'A#': 'x13331',
  B: 'x24442',

  // Minor
  Cm: 'x35543',
  'C#m': 'x46654',
  Dm: 'xx0231',
  'D#m': 'x68876',
  Em: '022000',
  Fm: '133111',
  'F#m': '244222',
  Gm: '355333',
  'G#m': '466444',
  Am: 'x02210',
  'A#m': 'x13321',
  Bm: 'x24432',

  // Dominant seventh
  C7: 'x32310',
  'C#7': 'x46464',
  D7: 'xx0212',
  'D#7': 'x68686',
  E7: '020100',
  F7: '131211',
  'F#7': '242322',
  G7: '320001',
  'G#7': '464544',
  A7: 'x02020',
  'A#7': 'x13131',
  B7: 'x21202',

  // Major seventh
  Cmaj7: 'x32000',
  'C#maj7': 'x46564',
  Dmaj7: 'xx0222',
  'D#maj7': 'x68786',
  Emaj7: '021100',
  Fmaj7: 'xx3210',
  'F#maj7': '243322',
  Gmaj7: '320002',
  'G#maj7': '465544',
  Amaj7: 'x02120',
  'A#maj7': 'x13231',
  Bmaj7: 'x24342',

  // Minor seventh
  Cm7: 'x35343',
  'C#m7': 'x46454',
  Dm7: 'xx0211',
  'D#m7': 'x68676',
  Em7: '020000',
  Fm7: '131111',
  'F#m7': '242222',
  Gm7: '353333',
  'G#m7': '464444',
  Am7: 'x02010',
  'A#m7': 'x13121',
  Bm7: 'x24232',

  // Power chords: root, fifth and octave
  C5: 'x355xx',
  'C#5': 'x466xx',
  D5: 'xx023x',
  'D#5': 'x688xx',
  E5: '022xxx',
  F5: '133xxx',
  'F#5': '244xxx',
  G5: 'xxx033',
  'G#5': '466xxx',
  A5: 'x022xx',
  'A#5': 'x133xx',
  B5: 'x244xx',

  // Suspended and added-tone chords that have open shapes
  Asus2: 'x02200',
  Dsus2: 'xx0230',
  Asus4: 'x02230',
  Dsus4: 'xx0233',
  Esus4: '022200',
  Cadd9: 'x32030',
}

/**
 * The ukulele book, for the standard tuning G-C-E-A. Its strings lie closer
 * together in pitch than the guitar's and its neck is short, so none of the
 * guitar's shapes carry over: a chord is a shape within the first five frets.
 * The five common families hold, for every root, the shape chord books print
 * first – an open chord where the tuning has one, otherwise a movable shape
 * near the nut – as ukulele-chords.com lists them.
 */
const UKULELE: Readonly<Record<string, string>> = {
  // Major
  C: '0003',
  'C#': '1114',
  D: '2220',
  'D#': '3331',
  E: '1402',
  F: '2010',
  'F#': '3121',
  G: '0232',
  'G#': '5343',
  A: '2100',
  'A#': '3211',
  B: '4322',

  // Minor
  Cm: '0333',
  'C#m': '110x',
  Dm: '2210',
  'D#m': '3321',
  Em: '0432',
  Fm: '1013',
  'F#m': '2120',
  Gm: '0231',
  'G#m': '4342',
  Am: '2000',
  'A#m': '3111',
  Bm: '4222',

  // Dominant seventh
  C7: '0001',
  'C#7': '1112',
  D7: '2223',
  'D#7': '3334',
  E7: '1202',
  F7: '2313',
  'F#7': '3424',
  G7: '0212',
  'G#7': '1323',
  A7: '0100',
  'A#7': '1211',
  B7: '2322',

  // Major seventh
  Cmaj7: '0002',
  'C#maj7': '1113',
  Dmaj7: '2224',
  'D#maj7': '3335',
  Emaj7: '1302',
  Fmaj7: '2413',
  'F#maj7': '3524',
  Gmaj7: '0222',
  'G#maj7': '1333',
  Amaj7: '1100',
  'A#maj7': '3210',
  Bmaj7: '4321',

  // Minor seventh
  Cm7: '3333',
  'C#m7': '1102',
  Dm7: '2213',
  'D#m7': '3324',
  Em7: '0202',
  Fm7: '1313',
  'F#m7': '2424',
  Gm7: '0211',
  'G#m7': '1322',
  Am7: '0000',
  'A#m7': '1111',
  Bm7: '2222',

  // Suspended and added-tone chords that have open shapes
  Asus2: '2452',
  Csus2: '0233',
  Dsus2: '2200',
  Asus4: '2200',
  Csus4: '0013',
  Dsus4: '0230',
  Esus4: '4400',
  Gsus2: '0230',
  Gsus4: '0233',
  Cadd9: '0203',
}

/** The chord books, each for one of the tunings in tunings.ts. */
export const CHORD_BOOKS: readonly {
  tuning: readonly string[]
  shapes: Readonly<Record<string, string>>
}[] = [
  { tuning: GUITAR_STANDARD, shapes: GUITAR },
  { tuning: UKULELE_STANDARD, shapes: UKULELE },
]

/**
 * The chord-book shape of a chord on an instrument with the given `tuning`, as
 * fret numbers (−1 = muted), or null when the chord or the tuning has no entry.
 * `rootPc` is the position of the root in the octave.
 */
export function standardShape(
  rootPc: number,
  qualitySuffix: string,
  tuning: readonly string[],
): number[] | null {
  const book = CHORD_BOOKS.find((book) => sameTuning(book.tuning, tuning))
  const shape = book?.shapes[NOTE_NAMES[rootPc] + qualitySuffix]
  return shape ? [...shape].map((ch) => (ch === 'x' ? -1 : Number(ch))) : null
}

function sameTuning(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((note, i) => note === b[i])
}
