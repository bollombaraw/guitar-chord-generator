/**
 * Note names and their position within the octave.
 *
 * The twelve notes repeat in every octave, so for chords only the position
 * within the octave matters. It is called the pitch class: C is 0, C# is 1,
 * and so on up to B, which is 11.
 */

/** The twelve notes of one octave, spelled with sharps. */
export const NOTE_NAMES: readonly string[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
]

const FLAT_NAMES: Readonly<Record<string, number>> = { Db: 1, Eb: 3, Gb: 6, Ab: 8, Bb: 10 }

/** Position of a note within the octave: "C" → 0, "A" → 9, "Bb" → 10. Returns null for anything else. */
export function pitchClassOf(note: string): number | null {
  const name = note.trim()
  const sharp = NOTE_NAMES.indexOf(name)
  if (sharp >= 0) return sharp
  return FLAT_NAMES[name] ?? null
}

/** "E2" → 40, "A4" → 69. Returns null for anything that is not a note with an octave. */
export function noteToMidi(note: string): number | null {
  const match = /^([A-G])(#|b)?(-?\d+)$/.exec(note.trim())
  if (!match) return null
  const pitchClass = pitchClassOf(match[1] + (match[2] ?? ''))
  if (pitchClass === null) return null
  // MIDI numbers count from C, so octave n starts at Cn = 12 · (n + 1).
  return 12 * (Number(match[3]) + 1) + pitchClass
}

/** 40 → "E2". */
export function midiToNoteName(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
}
