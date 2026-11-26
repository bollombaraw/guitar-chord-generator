/**
 * Chord generator: finds the ways to play a chord on a fretted instrument, by
 * default a guitar in standard tuning.
 *
 * A voicing gives each string a fret, or mutes it. To find the voicings of a
 * chord, the generator walks from the first string to the last and tries on
 * each one every fret that sounds a chord tone, or muting it. A complete shape
 * counts when it contains the notes the chord needs and a hand can play it: at
 * most four fingers, within a stretch of four frets.
 *
 * The shapes are then ranked by how hard they are to play. When a chord book
 * has a shape for the chord (standardShapes.ts), that shape leads: the
 * algorithm cannot tell a famous chord from an obscure one with the same notes.
 */

import { midiToNoteName, NOTE_NAMES, noteToMidi, pitchClassOf } from './notes.js'
import { CHORD_QUALITIES, findQuality } from './qualities.js'
import { standardShape } from './standardShapes.js'
import { GUITAR_STANDARD } from './tunings.js'

/** A hand has four fretting fingers. One of them may lie flat across several strings (a barre). */
const MAX_FINGERS = 4
/**
 * A shape that frets a single string is almost never a chord anyone plays: it
 * is an accidental match that happens to contain the right notes. The one
 * exception is a chord-book shape such as Em7 (020000).
 */
const MIN_FRETTED_STRINGS = 2

/**
 * A way to play a chord. The arrays have one entry per string, from the string
 * a chord diagram draws leftmost to the last: on a guitar from the low E string
 * to the high e, on a ukulele from the G string to the A.
 */
export interface Voicing {
  /** Fret of each string. −1 means muted, 0 means open. */
  frets: number[]
  /** Finger for each string: 1 is the index finger, 4 the little finger, 0 for open and muted strings. */
  fingers: number[]
  /** Lowest fret that is held down. 0 when no string is fretted. */
  baseFret: number
  /** Highest fret that is held down. */
  topFret: number
  /** Distance between baseFret and topFret. */
  span: number
  /** The barre: one finger lying across several strings on the same fret. Null without a barre. */
  barre: { fret: number; fromString: number; toString: number } | null
  /** Rough difficulty for a beginner. */
  difficulty: 'easy' | 'medium' | 'hard'
  /** True when the lowest sounding note is the root of the chord. */
  rootInBass: boolean
  /** Note sounded by each string, or null for a muted string. */
  notes: (string | null)[]
  /** MIDI number sounded by each string, or null for a muted string. */
  midi: (number | null)[]
  /** How hard the shape is to play. Lower is easier. Only compare within one chord. */
  score: number
}

export interface Chord {
  /** Chord symbol, e.g. "C", "Am7" or "G7". */
  name: string
  /** Root note, e.g. "C". */
  root: string
  /** Identifier of the quality, e.g. "m7". One of the keys in CHORD_QUALITIES. */
  quality: string
  /** Full name of the quality, e.g. "Minor 7". */
  qualityName: string
  /** Notes the chord is made of, e.g. ["C", "E", "G"]. */
  notes: string[]
  /** The ways to play it, easiest first, spread over the neck. */
  voicings: Voicing[]
}

export interface GenerateChordOptions {
  /** Highest fret a finger may use. Default: 12. */
  maxFret?: number
  /** Largest distance between the lowest and the highest fretted fret. Default: 4. */
  maxSpan?: number
  /** Maximum number of voicings returned. Default: 8. */
  limit?: number
  /**
   * The instrument, as the notes of its open strings from the string a chord
   * diagram draws leftmost to the last. Default: GUITAR_STANDARD.
   */
  tuning?: readonly string[]
}

/**
 * Generates the voicings of a chord. Throws a RangeError for an unknown root,
 * quality or tuning.
 */
