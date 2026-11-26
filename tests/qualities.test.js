import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CHORD_QUALITIES,
  GUITAR_STANDARD,
  NOTE_NAMES,
  UKULELE_STANDARD,
  findQuality,
} from '../dist/index.js'

test('the built-in tunings and notes', () => {
  assert.deepEqual(GUITAR_STANDARD, ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  // Re-entrant: the G string is tuned above the C and E strings.
  assert.deepEqual(UKULELE_STANDARD, ['G4', 'C4', 'E4', 'A4'])
  assert.equal(NOTE_NAMES.length, 12)
  assert.equal(NOTE_NAMES[1], 'C#')
})

test('the chord qualities', () => {
  assert.equal(CHORD_QUALITIES.length, 20)
  assert.equal(new Set(CHORD_QUALITIES.map((quality) => quality.key)).size, 20, 'keys are unique')

  const minor7 = findQuality('m7')
  assert.equal(minor7.name, 'Minor 7')
  assert.equal(minor7.suffix, 'm7')
  assert.deepEqual(minor7.intervals, [0, 3, 7, 10])
  assert.equal(findQuality('nope'), undefined)

  for (const quality of CHORD_QUALITIES) {
    assert.equal(quality.intervals[0], 0, `${quality.key} starts at the root`)
    for (const interval of quality.intervals) {
      assert.ok(
        Number.isInteger(interval) && interval >= 0 && interval <= 14,
        `${quality.key}: ${interval}`,
      )
    }
  }
})
