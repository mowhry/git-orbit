# Contributing to Git Orbit

You need Node.js 22 or later and npm.

```sh
npm ci
npm test
npm run demo
```

Tests use mocked GitHub responses: no token or external account is required. To try
real data collection, set `GITHUB_TOKEN`, then run
`npm run generate -- YOUR-USERNAME --output orbit.svg`.

## Where things are

```text
src/github/        GitHub collection, normalization, and caching
src/progression/   Activity-to-visual-state mapping
src/style.ts       Style options, presets, and validation
src/renderer/      Central bodies, satellites, liveries, skies, and SVG output
studio/            The web page that designs a constellation
scripts/art/       Source drawings, one file per body or spacecraft
assets/            Exported pixel artwork and animation frames
fixtures/          Sample activity data
examples/          Generated scenes and the profile workflow
tests/             Progression, rendering, API, cache, CLI, and repository tests
```

The engine has no runtime dependency. `npm run studio` serves the studio on
`http://127.0.0.1:4000/`.

## Changing the rendering

The pipeline stays separated: collection → normalized metrics → progression → SVG
scene. Keep colours limited, pixels crisp, and images readable at 800 × 400. Do not add
counters or statistics panels to constellations.

Rendering must be deterministic. Every variation uses the username as its seed, never
`Math.random()`. Stars do not create satellites, inactivity does not remove earned
hardware, and the cap stays at 8 satellites: the mothership (`scripts/art/mothership.mjs`)
and the moons (`moons.mjs`, which needs the colours of every new body) show what comes after.

Source drawings live in `scripts/art/`, one file per body or spacecraft:

- **Body** (`bodies/`): exports `label`, `width`, `height`, `frameCount`, `duration`, and
  `frame(index)`, which returns a grid of colours. The animation must loop, `frame(0)`
  is the still image, each frame lasts a whole number of 1/16 s, and the PNG sheet (two
  lines of frames) stays under 75 kB and within 6912 px.
- **Spacecraft** (`satellites/`): exports `led` and `draw(tier, r)` for the four levels,
  on a 34 × 24 grid. Use only the `HULL` colours from `palette.mjs`: liveries replace
  them at render time. Add `directional = true` if the craft has a front, drawn facing
  right: it turns around when it travels left.

Then add the name to `scripts/build-assets.mjs`. It appears in the help, validation,
tests, and gallery. `docs/GUIDE.md` is updated by hand, and a test checks that it lists
every value. Do not use `Math.pow` or `Math.exp` in a drawing: their results can vary between
Node versions.

Liveries are in `src/renderer/liveries.ts`, backgrounds in `themes.ts`, skies in
`sky.ts`, and presets in `src/style.ts`. The look without any option is the project's
identity: it must stay byte-identical.

The studio (`studio/`) runs the compiled engine in the browser, so everything reachable
from `studio/studio.ts` must stay free of Node APIs; `npm run site` fails otherwise. New
values appear there on their own. The **Release** workflow publishes it. It reads real activity through `studio/activity.ts`.

After changing assets:

```sh
npm run assets
npm run demo
npm test
npm run verify:generated # after committing the generated files
```

Include the SVGs, the animation PNGs, `src/renderer/assets.generated.ts`, and the
regenerated examples in the same commit. Compare the gallery on light and dark
backgrounds. For an animation, also check static mode and reduced motion in the browser.
The test snapshots are the static SVGs in `examples/constellations/`.

## Proposing a change

Open an issue with the expected behaviour, the observed behaviour, and, if possible, a
minimal fixture without private data. For a pull request, describe the visible result
and the checks you ran. Any additional dependency must meet a concrete need.

CI checks the tests and the reproducibility of assets. Demo scenes live in
`examples/constellations/`, `examples/presets/`, and `examples/styles/`.

PNG compression uses `fflate`, pinned in `package-lock.json`: Node's native compression
can differ between zlib and zlib-ng. This dependency is only used to build the assets,
not to run the engine.
