# guitar-chord-generator

[![CI](https://github.com/bollombaraw/guitar-chord-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/bollombaraw/guitar-chord-generator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0a6b5c.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/live%20demo-chord%20shapes-1858ff.svg)](https://bollombaraw.github.io/guitar-chord-generator/demo/)

**Generate every playable shape of a chord on a guitar or a ukulele – with fingerings, in the browser or in Node, with zero dependencies.**

Give it a chord and it searches the fretboard for the ways to play it, then ranks them the way a chord dictionary would: the shape a chord book prints first, the other shapes behind it. It is the chord engine of [GuitarTuner.online](https://guitartuner.online), published as a small, readable library.

- **Found, not looked up.** The generator tries every fret of every string and keeps what sounds the chord. A short list of the shapes chord books print only decides which of them leads.
- **Any tuning.** The instrument is a list of open strings. The guitar and the ukulele come with that list and with their chord book; pass any other – a bass, a baritone ukulele, an open tuning – and the search runs on that neck.
- **Playable by a human hand.** At most four fingers, a stretch of at most four frets, and no shape that needs more than one hand.
- **Fingerings included.** Every shape says which finger goes where, finds the barre, and names the note each string sounds.
- **Small and fast.** About 8 KB gzipped, no dependencies, about 1 ms per chord.

## Table of contents

- [Try it](#try-it)
- [Installation](#installation)
- [Quick start](#quick-start)
- [API](#api)
  - [`generateChord`](#generatechord)
  - [`Chord`](#chord)
  - [`Voicing`](#voicing)
  - [Chord qualities](#chord-qualities)
  - [Tunings](#tunings)
  - [Helpers](#helpers)
- [How it works](#how-it-works)
- [Limitations](#limitations)
- [Related](#related)
- [Contributing](#contributing)
- [License](#license)

## Try it

- **Live demo:** [bollombaraw.github.io/guitar-chord-generator/demo](https://bollombaraw.github.io/guitar-chord-generator/demo) – pick a guitar or a ukulele and any chord, and browse its diagrams. The source is in [`demo/`](demo), including the code that draws the diagrams.
- **On your machine:** run `npm install && npm run build`, serve the repository root with any static file server (for example `npx serve .`) and open `/demo/`.

## Installation

```sh
npm install guitar-chord-generator
```

Until the first release is on npm, install it straight from GitHub:

```sh
npm install github:bollombaraw/guitar-chord-generator
```

The package is ESM only and ships its own TypeScript declarations.

## Quick start

```js
import { generateChord, tabNotation } from 'guitar-chord-generator'

const chord = generateChord('C', 'maj')

chord.name // "C"
chord.notes // ["C", "E", "G"]

for (const voicing of chord.voicings) {
  console.log(tabNotation(voicing), voicing.fingers.join(''))
}
// x32010     032010
// x32013     032014
// x32x53     021043
// x35553     012341
// ...
```

The two arguments are the root note and a chord quality:

```js
import {
  CHORD_QUALITIES,
  UKULELE_STANDARD,
  generateChord,
  tabNotation,
} from 'guitar-chord-generator'

CHORD_QUALITIES.map((quality) => quality.key)
// ["maj", "min", "7", "dim", "aug", "9", "maj7", "m7", ...]

generateChord('A', 'm7').name // "Am7"
generateChord('Bb', '7').name // "Bb7" – flats and lowercase roots are accepted

// The first shape is the one a chord book prints: here the barre chord.
tabNotation(generateChord('B', 'min').voicings[0]) // "x24432"

// The same search on a ukulele. Its arrays have four entries, from the G string to the A string.
const ukuleleC = generateChord('C', 'maj', { tuning: UKULELE_STANDARD })

tabNotation(ukuleleC.voicings[0]) // "0003"
ukuleleC.voicings[0].notes // ["G4", "C4", "E4", "C5"]
```

## API

Everything is a named export of the package root.

```ts
import {
  CHORD_QUALITIES,
  findQuality,
  generateChord,
  GUITAR_STANDARD,
  NOTE_NAMES,
  tabNotation,
  UKULELE_STANDARD,
} from 'guitar-chord-generator'
```

### `generateChord`

```ts
generateChord(root: string, quality: string, options?: GenerateChordOptions): Chord
```

Throws a `RangeError` for an unknown root, quality or tuning, so a typo cannot pass silently.

`GenerateChordOptions`

| Option    | Default           | Meaning                                                                                                    |
| --------- | ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `tuning`  | `GUITAR_STANDARD` | The instrument: the notes of its open strings, from the string a chord diagram draws leftmost to the last. |
| `maxFret` | `12`              | Highest fret a finger may use.                                                                             |
| `maxSpan` | `4`               | Largest distance between the lowest and highest fretted fret.                                              |
| `limit`   | `8`               | Maximum number of voicings returned.                                                                       |

### `Chord`

| Field         | Type        | Example                                                                                      |
| ------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `name`        | `string`    | `"Am7"`                                                                                      |
| `root`        | `string`    | `"A"`                                                                                        |
| `quality`     | `string`    | `"m7"` – a key of `CHORD_QUALITIES`                                                          |
| `qualityName` | `string`    | `"Minor 7"`                                                                                  |
| `notes`       | `string[]`  | `["A", "C", "E", "G"]`                                                                       |
| `voicings`    | `Voicing[]` | The shapes, up to `limit` of them. The first is the chord-book shape when the chord has one. |

Notes are spelled with sharps: the third of B♭ minor is reported as `C#`.

### `Voicing`

Arrays have one entry per string, **from the string a chord diagram draws leftmost to the last**: on a guitar from the low E string to the high e, on a ukulele from the G string to the A.

| Field        | Type                                     | Meaning                                                                  |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------ |
| `frets`      | `number[]`                               | Fret of each string. `−1` is muted, `0` is open.                         |
| `fingers`    | `number[]`                               | Finger for each string: `1` index, `4` little finger, `0` open or muted. |
| `baseFret`   | `number`                                 | Lowest fret that is held down.                                           |
| `topFret`    | `number`                                 | Highest fret that is held down.                                          |
| `span`       | `number`                                 | Distance between `baseFret` and `topFret`.                               |
| `barre`      | `{ fret, fromString, toString } \| null` | The barre, when one finger lies across several strings.                  |
| `difficulty` | `'easy' \| 'medium' \| 'hard'`           | Rough estimate from the stretch and the number of fingers.               |
| `rootInBass` | `boolean`                                | The lowest sounding note is the root of the chord.                       |
| `notes`      | `(string \| null)[]`                     | Note each string sounds, with its octave: `"E3"`. `null` when muted.     |
| `midi`       | `(number \| null)[]`                     | MIDI number of that note, for playing it with Web Audio.                 |
| `score`      | `number`                                 | How hard the shape is. Lower is easier; compare within one chord only.   |

### Chord qualities

`CHORD_QUALITIES` holds the 20 supported qualities: major, minor, dominant 7, diminished, augmented, 9, major 7, minor 7, the two altered dominants `7♯5` and `7♭5`, 6, minor 6, half-diminished, diminished 7, sus2, sus4, add9, major 9, minor 9 and power chords.

```ts
interface ChordQuality {
  key: string // "m7"
  name: string // "Minor 7"
  suffix: string // "m7", as in "Am7"
  intervals: number[] // [0, 3, 7, 10] – semitones above the root
}

findQuality(key) // the quality with that key, or undefined
```

### Tunings

A tuning is the list of the notes of the open strings, from the string a chord diagram draws leftmost to the last.

| Export             | Tuning                         | Strings                                |
| ------------------ | ------------------------------ | -------------------------------------- |
| `GUITAR_STANDARD`  | Guitar, standard               | `["E2", "A2", "D3", "G3", "B3", "E4"]` |
| `UKULELE_STANDARD` | Ukulele, standard (re-entrant) | `["G4", "C4", "E4", "A4"]`             |

```ts
// A ukulele in its standard tuning, "high G".
generateChord('C', 'maj', { tuning: UKULELE_STANDARD })

// Any other neck works too: here a ukulele with a low G string.
generateChord('C', 'maj', { tuning: ['G3', 'C4', 'E4', 'A4'] })
```

The ukulele's tuning is re-entrant: its G string sounds higher than the C and E strings next to it, so the lowest note of a chord is not on the first string. The generator knows: `rootInBass` and the ranking go by pitch.

### Helpers

| Export                 | Meaning                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `tabNotation(voicing)` | The shape as tablature: `"x32010"`, or `"8-10-10-9-8-8"` when a fret has two digits. |
| `NOTE_NAMES`           | The twelve notes, spelled with sharps – ready-made options for a root picker.        |

## How it works

1. **Candidates.** For each string, the generator works out which frets sound a note of the chord. Everything else is skipped before the search starts.
2. **Search.** It walks from the low E string to the high e string and tries on each one every candidate fret, or muting it. Two rules cut the search short: a stretch wider than `maxSpan` is abandoned, and so is a shape that already needs more than four fingers.
3. **Filtering.** A complete shape is kept when it sounds every note the chord needs, has at least three strings ringing (two for a power chord), and holds down at least two strings. As in chord books, the fifth of a four-note chord may be missing: the familiar C7 (`x32310`) has no G.
4. **Ranking.** Each shape gets a score. Narrow stretches, open strings near the nut and the root in the bass lower it; muted strings in the middle of a shape, distance from the nut and wide stretches raise it.
5. **Spreading.** The best shape from each fret position is taken first, open shapes leading and the rest climbing the neck. Without this step the result would be a pile of near-identical first-position variants.
6. **The chord-book shape.** The algorithm cannot tell a famous chord from an obscure one that contains the same notes: both are "a few fingers near the nut". On its own it ranked B minor on the guitar as `x20402` before the barre chord every player knows, and C major on the ukulele as `0037` before the `0003` every player learns. So [`src/standardShapes.ts`](src/standardShapes.ts) holds a chord book per tuning. The guitar's lists the open chords, and for every other root the barre chord nearest the nut, for the major, minor, dominant 7, major 7 and minor 7 chords, plus the power chords and a few suspended chords. The ukulele's lists, for the same five families and every root, the shape its chord books print first, plus a few suspended and added-tone chords. When the search finds one of them, it goes first and the other shapes follow in the order above.

The search is exhaustive within the limits, so every shape comes out of the fretboard itself and the library works for any of the 240 root and quality combinations, on any tuning. The chord book only decides which shape leads.

## Limitations

- **A chord book for two tunings.** The shapes that lead the results are listed for the standard tunings of the guitar and the ukulele. Any other tuning is searched the same way, but ranked by the algorithm alone: on a ukulele with a low G string, C major starts with `5037` rather than `0003`.
- **Every string multiplies the search time.** The generator tries every combination of frets. A guitar or a ukulele takes about a millisecond; a 12-string guitar takes about a second.
- **Only the common chords have a chord-book shape.** For the others (diminished, augmented, sixth and ninth chords, for example) the first shape is whatever the algorithm ranks highest, which may be an unusual one.
- **Difficulty is an estimate.** It looks at the stretch and the finger count; it cannot see that an open string next to the 10th fret is a long reach.
- **Fingerings are suggestions.** They follow a simple rule – the barre is the index finger, the others follow by fret – which is right for most shapes but not a substitute for a teacher.
- **No voice leading.** Each chord is generated on its own; the library does not know which chord comes next.

## Related

- [browser-pitch-detector](https://github.com/bollombaraw/browser-pitch-detector) – the sibling library that finds the pitch of a string from the microphone. Together, the two are a complete tuner with chord diagrams.

## Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to set up the project and what a pull request should contain.

## License

[MIT](LICENSE) © 2026 bollombaraw
