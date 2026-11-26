/**
 * Demo page: pick a chord, see its shapes.
 *
 * The page only draws what the library returns. Everything that searches the
 * fretboard lives in ../dist/index.js.
 */

import { CHORD_QUALITIES, NOTE_NAMES, generateChord, tabNotation } from '../dist/index.js'
import { diagram } from './diagram.js'

/** The chord library of GuitarTuner.online, which uses the same generator. */
const SITE = 'https://guitartuner.online/chords/guitar-6'

const elements = {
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
  // Shapes above the ninth fret need two-digit frets and a wider line.
  const tab = tabNotation(voicing)
  const tabClass = tab.length > 8 ? 'shape-tab is-long' : 'shape-tab'
  card.innerHTML = `
    ${diagram(voicing)}
    <figcaption class="${tabClass}">${tab}</figcaption>
    <span class="shape-difficulty is-${voicing.difficulty}">${voicing.difficulty}</span>`
  return card
}

function showChord() {
  const chord = generateChord(elements.root.value, elements.quality.value)

  elements.name.textContent = chord.name
  elements.notes.textContent = chord.notes.join(' · ')
  // The site writes sharps as "-sharp" in its addresses: C# major is c-sharp-maj.
  const root = chord.root.toLowerCase().replace('#', '-sharp')
  elements.link.href = `${SITE}/${root}-${chord.quality}`
  elements.shapes.replaceChildren(...chord.voicings.map(shapeCard))
}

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
elements.root.addEventListener('change', showChord)
elements.quality.addEventListener('change', showChord)

showChord()