export function generateChord(
  root: string,
  quality: string,
  options: GenerateChordOptions = {},
): Chord {
  const definition = findQuality(quality)
  if (!definition) {
    throw new RangeError(
      `Unknown chord quality "${quality}". Available: ${CHORD_QUALITIES.map((q) => q.key).join(', ')}.`,
    )
  }
  // Accept "c" and "f#" as well as "C" and "F#", but keep flats as written.
  const rootName = root.trim().replace(/^[a-z]/, (letter) => letter.toUpperCase())
  const rootPc = pitchClassOf(rootName)
  if (rootPc === null) {
    throw new RangeError(`Unknown root note "${root}". Expected a name such as "C", "F#" or "Bb".`)
  }
  const maxFret = options.maxFret ?? 12
  const maxSpan = options.maxSpan ?? 4
  const limit = options.limit ?? 8
  if (maxFret < 1 || maxSpan < 0 || limit < 1) {
    throw new RangeError('maxFret and limit must be at least 1, maxSpan at least 0.')
  }

  // The instrument: the MIDI number of each open string, from the first string to the last.
  const tuning = options.tuning ?? GUITAR_STANDARD
  if (tuning.length < 2) throw new RangeError('A tuning needs at least two strings.')
  const openStrings = tuning.map((note) => {
    const midi = noteToMidi(note)
    if (midi === null) {
      throw new RangeError(
        `Unknown note "${note}" in the tuning. Expected a name such as "E2" or "G4".`,
      )
    }
    return midi
  })

  // The pitch classes the chord is made of. Intervals above 12 wrap around the octave.
  const chordPcs = new Set(definition.intervals.map((interval) => (rootPc + interval) % 12))

  // Chord books leave out the fifth of chords with four or more notes: the
  // familiar C7 (x32310) contains no G. An altered fifth (♭5 or ♯5) defines its
  // chord and is never left out.
  const hasPerfectFifth = definition.intervals.length >= 4 && definition.intervals.includes(7)
  const fifthPc = (rootPc + 7) % 12
  const required = [...chordPcs].filter((pc) => !(hasPerfectFifth && pc === fifthPc))

  // The shape chord books print for this chord, if there is one. The search
  // never filters it out, and it leads the results.
  const standard = standardShape(rootPc, definition.suffix, tuning)
  const isStandard = (frets: readonly number[]) =>
    standard !== null && frets.join(',') === standard.join(',')

  // For each string, every fret that sounds a chord tone. −1 mutes the string.
  const candidates = openStrings.map((open) => {
    const frets = [-1]
    for (let fret = 0; fret <= maxFret; fret++) {
      if (chordPcs.has((open + fret) % 12)) frets.push(fret)
    }
    return frets
  })

  const found: Voicing[] = []
  /** The shape built so far: one entry per string already placed. */
  const shape: number[] = []
  /** The pitch classes sounding in that shape. */
  const sounding = new Set<number>()

  /**
   * Places a fret on string number `string`. `lowest` and `highest` are the
   * frets the shape reaches so far.
   */
  const search = (string: number, lowest: number, highest: number): void => {
    if (string === openStrings.length) {
      // The shape is complete. It must contain every required note, and at
      // least three strings must sound (two for a power chord).
      const enough = Math.min(chordPcs.size, 3)
      const isChord =
        required.every((pc) => sounding.has(pc)) && shape.filter((f) => f >= 0).length >= enough
      // The chord-book shape is kept even when it frets a single string: Em7 (020000) needs one finger.
      const fretsEnough = shape.filter((f) => f > 0).length >= MIN_FRETTED_STRINGS
      if (isChord && (fretsEnough || isStandard(shape))) {
        const voicing = rate(shape, openStrings, rootPc, hasPerfectFifth && !sounding.has(fifthPc))
        if (voicing) found.push(voicing)
      }
      return
    }

    for (const fret of candidates[string]) {
      let low = lowest
      let high = highest
      if (fret > 0) {
        low = Math.min(low, fret)
        high = Math.max(high, fret)
        if (high - low > maxSpan) continue // too wide a stretch
      }

      shape.push(fret)
      const pc = fret >= 0 ? (openStrings[string] + fret) % 12 : -1
      const isNew = pc >= 0 && !sounding.has(pc)
      if (isNew) sounding.add(pc)

      // Adding strings can only need more fingers, so a shape that already
      // needs more than four cannot recover.
      if (fingersNeeded(shape, low) <= MAX_FINGERS) search(string + 1, low, high)

      if (isNew) sounding.delete(pc)
      shape.pop()
    }
  }

  search(0, Infinity, -Infinity)

  return {
    name: `${rootName}${definition.suffix}`,
    root: rootName,
    quality: definition.key,
    qualityName: definition.name,
    notes: definition.intervals.map((interval) => NOTE_NAMES[(rootPc + interval) % 12]),
    voicings: leadWithStandard(
      found.sort((a, b) => a.score - b.score),
      isStandard,
      limit,
    ),
  }
}

