/**
 * guitar-chord-generator
 *
 * Finds the ways to play a chord on a guitar in standard tuning, with a
 * fingering for every shape.
 */

export { GUITAR_STANDARD, generateChord, tabNotation } from './generateChord.js'
export type { Chord, GenerateChordOptions, Voicing } from './generateChord.js'
export { NOTE_NAMES } from './notes.js'
export { CHORD_QUALITIES, findQuality } from './qualities.js'
export type { ChordQuality } from './qualities.js'
