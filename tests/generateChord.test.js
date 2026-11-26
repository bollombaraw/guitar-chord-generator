import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CHORD_QUALITIES, NOTE_NAMES, generateChord, tabNotation } from '../dist/index.js'
import { STANDARD_SHAPES, standardShape } from '../dist/standardShapes.js'
import { OPEN_STRINGS, chordTones, pitchOf, requiredNotes } from './helpers.js'

/** The first voicing of a chord, as tablature. */
function firstShape(root, quality) {
  return tabNotation(generateChord(root, quality).voicings[0])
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
  const shapes = Object.entries(STANDARD_SHAPES)
  assert.equal(shapes.length, 78)

  for (const [symbol, shape] of shapes) {
    assert.equal(shape.length, 6, `${symbol}: six strings`)
    assert.ok(!symbol.includes('b'), `${symbol}: roots are spelled with sharps`)

    const [root, qualityKey] = chordOf(symbol)
    const quality = CHORD_QUALITIES.find((q) => q.key === qualityKey)
    const frets = [...shape].map((ch) => (ch === 'x' ? -1 : Number(ch)))

    // Every note it sounds belongs to the chord, and the required notes are all there.
    const sounded = frets.flatMap((fret, i) => (fret < 0 ? [] : [(OPEN_STRINGS[i] + fret) % 12]))
    const tones = chordTones(root, quality).map((note) => NOTE_NAMES.indexOf(note))
    for (const pc of sounded) assert.ok(tones.includes(pc), `${symbol}: a note outside the chord`)
    for (const note of requiredNotes(root, quality)) {
      assert.ok(sounded.includes(NOTE_NAMES.indexOf(note)), `${symbol}: missing ${note}`)
    }

    // The search finds the shape by itself, so the list only reorders its results.
    const found = generateChord(root, qualityKey, { limit: 1000 }).voicings.find(
      (voicing) => voicing.frets.join(',') === frets.join(','),
    )
    assert.ok(found, `${symbol}: ${shape} is not among the generated shapes`)
    assert.ok(
      Math.max(...found.fingers) <= 4 && found.span <= 4,
      `${symbol}: ${shape} is not playable`,
    )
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
  assert.deepEqual(standardShape(NOTE_NAMES.indexOf('B'), 'm'), [-1, 2, 4, 4, 3, 2])
  assert.deepEqual(standardShape(NOTE_NAMES.indexOf('A#'), ''), [-1, 1, 3, 3, 3, 1])
  assert.deepEqual(standardShape(NOTE_NAMES.indexOf('C'), 'dim7'), null)
})

test('every voicing of every chord can be played and sounds the chord', () => {
  let checked = 0
  for (const root of NOTE_NAMES) {
    for (const quality of CHORD_QUALITIES) {
      const { voicings } = generateChord(root, quality.key, { limit: 24 })
      assert.ok(voicings.length > 0, `${root}${quality.suffix} has no voicings`)
      const required = requiredNotes(root, quality)
      const tones = chordTones(root, quality)

      for (const voicing of voicings) {
        checked++
        const shape = `${root}${quality.suffix} ${tabNotation(voicing)}`
        const pressed = voicing.frets.filter((fret) => fret > 0)

        // Six strings, each muted (−1), open (0) or fretted up to the 12th fret.
        assert.equal(voicing.frets.length, 6)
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
          assert.equal(voicing.midi[i], OPEN_STRINGS[i] + fret, `${shape}: MIDI number`)
          assert.equal(
            voicing.notes[i].replace(/-?\d+$/, ''),
            NOTE_NAMES[(OPEN_STRINGS[i] + fret) % 12],
          )
          sounding.add(pitchOf(voicing.notes[i]))
        })
        for (const note of sounding)
          assert.ok(tones.includes(note), `${shape}: ${note} is not a chord tone`)
        for (const note of required) assert.ok(sounding.has(note), `${shape}: missing ${note}`)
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

test('unknown roots, qualities and options are rejected', () => {
  assert.throws(() => generateChord('H', 'maj'), /Unknown root note "H"/)
  assert.throws(() => generateChord('C', 'minor'), /Unknown chord quality "minor"/)
  assert.throws(() => generateChord('C', 'maj', { maxFret: 0 }), RangeError)
  assert.throws(() => generateChord('C', 'maj', { limit: 0 }), RangeError)
})

test('tabNotation', () => {
  assert.equal(tabNotation({ frets: [-1, 3, 2, 0, 1, 0] }), 'x32010')
  assert.equal(tabNotation({ frets: [8, 10, 10, 9, 8, 8] }), '8-10-10-9-8-8')
})
