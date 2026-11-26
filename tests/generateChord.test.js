import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CHORD_QUALITIES,
  GUITAR_STANDARD,
  NOTE_NAMES,
  UKULELE_STANDARD,
  generateChord,
  tabNotation,
} from '../dist/index.js'
import { CHORD_BOOKS, standardShape } from '../dist/standardShapes.js'
import { chordTones, midiOfTuning, pitchOf, requiredNotes } from './helpers.js'

/** The first voicing of a chord, as tablature. Without `tuning`, on a guitar. */
function firstShape(root, quality, tuning) {
  return tabNotation(generateChord(root, quality, { tuning }).voicings[0])
}

test('a chord is described and comes with voicings', () => {
  const c = generateChord('C', 'maj')
  assert.equal(c.name, 'C')
  assert.equal(c.root, 'C')
  assert.equal(c.quality, 'maj')
  assert.equal(c.qualityName, 'Major')
  assert.deepEqual(c.notes, ['C', 'E', 'G'])
  assert.equal(c.voicings.length, 8)
  assert.deepEqual(c.voicings[0].frets, [-1, 3, 2, 0, 1, 0])
  assert.deepEqual(c.voicings[0].notes, [null, 'C3', 'E3', 'G3', 'C4', 'E4'])
  assert.deepEqual(c.voicings[0].midi, [null, 48, 52, 55, 60, 64])
})

test('the first shape is the one a chord book prints', () => {
  const expected = {
    C: 'x32010',
    A: 'x02220',
    E: '022100',
    D: 'xx0232',
    G: '320003',
    Em: '022000',
    Am: 'x02210',
    Dm: 'xx0231',
    F: '133211',
    C7: 'x32310',
    G7: '320001',
    A7: 'x02020',
    E7: '020100',
    D7: 'xx0212',
    Cmaj7: 'x32000',
    Am7: 'x02010',
    Dm7: 'xx0211',
    Cadd9: 'x32030',
    Asus2: 'x02200',
    Dsus4: 'xx0233',
    // Chords without an open shape start with the barre chord nearest the nut.
    B: 'x24442',
    Bm: 'x24432',
    'F#m': '244222',
    Cm: 'x35543',
    Gm: '355333',
    Bm7: 'x24232',
    'A#7': 'x13131',
    F7: '131211',
    Bmaj7: 'x24342',
    // Power chords are root, fifth and octave.
    C5: 'x355xx',
    B5: 'x244xx',
    E5: '022xxx',
  }
  for (const [symbol, shape] of Object.entries(expected)) {
    assert.equal(firstShape(...chordOf(symbol)), shape, symbol)
  }

  // The obscure shapes that used to lead are still there, right behind.
  const bMajor = generateChord('B', 'maj').voicings.map(tabNotation)
  assert.equal(bMajor[1], 'x21402')
})

