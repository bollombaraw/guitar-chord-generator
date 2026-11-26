# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `UKULELE_STANDARD` and the `tuning` option of `generateChord`: the chords of a ukulele, or of any other tuning, are found and fingered on their own neck. The ukulele has its own chord book, so the shape a chord book prints leads its results as on the guitar.
- The demo picks between a guitar and a ukulele.

### Changed

- The demo shows four shapes per row on a desktop, three on a tablet and two on a phone.

### Fixed

- The demo: a shape above the ninth fret (`10-12-0-0-8-10`) no longer overflows its card and stretches its diagram. The cards had lost 40px on each side to the default margin of a figure, and the tab now shrinks to fit the card.
- The demo: a shape that reaches past the fifth fret (the ukulele's `0037`) is drawn from its lowest fret, with the fret number, instead of squeezed into six or more rows from the nut.

## [0.1.0] - 2026-11-26

Initial release.

### Added

- `generateChord`: finds and ranks the playable voicings of a chord on a guitar in standard tuning, with the shape a chord book prints in the lead.
- `CHORD_QUALITIES` and `findQuality`: the 20 supported chord qualities.
- `tabNotation`: a voicing as tablature.
- `GUITAR_STANDARD` and `NOTE_NAMES` constants.

[Unreleased]: https://github.com/bollombaraw/guitar-chord-generator/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/bollombaraw/guitar-chord-generator/releases/tag/v0.1.0
