# Changelog

## 1.5.0 — 2026-12-31

- **New: a legend in the studio.** Under the preview, it says what satellites, moons, the mothership
  and the stars stand for, with your own figures and what comes next. The README has a short one too.
- A clear button to the repository at the top of the studio.
- The studio, the README and the guide no longer say "constellation", because people looked for
  stars. The workflow keeps its name, and images already on a profile do not change.
- The studio says when GitHub did not give a figure, instead of counting stars as zero.
- The Install button always shows, on large screens too.

## 1.4.1 — 2026-12-30

- The profile workflow no longer fails when you edit your README while it saves the image: it
  tries again. To get this on an existing profile, copy your workflow again from the studio.

## 1.4.0 — 2026-12-30

- **New: the mothership.** From 2,500 points, your activity builds one great ship, section by
  section, up to a golden flagship at 100,000 points. It crosses the scene in front of your world,
  turns round, and comes back behind it.
- **New: moons.** Pull requests bring up to three moons, in the colours of your world: with the
  first one, then at 100 and 1,500.
- **At most 8 satellites, instead of 21.** Beyond that they hid one another. Accounts with 1,800
  points or more show fewer satellites than before. Points do not change, and the first 8
  satellites arrive at the same time as before.
- Satellites are spread over the four orbits sooner, two on each.
- Command line: a `--config` file that allows more than 8 satellites must now set
  `satellitesPerOrbit` and `satelliteThresholds` too.

## 1.3.0 — 2026-12-30

- Smoother motion: planets have twice as many frames and turn faster, and satellites fly about
  a pixel at a time.
- Much lighter for the computers that show it: everything now moves on one clock, 16 times per
  second. In Firefox, a constellation takes 2.4 to 3.2 times less processor time.
- GIFs play at the same pace, and keep their exact colors with a full fleet.
- **Removed:** the `synthwave` preset and theme. A workflow that uses one of them must pick
  another. `preset: random` may draw a new look for a few people.
- Only the picture at the top of the README moves; a dozen at once kept computers busy.
- The action no longer fails in a repository whose `package.json` names npm without a lock file.
- The studio says so when a browser protects drawings from being read, instead of saving a
  scrambled GIF.

## 1.2.0 — 2026-12-30

- **Share** in the studio also downloads your constellation as a looping GIF, for places that
  do not play SVG.
- The first run no longer fails when GitHub has a short outage: the action tries again.
- Accounts with a long history are read several years at a time, so their runs are shorter.
- The action and the profile workflow no longer use the deprecated Node.js 20. To remove the
  warning from an existing profile, change `actions/checkout@v4` to `@v7` in its `orbit.yml`.
- On GitHub Marketplace, the action is called **Git Orbit Profile**.

## 1.1.0 — 2026-12-30

- The studio shows your own constellation as soon as you type your username: the exact one
  when git-orbit is on your profile, an estimate from public activity otherwise.
- **Share** copies a link that shows your constellation and invites people to make theirs.
- The profile workflow uses `mowhry/git-orbit@v1`. If yours still says `@master`, change it to
  `@v1`, or copy it again from the studio.
- A release now publishes the action and the studio together.

## 1.0.0 — 2026-12-30

- Studio: a web page to design a constellation with a live preview, share the look as a
  link, and install or update it on GitHub. It runs the engine in the browser.
- Links to the studio show a picture when shared, and the README line it gives links back to
  it, so that visitors of a profile can make their own.
- Accounts with a trailing or double hyphen in their name are accepted, and organizations
  get a clear message.
- This repository no longer draws its owner's constellation: every profile, including
  `mowhry/mowhry`, runs its own workflow.
- Private contributions count, one point each, when your profile shows them.
- The profile workflow no longer fails when you edit your README while it is drawing.
- Choose the central body: Earth, Moon, Mars, Jupiter, Saturn, an ice giant, a lava
  world, an alien world, a star, a black hole, a wormhole, or a pulsar, all animated.
- Eight kinds of spacecraft with four levels each, eight liveries, any hex colour, and
  mixed fleets.
- Four new backgrounds, three skies, and dashed, solid, or hidden orbits.
- Eight presets, plus `random` for a look drawn from the username.
- Rewritten README: pick a look from pictures, install in three steps, browse the
  catalogue. The profile workflow redraws the image as soon as its style changes.
- Style options are available in the CLI, the GitHub Action, and the HTTP endpoint.
  Without any option, the output is unchanged.
- All documentation is now in English.

## 0.1.0 — 2026-11-01

- Deterministic pixel-art constellations, exported as static or animated SVGs.
- Rotating Earth, four inclined orbital planes, and four CubeSat designs.
- Configurable progression, capped at 21 satellites, with demo stages at 1, 8, 14, and
  21 satellites.
- Stars, communications, and temporary activity tied to GitHub metrics.
- Cumulative history collection, persistent cache, and fallback during API outages.
- Local CLI, HTTP endpoint, and composite action without runtime dependencies.
- Daily generation and instructions for embedding in a profile README.