/** Splits a chord symbol such as "F#m7" into its root and its quality key. */
function chordOf(symbol) {
  const root = symbol.match(/^[A-G][#b]?/)[0]
  const suffix = symbol.slice(root.length)
  return [root, CHORD_QUALITIES.find((q) => q.suffix === suffix).key]
}

test('every chord-book shape is a playable voicing of its chord', () => {
  // The guitar book and the ukulele book.
  assert.deepEqual(
    CHORD_BOOKS.map((book) => Object.keys(book.shapes).length),
    [78, 70],
  )

  for (const { tuning, shapes } of CHORD_BOOKS) {
    const openStrings = midiOfTuning(tuning)

    for (const [symbol, shape] of Object.entries(shapes)) {
      assert.equal(shape.length, tuning.length, `${symbol}: one fret per string`)
      assert.ok(!symbol.includes('b'), `${symbol}: roots are spelled with sharps`)

      const [root, qualityKey] = chordOf(symbol)
      const quality = CHORD_QUALITIES.find((q) => q.key === qualityKey)
      const frets = [...shape].map((ch) => (ch === 'x' ? -1 : Number(ch)))

      // Every note it sounds belongs to the chord, and the required notes are all there.
      const sounded = frets.flatMap((fret, i) => (fret < 0 ? [] : [(openStrings[i] + fret) % 12]))
      const tones = chordTones(root, quality).map((note) => NOTE_NAMES.indexOf(note))
      for (const pc of sounded) assert.ok(tones.includes(pc), `${symbol}: a note outside the chord`)
      for (const note of requiredNotes(root, quality)) {
        assert.ok(sounded.includes(NOTE_NAMES.indexOf(note)), `${symbol}: missing ${note}`)
      }

      // The search finds the shape by itself, so the list only reorders its results.
      const found = generateChord(root, qualityKey, { limit: 1000, tuning }).voicings.find(
        (voicing) => voicing.frets.join(',') === frets.join(','),
      )
      assert.ok(found, `${symbol}: ${shape} is not among the generated shapes`)
      assert.ok(
        Math.max(...found.fingers) <= 4 && found.span <= 4,
        `${symbol}: ${shape} is not playable`,
      )
      // And it leads the list.
      assert.equal(firstShape(root, qualityKey, tuning), shape, `${symbol}: does not lead`)
    }
  }
})

test('the chord-book shape leads, whatever the options', () => {
  // It takes the first place and the list still has the length asked for.
  assert.deepEqual(generateChord('B', 'min', { limit: 1 }).voicings.map(tabNotation), ['x24432'])
  assert.equal(generateChord('B', 'min', { limit: 3 }).voicings.length, 3)
  assert.equal(generateChord('B', 'min', { limit: 30 }).voicings[0].frets.join(','), '-1,2,4,4,3,2')

  // Em7 frets a single string, which other shapes are filtered out for.
  assert.equal(firstShape('E', 'm7'), '020000')

  // A search that cannot reach the shape simply ranks without it.
  const low = generateChord('B', 'min', { maxFret: 3 })
  assert.ok(low.voicings.length > 0)
  assert.ok(!low.voicings.some((voicing) => voicing.frets.join(',') === '-1,2,4,4,3,2'))

  // Chords without a chord-book shape are ranked by the algorithm alone.
  assert.deepEqual(
    standardShape(NOTE_NAMES.indexOf('B'), 'm', GUITAR_STANDARD),
    [-1, 2, 4, 4, 3, 2],
  )
  assert.deepEqual(
    standardShape(NOTE_NAMES.indexOf('A#'), '', GUITAR_STANDARD),
    [-1, 1, 3, 3, 3, 1],
  )
  assert.deepEqual(standardShape(NOTE_NAMES.indexOf('C'), 'dim7', GUITAR_STANDARD), null)
})

test('a ukulele plays the same chords on four strings', () => {
  const ukulele = { tuning: UKULELE_STANDARD }
  const c = generateChord('C', 'maj', ukulele)
  assert.equal(c.name, 'C')
  assert.deepEqual(c.notes, ['C', 'E', 'G'])
  assert.equal(c.voicings.length, 8)

  // The chord book prints 0003: the G, C and E strings open, the root on the A string.
  assert.equal(tabNotation(c.voicings[0]), '0003')
  assert.deepEqual(c.voicings[0].notes, ['G4', 'C4', 'E4', 'C5'])
  assert.deepEqual(c.voicings[0].midi, [67, 60, 64, 72])
  assert.deepEqual(c.voicings[0].fingers, [0, 0, 0, 1])

  // The tuning is re-entrant: the G string sounds higher than its neighbours.
  assert.equal(c.voicings[0].rootInBass, true) // the C string is the lowest note
  const g = generateChord('G', 'maj', ukulele).voicings[0]
  assert.deepEqual(g.notes, ['G4', 'D4', 'G4', 'B4'])
  assert.equal(g.rootInBass, false) // D, the fifth, is the lowest note
})

test('the first shape on a ukulele is the one a ukulele chord book prints', () => {
  const expected = {
    C: '0003',
    D: '2220',
    E: '1402',
    F: '2010',
    G: '0232',
    A: '2100',
    Am: '2000',
    Em: '0432',
    Dm: '2210',
    Fm: '1013',
    C7: '0001',
    G7: '0212',
    A7: '0100',
    E7: '1202',
    Cmaj7: '0002',
    Gmaj7: '0222',
    Amaj7: '1100',
    Fmaj7: '2413',
    Am7: '0000',
    Em7: '0202',
    Dm7: '2213',
    Dsus2: '2200',
    Dsus4: '0230',
    Asus4: '2200',
    Cadd9: '0203',
    // Chords without an open shape start with a movable one near the nut.
    'F#': '3121',
    'G#': '5343',
    B: '4322',
    'C#m': '110x',
    'G#m': '4342',
    Bm: '4222',
    'A#7': '1211',
    B7: '2322',
    'G#maj7': '1333',
    Bmaj7: '4321',
    'A#m7': '1111',
    Bm7: '2222',
  }
  for (const [symbol, shape] of Object.entries(expected)) {
    assert.equal(firstShape(...chordOf(symbol), UKULELE_STANDARD), shape, symbol)
  }

  // The shape the algorithm would rank first is still there, right behind.
  const fMajor = generateChord('F', 'maj', { tuning: UKULELE_STANDARD }).voicings.map(tabNotation)
  assert.equal(fMajor[0], '2010')
  assert.ok(fMajor.slice(1).includes('5510'), '5510 is the best shape of its fret position')
})

test('every voicing of every chord can be played and sounds the chord', () => {
  let checked = 0
  for (const { tuning } of CHORD_BOOKS) {
    const openStrings = midiOfTuning(tuning)
    const instrument = tuning === GUITAR_STANDARD ? 'guitar' : 'ukulele'

    for (const root of NOTE_NAMES) {
      for (const quality of CHORD_QUALITIES) {
        const { voicings } = generateChord(root, quality.key, { limit: 24, tuning })
        assert.ok(
          voicings.length > 0,
          `${root}${quality.suffix} has no voicing on the ${instrument}`,
        )
        const required = requiredNotes(root, quality)
        const tones = chordTones(root, quality)

        for (const voicing of voicings) {
          checked++
          const shape = `${instrument} ${root}${quality.suffix} ${tabNotation(voicing)}`
          const pressed = voicing.frets.filter((fret) => fret > 0)

          // One entry per string, each muted (−1), open (0) or fretted up to the 12th fret.
          assert.equal(voicing.frets.length, tuning.length, `${shape}: one fret per string`)
          for (const fret of voicing.frets) {
            assert.ok(Number.isInteger(fret) && fret >= -1 && fret <= 12, `${shape}: fret ${fret}`)
          }
          assert.ok(voicing.span <= 4, `${shape}: stretch of ${voicing.span} frets`)

          // At most four fingers, with a barre counting as one.
          const fingers = voicing.barre
            ? 1 + pressed.filter((fret) => fret > voicing.barre.fret).length
            : pressed.length
          assert.ok(fingers <= 4, `${shape}: needs ${fingers} fingers`)

          // A finger lying across the strings holds down every string beneath it.
          if (voicing.barre) {
            for (let i = voicing.barre.fromString; i <= voicing.barre.toString; i++) {
              assert.ok(
                voicing.frets[i] >= voicing.barre.fret,
                `${shape}: open string under the barre`,
              )
            }
          }

          // Finger numbers: 0 on open and muted strings, 1 to 4 on fretted ones.
          voicing.frets.forEach((fret, i) => {
            const finger = voicing.fingers[i]
            if (fret <= 0)
              assert.equal(finger, 0, `${shape}: finger on a ${fret < 0 ? 'muted' : 'open'} string`)
            else assert.ok(finger >= 1 && finger <= 4, `${shape}: finger ${finger}`)
          })

          // Every sounding note belongs to the chord, and the required notes are all there.
          const sounding = new Set()
          voicing.frets.forEach((fret, i) => {
            if (fret < 0) {
              assert.equal(voicing.notes[i], null)
              assert.equal(voicing.midi[i], null)
              return
            }
            assert.equal(voicing.midi[i], openStrings[i] + fret, `${shape}: MIDI number`)
            assert.equal(
              voicing.notes[i].replace(/-?\d+$/, ''),
              NOTE_NAMES[(openStrings[i] + fret) % 12],
            )
            sounding.add(pitchOf(voicing.notes[i]))
          })
          for (const note of sounding)
            assert.ok(tones.includes(note), `${shape}: ${note} is not a chord tone`)
          for (const note of required) assert.ok(sounding.has(note), `${shape}: missing ${note}`)
        }
      }
    }
  }
  assert.ok(checked > 4000, `only ${checked} voicings checked`)
})

test('a seventh chord may leave out its fifth, never its third or seventh', () => {
  const c7 = generateChord('C', '7', { limit: 24 })
  // The well-known C7 has no G in it.
  assert.equal(tabNotation(c7.voicings[0]), 'x32310')
  assert.ok(!c7.voicings[0].notes.includes('G3'))

  for (const voicing of c7.voicings) {
    const sounding = voicing.notes.filter(Boolean).map(pitchOf)
    for (const note of ['C', 'E', 'A#'])
      assert.ok(sounding.includes(note), `${tabNotation(voicing)}: missing ${note}`)
  }

  // An altered fifth defines the diminished seventh chord and is never left out.
  for (const voicing of generateChord('C', 'dim7', { limit: 24 }).voicings) {
    assert.ok(
      voicing.notes.some((note) => note && pitchOf(note) === 'F#'),
      `${tabNotation(voicing)}: lost its ♭5`,
    )
  }
})

test('behind the first shape, the shapes spread over the neck', () => {
  const { voicings } = generateChord('C', 'maj', { limit: 12 })
  assert.equal(tabNotation(voicings[0]), 'x32010')

  // The layout takes the best shape from each fret position before any
  // position contributes a second one: open shapes lead, the rest climb the neck.
  const positions = voicings.slice(1, 7).map((voicing) => voicing.baseFret)
  assert.deepEqual(positions, [1, 2, 3, 5, 7, 8])
  assert.equal(tabNotation(voicings[3]), 'x35553')
})

test('the options narrow the search', () => {
  assert.equal(generateChord('C', 'maj', { limit: 3 }).voicings.length, 3)

  const everything = { limit: 1000 }
  const neck = generateChord('C', 'maj', everything).voicings
  const low = generateChord('C', 'maj', { ...everything, maxFret: 5 }).voicings
  assert.ok(low.length < neck.length, 'the first five frets offer fewer shapes than the whole neck')
  assert.ok(low.every((voicing) => voicing.topFret <= 5))

  const narrow = generateChord('F', 'maj', { ...everything, maxSpan: 3 }).voicings
  assert.ok(narrow.length > 0)
  assert.ok(narrow.every((voicing) => voicing.span <= 3))
})

test('roots accept flats and lowercase; notes keep their sharp spelling', () => {
  const bFlat = generateChord('bb', 'min')
  assert.equal(bFlat.name, 'Bbm')
  // Notes are spelled with sharps: B♭, D♭ and F come out as A#, C# and F.
  assert.deepEqual(bFlat.notes, ['A#', 'C#', 'F'])
  const shapes = (chord) => chord.voicings.map(tabNotation)
  assert.deepEqual(shapes(bFlat), shapes(generateChord('A#', 'min')))
})

test('each tuning has its own chord book; any other tuning has none', () => {
  const c = NOTE_NAMES.indexOf('C')
  // The guitar book does not leak onto the ukulele, nor the other way round.
  assert.deepEqual(standardShape(c, '', GUITAR_STANDARD), [-1, 3, 2, 0, 1, 0])
  assert.deepEqual(standardShape(c, '', UKULELE_STANDARD), [0, 0, 0, 3])
  assert.deepEqual(standardShape(c, '', ['G4', 'C4', 'E4', 'A4']), [0, 0, 0, 3])

  // A ukulele with a low G string is not the tuning of the book: the algorithm
  // ranks alone, on the notes it is given.
  const lowG = ['G3', 'C4', 'E4', 'A4']
  assert.equal(standardShape(c, '', lowG), null)
  assert.equal(standardShape(c, '', GUITAR_STANDARD.slice(0, 4)), null)
  const { voicings } = generateChord('C', 'maj', { tuning: lowG })
  assert.ok(voicings.length > 0)
  for (const voicing of voicings) {
    if (voicing.frets[0] >= 0) assert.equal(voicing.midi[0], 55 + voicing.frets[0])
  }
})

test('any tuning can be asked for', () => {
  // A bass guitar: the same search, four strings lower.
  const bass = generateChord('C', 'maj', { tuning: ['E1', 'A1', 'D2', 'G2'] })
  assert.equal(bass.voicings[0].frets.length, 4)
  assert.deepEqual(bass.voicings[0].midi, [null, 36, 40, 43])
  assert.deepEqual(bass.voicings[0].notes, [null, 'C2', 'E2', 'G2'])
  assert.equal(tabNotation(bass.voicings[0]), 'x320')
})

test('unknown roots, qualities, options and tunings are rejected', () => {
  assert.throws(() => generateChord('H', 'maj'), /Unknown root note "H"/)
  assert.throws(() => generateChord('C', 'minor'), /Unknown chord quality "minor"/)
  assert.throws(() => generateChord('C', 'maj', { maxFret: 0 }), RangeError)
  assert.throws(() => generateChord('C', 'maj', { limit: 0 }), RangeError)
  assert.throws(
    () => generateChord('C', 'maj', { tuning: ['X1', 'A1'] }),
    /Unknown note "X1" in the tuning/,
  )
  assert.throws(() => generateChord('C', 'maj', { tuning: ['E2'] }), /at least two strings/)
  assert.throws(() => generateChord('C', 'maj', { tuning: [] }), /at least two strings/)
})

test('tabNotation', () => {
  assert.equal(tabNotation({ frets: [-1, 3, 2, 0, 1, 0] }), 'x32010')
  assert.equal(tabNotation({ frets: [8, 10, 10, 9, 8, 8] }), '8-10-10-9-8-8')
})
