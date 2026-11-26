/**
 * Demo page: pick an instrument and a chord, see its shapes.
 *
 * The page only draws what the library returns. Everything that searches the
 * fretboard lives in ../dist/index.js.
 */

import {
  CHORD_QUALITIES,
  GUITAR_STANDARD,
  NOTE_NAMES,
  UKULELE_STANDARD,
  generateChord,
  tabNotation,
} from '../dist/index.js'
import { diagram } from './diagram.js'

/**
 * The instruments of the demo. GuitarTuner.online, which uses the same
 * generator, shows the chords of each under its own address.
 */
const INSTRUMENTS = [
  {
    name: 'Guitar',
    tuning: GUITAR_STANDARD,
    site: 'https://guitartuner.online/chords/guitar-6',
  },
  {
    name: 'Ukulele',
    tuning: UKULELE_STANDARD,
    site: 'https://guitartuner.online/chords/ukulele',
  },
]

const elements = {
  instrument: document.querySelector('#instrument'),
  root: document.querySelector('#root'),
  quality: document.querySelector('#quality'),
  name: document.querySelector('#chord-name'),
  notes: document.querySelector('#chord-notes'),
  link: document.querySelector('#chord-link'),
  shapes: document.querySelector('#shapes'),
}

function fillSelect(select, options) {
  select.replaceChildren(...options.map(({ value, label }) => new Option(label, value)))
}

/** One card: the diagram, the shape as tablature and its difficulty. */
function shapeCard(voicing) {
  const card = document.createElement('figure')
  card.className = 'shape'
  // A shape above the ninth fret reads "10-12-0-0-8-10", almost three times as
  // wide as "x32010". The style sheet shrinks the tab to the width of the card,
  // so the card tells it how long the line is.
  const tab = tabNotation(voicing)
  card.style.setProperty('--tab-length', tab.length)
  card.innerHTML = `
    ${diagram(voicing)}
    <figcaption class="shape-tab">${tab}</figcaption>
    <span class="shape-difficulty is-${voicing.difficulty}">${voicing.difficulty}</span>`
  return card
}

function showChord() {
  const { tuning, site } = INSTRUMENTS[elements.instrument.selectedIndex]
  const chord = generateChord(elements.root.value, elements.quality.value, { tuning })

  elements.name.textContent = chord.name
  elements.notes.textContent = chord.notes.join(' · ')
  // The site writes sharps as "-sharp" in its addresses: C# major is c-sharp-maj.
  const root = chord.root.toLowerCase().replace('#', '-sharp')
  elements.link.href = `${site}/${root}-${chord.quality}`
  elements.shapes.replaceChildren(...chord.voicings.map(shapeCard))
}

fillSelect(
  elements.instrument,
  INSTRUMENTS.map(({ name }, index) => ({ value: String(index), label: name })),
)
fillSelect(
  elements.root,
  NOTE_NAMES.map((note) => ({ value: note, label: note })),
)
fillSelect(
  elements.quality,
  CHORD_QUALITIES.map((quality) => ({
    value: quality.key,
    label: quality.suffix ? `${quality.name} (${quality.suffix})` : quality.name,
  })),
)
for (const select of [elements.instrument, elements.root, elements.quality]) {
  select.addEventListener('change', showChord)
}

showChord()
