/**
 * guitar-chord-generator
 *
 * Finds the ways to play a chord on a fretted instrument – a guitar by default,
 * a ukulele or any other tuning as an option – with a fingering for every shape.
 */

export { generateChord, tabNotation } from './generateChord.js'
export type { Chord, GenerateChordOptions, Voicing } from './generateChord.js'
export { NOTE_NAMES } from './notes.js'
export { CHORD_QUALITIES, findQuality } from './qualities.js'
export type { ChordQuality } from './qualities.js'
export { GUITAR_STANDARD, UKULELE_STANDARD } from './tunings.js'