/**
 * The smallest number of fingers a shape can possibly need. Strings above the
 * lowest fret need a finger each; all strings on the lowest fret could share
 * one, because a finger may barre them.
 */
function fingersNeeded(shape: readonly number[], lowestFret: number): number {
  let aboveLowest = 0
  let atLowest = 0
  for (const fret of shape) {
    if (fret <= 0) continue
    if (fret > lowestFret) aboveLowest++
    else atLowest++
  }
  return aboveLowest + (atLowest > 0 ? 1 : 0)
}

/**
 * Describes a complete shape and gives it a score, on the instrument whose open
 * strings sound `openStrings`. Returns null when the shape needs more than four
 * fingers.
 */
function rate(
  frets: readonly number[],
  openStrings: readonly number[],
  rootPc: number,
  omitsFifth: boolean,
): Voicing | null {
  const pressed = frets.filter((fret) => fret > 0)
  const sounding = frets.filter((fret) => fret >= 0)
  const baseFret = pressed.length > 0 ? Math.min(...pressed) : 0
  const topFret = pressed.length > 0 ? Math.max(...pressed) : 0

  const barre = detectBarre(frets)
  const fingersUsed = barre
    ? 1 + pressed.filter((fret) => fret > barre.fret).length
    : pressed.length
  if (fingersUsed > MAX_FINGERS) return null

  // The bass note is the lowest sounding pitch. On a guitar that is the
  // lowest string that is not muted; on a ukulele, with its re-entrant tuning,
  // it can be any string.
  let bassPc = -1
  let bassMidi = Number.POSITIVE_INFINITY
  frets.forEach((fret, i) => {
    if (fret < 0) return
    const midi = openStrings[i] + fret
    if (midi < bassMidi) {
      bassMidi = midi
      bassPc = midi % 12
    }
  })

  // A muted string between two sounding ones is awkward to play.
  let first = -1
  let last = -1
  frets.forEach((fret, i) => {
    if (fret >= 0) {
      if (first < 0) first = i
      last = i
    }
  })
  let interiorMutes = 0
  for (let i = first; i <= last; i++) if (frets[i] < 0) interiorMutes++

  const openCount = frets.filter((fret) => fret === 0).length
  const mutedStrings = frets.length - sounding.length

  // The lower the score, the easier the shape.
  const span = topFret - baseFret
  let score = 0
  score += span * 2.2 // a wide stretch
  score += baseFret * 0.6 // far from the nut
  score += interiorMutes * 4
  score += mutedStrings * 1.4
  // Open strings are a gift near the nut, but high up the neck they demand a long stretch.
  score -= baseFret <= 2 ? Math.min(openCount, 3) * 1.4 : 0
  score += baseFret >= 5 ? openCount * 1.2 : 0
  // The root in the bass is the shape a chord dictionary prints, so it wins
  // even against shapes with more open strings.
  score -= bassPc === rootPc ? 9 : 0
  score -= barre ? 1.5 : 0 // a barre is one finger doing the work of several
  score += omitsFifth ? 1.0 : 0 // a complete chord beats one without its fifth

  let difficulty: Voicing['difficulty'] = 'hard'
  if (span <= 3 && interiorMutes === 0) difficulty = 'medium'
  if (span <= 1 && fingersUsed <= 3) difficulty = 'easy'

  return {
    frets: [...frets],
    fingers: assignFingers(frets, barre),
    baseFret,
    topFret,
    span,
    barre,
    difficulty,
    rootInBass: bassPc === rootPc,
    notes: frets.map((fret, i) => (fret >= 0 ? midiToNoteName(openStrings[i] + fret) : null)),
    midi: frets.map((fret, i) => (fret >= 0 ? openStrings[i] + fret : null)),
    score,
  }
}

