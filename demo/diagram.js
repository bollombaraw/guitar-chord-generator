/**
 * Draws a voicing as an SVG chord diagram: vertical strings, horizontal frets,
 * a dot with its finger number on every fretted string, "○" above an open
 * string and "✕" above a muted one. The first string of the tuning is the
 * leftmost line and the last the rightmost, as in every chord book: the low E
 * string and the high e on a guitar, the G string and the A on a ukulele.
 */

const WIDTH = 160
const HEIGHT = 190
const PAD_LEFT = 30 // leaves room for the base-fret label
const PAD_RIGHT = 18
const PAD_TOP = 34 // leaves room for the open and muted markers
const PAD_BOTTOM = 26 // leaves room for the note names
const GRID_WIDTH = WIDTH - PAD_LEFT - PAD_RIGHT
const GRID_HEIGHT = HEIGHT - PAD_TOP - PAD_BOTTOM

export function diagram(voicing) {
  const { frets, fingers, notes, barre } = voicing
  const strings = frets.length

  // Show at least four frets, starting at the nut. A shape that reaches past
  // the fifth fret starts at its own lowest fret, which is then labelled:
  // squeezed between the nut and the bottom of the diagram, six frets or more
  // leave a dot no room of its own.
  const fromNut = voicing.baseFret <= 4 && voicing.topFret <= 5
  const firstFret = fromNut ? 1 : voicing.baseFret
  const fretCount = Math.max(4, voicing.topFret - firstFret + 1)

  const column = (string) => PAD_LEFT + (GRID_WIDTH / (strings - 1)) * string
  const row = (fret) => PAD_TOP + (GRID_HEIGHT / fretCount) * fret

  const parts = []

  if (firstFret === 1) {
    parts.push(line(PAD_LEFT - 2, row(0), WIDTH - PAD_RIGHT + 2, row(0), 'nut'))
  } else {
    parts.push(text(PAD_LEFT - 12, row(0.5) + 4, 'base-fret', String(firstFret)))
  }
  for (let fret = 0; fret <= fretCount; fret++) {
    parts.push(line(PAD_LEFT, row(fret), WIDTH - PAD_RIGHT, row(fret), 'fret'))
  }
  for (let string = 0; string < strings; string++) {
    parts.push(line(column(string), row(0), column(string), row(fretCount), 'string'))
  }

  // Above the strings: ○ marks an open string, ✕ a muted one.
  frets.forEach((fret, string) => {
    if (fret === 0) parts.push(text(column(string), PAD_TOP - 12, 'marker is-open', '○'))
    else if (fret < 0) parts.push(text(column(string), PAD_TOP - 12, 'marker', '✕'))
  })

  if (barre) {
    // One rounded bar from the first to the last string under the finger.
    const left = column(barre.fromString) - 7
    const top = row(barre.fret - firstFret + 0.5) - 7
    const width = column(barre.toString) - column(barre.fromString) + 14
    parts.push(`<rect class="barre" x="${left}" y="${top}" width="${width}" height="14" rx="7" />`)
  }

  frets.forEach((fret, string) => {
    if (fret <= 0) return // open, muted, or handled above
    const x = column(string)
    const y = row(fret - firstFret + 0.5)
    parts.push(`<circle class="dot" cx="${x}" cy="${y}" r="9" />`)
    if (fingers[string]) parts.push(text(x, y + 3.5, 'finger', String(fingers[string])))
  })

  // The note each open or fretted string sounds, without its octave.
  notes.forEach((note, string) => {
    if (note) parts.push(text(column(string), HEIGHT - 8, 'note', note.replace(/-?\d+$/, '')))
  })

  return `<svg class="chord" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Chord diagram">${parts.join('')}</svg>`
}

function line(x1, y1, x2, y2, className) {
  return `<line class="${className}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`
}

function text(x, y, className, content) {
  return `<text class="${className}" x="${x}" y="${y}">${content}</text>`
}
