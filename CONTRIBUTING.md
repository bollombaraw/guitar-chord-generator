# Contributing to guitar-chord-generator

Thanks for taking the time to contribute. Bug reports, documentation fixes and pull requests are all welcome.

## Ways to help

- **Report a bug.** Open an issue with the [bug report form](https://github.com/bollombaraw/guitar-chord-generator/issues/new?template=bug_report.yml). Name the chord and the shape that looks wrong, and say what you expected.
- **Suggest a change.** Open an issue with the [feature request form](https://github.com/bollombaraw/guitar-chord-generator/issues/new?template=feature_request.yml) before writing a large change, so we can agree on the approach.
- **Send a pull request.** Follow the steps below.

## Development setup

You need [Node.js](https://nodejs.org) 22 or newer and npm.

```sh
git clone https://github.com/bollombaraw/guitar-chord-generator.git
cd guitar-chord-generator
npm install
npm test
```

`npm install` also builds the library into `dist/`, because the tests and the demo import the built files.

| Command                | What it does                              |
| ---------------------- | ----------------------------------------- |
| `npm run build`        | Compiles `src/` to JavaScript in `dist/`. |
| `npm test`             | Builds, then runs the tests in `tests/`.  |
| `npm run lint`         | Checks the code with ESLint.              |
| `npm run format`       | Reformats every file with Prettier.       |
| `npm run format:check` | Fails when a file is not formatted.       |

To try the demo page, build the library, serve the repository root with any static file server (`npx serve .`) and open `/demo/`.

## Project layout

```text
src/
  generateChord.ts  the search over the fretboard, ranking and fingerings
  qualities.ts      the chord qualities and their intervals
  standardShapes.ts  the shapes chord books print; they lead the results
  notes.ts          note names and their position in the octave
  tunings.ts        the open strings of the guitar and the ukulele
  index.ts          public API
tests/              tests, run with node:test
demo/               chord browser that uses the built library
```

## Guidelines

- **Keep the code simple.** This project exists to be read. Prefer a clear loop over a clever one, and explain anything that is not obvious in a comment.
- **Write comments and documentation in English.**
- **Do not add dependencies.** The library has none, and that is a feature.
- **Add a test for every change in behaviour.** Tests live in `tests/` and import from `../dist/index.js`. A change to the ranking needs a test that fails without it.
- **Do not add shapes to `src/standardShapes.ts` casually.** It holds the shapes chord books print, and each one is checked by a test against the notes of its chord.
- **Keep the public API small.** A new export is a promise to keep it working, so make sure it is needed.
- **Write commit messages in the [Conventional Commits](https://www.conventionalcommits.org) format**, for example `fix: rank the barre chord of B major before its open variant`.

## Pull requests

1. Fork the repository and create a branch for your change.
2. Make your change and add tests for it.
3. Run `npm run lint`, `npm run format` and `npm test`.
4. Update `CHANGELOG.md` under _Unreleased_ and the README if the behaviour or the API changed.
5. Open the pull request and fill in the template.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).

## Releasing

Maintainers release a new version like this:

1. Move the changes from _Unreleased_ in `CHANGELOG.md` to a new section with the version and the date.
2. Run `npm version <patch | minor | major>`. It updates `package.json`, creates a commit and a tag such as `v0.1.1`.
3. Run `npm publish` and push the commit and the tag: `git push --follow-tags`.

Versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html): a breaking API change needs a new major version.