/**
 * Finds the barre of a shape. There is one when its lowest fret is held on at
 * least two strings that lie at least two strings apart, and no open or muted
 * string sits between them: a finger lying across the strings presses all of
 * them.
 */
function detectBarre(frets: readonly number[]): Voicing['barre'] {
  const pressed = frets.filter((fret) => fret > 0)
  if (pressed.length < 2) return null
  const fret = Math.min(...pressed)

  const strings = frets.flatMap((f, i) => (f === fret ? [i] : []))
  const fromString = strings[0]
  const toString = strings[strings.length - 1]
  if (strings.length < 2 || toString - fromString < 2) return null

  for (let i = fromString; i <= toString; i++) {
    if (frets[i] < fret) return null
  }
  return { fret, fromString, toString }
}

/** Numbers the fingers of a shape: the barre (if any) is the index finger, the others follow by fret. */
function assignFingers(frets: readonly number[], barre: Voicing['barre']): number[] {
  const fingers = frets.map(() => 0)
  if (barre) {
    frets.forEach((fret, i) => {
      if (fret === barre.fret) fingers[i] = 1
    })
  }
  const stops = frets
    .flatMap((fret, i) => (fret > 0 && fret !== barre?.fret ? [{ string: i, fret }] : []))
    .sort((a, b) => a.fret - b.fret || a.string - b.string)
  stops.forEach((stop, n) => {
    fingers[stop.string] = Math.min((barre ? 2 : 1) + n, 4)
  })
  return fingers
}

/**
 * Puts the chord-book shape first when the search found it, and spreads the
 * remaining shapes over the neck behind it. It cannot simply take its chance
 * in the layout below: B minor's barre chord is only the second-best shape of
 * its fret position, so the layout would push it behind the first round.
 */
function leadWithStandard(
  voicings: Voicing[],
  isStandard: (frets: readonly number[]) => boolean,
  limit: number,
): Voicing[] {
  const at = voicings.findIndex((voicing) => isStandard(voicing.frets))
  if (at < 0) return spreadAcrossNeck(voicings, limit)
  const rest = voicings.filter((_, i) => i !== at)
  return [voicings[at]!, ...spreadAcrossNeck(rest, limit - 1)]
}

/**
 * Picks the shapes to return, the way a chord dictionary lays them out: the
 * best shape from each fret position, starting with the open ones and moving
 * up the neck, then the second-best from each position, and so on. Without
 * this, the result would be a pile of near-identical first-position variants.
 */
function spreadAcrossNeck(voicings: Voicing[], limit: number): Voicing[] {
  // Position 0 groups the shapes that use open strings near the nut.
  const byPosition = new Map<number, Voicing[]>()
  for (const voicing of voicings) {
    const hasOpen = voicing.frets.includes(0)
    const position =
      voicing.baseFret <= 1 || (hasOpen && voicing.baseFret <= 3) ? 0 : voicing.baseFret
    const group = byPosition.get(position)
    if (group) group.push(voicing)
    else byPosition.set(position, [voicing])
  }
  const positions = [...byPosition.keys()].sort((a, b) => a - b)

  const result: Voicing[] = []
  for (let round = 0; result.length < limit; round++) {
    let added = false
    for (const position of positions) {
      const voicing = byPosition.get(position)?.[round]
      if (!voicing) continue // this position has no shape left for this round
      result.push(voicing)
      added = true
      if (result.length >= limit) break
    }
    if (!added) break // every position is used up
  }
  return result
}

/**
 * A voicing as tablature, e.g. "x32010". Muted strings are "x". When a fret
 * has two digits, the numbers are separated by dashes: "8-10-10-9-8-8".
 */
export function tabNotation(voicing: Voicing): string {
  const parts = voicing.frets.map((fret) => (fret < 0 ? 'x' : String(fret)))
  return parts.some((part) => part.length > 1) ? parts.join('-') : parts.join('')
}
