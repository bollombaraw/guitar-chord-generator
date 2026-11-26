/**
 * Chord qualities: what a chord is made of, independently of its root.
 *
 * A quality lists the intervals from the root note in semitones. Major is
 * 0, 4, 7 (root, major third, perfect fifth); adding three more semitones
 * gives the minor seventh of a dominant seventh chord.
 */

export interface ChordQuality {
  /** Identifier used in code and as the end of the chord symbol, e.g. "m7". */
  key: string
  /** Full name, e.g. "Minor 7". */
  name: string
  /** What the quality adds to the root in a chord symbol: "Am7" is root "A" plus "m7". */
  suffix: string
  /** Semitones above the root that make up the chord. Always starts with 0. */
  intervals: number[]
}

// The twelve most common qualities come first, the rest follow.
export const CHORD_QUALITIES: readonly ChordQuality[] = [
  { key: 'maj', name: 'Major', suffix: '', intervals: [0, 4, 7] },
  { key: 'min', name: 'Minor', suffix: 'm', intervals: [0, 3, 7] },
  { key: '7', name: 'Dominant 7', suffix: '7', intervals: [0, 4, 7, 10] },
  { key: 'dim', name: 'Diminished', suffix: '°', intervals: [0, 3, 6] },
  { key: 'aug', name: 'Augmented', suffix: '+', intervals: [0, 4, 8] },
  { key: '9', name: 'Dominant 9', suffix: '9', intervals: [0, 4, 7, 10, 14] },
  { key: 'maj7', name: 'Major 7', suffix: 'maj7', intervals: [0, 4, 7, 11] },
  { key: 'm7', name: 'Minor 7', suffix: 'm7', intervals: [0, 3, 7, 10] },
  { key: '7s5', name: 'Dominant 7 ♯5', suffix: '7♯5', intervals: [0, 4, 8, 10] },
  { key: '7b5', name: 'Dominant 7 ♭5', suffix: '7♭5', intervals: [0, 4, 6, 10] },
  { key: '6', name: 'Major 6', suffix: '6', intervals: [0, 4, 7, 9] },
  { key: 'm6', name: 'Minor 6', suffix: 'm6', intervals: [0, 3, 7, 9] },
  { key: 'm7b5', name: 'Half-Diminished', suffix: 'm7♭5', intervals: [0, 3, 6, 10] },
  { key: 'dim7', name: 'Diminished 7', suffix: '°7', intervals: [0, 3, 6, 9] },
  { key: 'sus2', name: 'Suspended 2', suffix: 'sus2', intervals: [0, 2, 7] },
  { key: 'sus4', name: 'Suspended 4', suffix: 'sus4', intervals: [0, 5, 7] },
  { key: 'add9', name: 'Add 9', suffix: 'add9', intervals: [0, 4, 7, 14] },
  { key: 'maj9', name: 'Major 9', suffix: 'maj9', intervals: [0, 4, 7, 11, 14] },
  { key: 'm9', name: 'Minor 9', suffix: 'm9', intervals: [0, 3, 7, 10, 14] },
  { key: '5', name: 'Power Chord', suffix: '5', intervals: [0, 7] },
]

/** The quality with the given key, or undefined when there is none. */
export function findQuality(key: string): ChordQuality | undefined {
  return CHORD_QUALITIES.find((quality) => quality.key === key)
}
