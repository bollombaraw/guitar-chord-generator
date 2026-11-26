/**
 * Shared helpers for the tests.
 */

import { NOTE_NAMES } from '../dist/index.js'

/** MIDI number of each open string, from the low E string to the high e string. */
export const OPEN_STRINGS = [40, 45, 50, 55, 59, 64]

/** The note without its octave: "C#4" → "C#". */
export function pitchOf(note) {
  return note.replace(/-?\d+$/, '')
}

/** How many semitones a root note lies above C: "E" → 4, "Bb" → 10. */
export function semitonesAboveC(root) {
  return NOTE_NAMES.indexOf(root === 'Bb' ? 'A#' : root)
}

/** The pitch classes the chord is made of, as note names: C7 → ["C", "E", "G", "A#"]. */
export function chordTones(root, quality) {
  const shift = semitonesAboveC(root)
  return [...new Set(quality.intervals.map((interval) => NOTE_NAMES[(shift + interval) % 12]))]
}

/**
 * The notes every voicing must contain: all chord tones, except the perfect
 * fifth of chords with four or more notes (see generateChord()).
 */
export function requiredNotes(root, quality) {
  const hasPerfectFifth = quality.intervals.length >= 4 && quality.intervals.includes(7)
  const fifth = NOTE_NAMES[(semitonesAboveC(root) + 7) % 12]
  return hasPerfectFifth
    ? chordTones(root, quality).filter((tone) => tone !== fifth)
    : chordTones(root, quality)
}
