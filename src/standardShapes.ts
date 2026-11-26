/**
 * The shapes chord books print, one character per string from the low E string
 * to the high e string: "x" is a muted string, a digit is a fret.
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
 * The five common families hold the open chords and, for every other root,
 * the barre chord nearest the nut: the E-shape (root on the low E string) or
 * the A-shape (root on the A string), whichever is lower. Roots are spelled
 * with sharps, so Bb7 is looked up as A#7.
 */

import { NOTE_NAMES } from './notes.js'

export const STANDARD_SHAPES: Readonly<Record<string, string>> = {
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
 * The chord-book shape of a chord as fret numbers (−1 = muted), or null when
 * the chord has no entry. `rootPc` is the position of the root in the octave.
 */
export function standardShape(rootPc: number, qualitySuffix: string): number[] | null {
  const shape = STANDARD_SHAPES[NOTE_NAMES[rootPc] + qualitySuffix]
  return shape ? [...shape].map((ch) => (ch === 'x' ? -1 : Number(ch))) : null
}
