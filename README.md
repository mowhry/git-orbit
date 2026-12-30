# git-orbit

> Pick your world, from Earth to a black hole, and watch your GitHub activity orbit it.

**A living pixel-art scene for your GitHub profile.** Choose one of twelve worlds and the fleet
that flies around it. Your satellites appear and evolve as you commit, review, and open pull
requests.

[![Tests](https://github.com/mowhry/git-orbit/actions/workflows/ci.yml/badge.svg)](https://github.com/mowhry/git-orbit/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[![A black hole surrounded by golden probes](examples/presets/interstellar.svg)](https://mowhry.github.io/git-orbit/)

Free, no server, no token to create: GitHub Actions redraws your image every day and
commits it to your profile repository.

### [See yours in the studio →](https://mowhry.github.io/git-orbit/)

[![The studio: a live preview, install steps, and every planet to choose from](docs/studio.png)](https://mowhry.github.io/git-orbit/)

Type your username to see your own constellation, click on what you like, and let the studio
fill in the file for you. Come back any time to change your look, or share it with a link or a GIF. Prefer to do it by hand? Everything is below.

**[1. Pick a look](#1-pick-a-look)** ·
**[2. Add it to your profile](#2-add-it-to-your-profile)** ·
**[3. Make it yours](#3-make-it-yours)** ·
**[How it grows](#how-it-grows)** ·
**[Help](#help)**

## 1. Pick a look

Each preset is a complete style. Remember the name of the one you like.

<table>
  <tr>
    <td align="center"><img src="examples/presets/interstellar.svg" width="400" alt="Black hole, golden probes, nebula"><br><code>preset: interstellar</code><br><sub>Black hole, golden probes, nebula</sub></td>
    <td align="center"><img src="examples/presets/warp.svg" width="400" alt="Wormhole, mixed fleet, galaxy"><br><code>preset: warp</code><br><sub>Wormhole, mixed fleet, galaxy</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="examples/presets/synthwave.svg" width="400" alt="Saturn, neon sputniks, retro horizon"><br><code>preset: synthwave</code><br><sub>Saturn, neon sputniks, retro horizon</sub></td>
    <td align="center"><img src="examples/presets/invasion.svg" width="400" alt="Alien world, flying saucers, aurora"><br><code>preset: invasion</code><br><sub>Alien world, flying saucers, aurora</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="examples/presets/red-planet.svg" width="400" alt="Mars, crimson rockets"><br><code>preset: red-planet</code><br><sub>Mars, crimson rockets</sub></td>
    <td align="center"><img src="examples/presets/lighthouse.svg" width="400" alt="Pulsar, space telescopes, nebula"><br><code>preset: lighthouse</code><br><sub>Pulsar, space telescopes, nebula</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="examples/presets/moonshot.svg" width="400" alt="Moon, astronauts, meteors"><br><code>preset: moonshot</code><br><sub>Moon, astronauts, meteors</sub></td>
    <td align="center"><img src="examples/presets/inferno.svg" width="400" alt="Lava world, golden stations, meteors"><br><code>preset: inferno</code><br><sub>Lava world, golden stations, meteors</sub></td>
  </tr>
</table>

Two more: `classic` is the original Earth with its CubeSats, on a transparent background,
and `random` draws a look from your username. It is yours, and it stays the same every day.

*Previews use sample activity. Yours starts with the satellites you have earned.*

## 2. Add it to your profile

You only need a browser. The [studio](https://mowhry.github.io/git-orbit/) opens GitHub with step B already filled
in; these are the same steps by hand.

**A. Open your profile repository.** It is the public repository named exactly like your
username: `YOUR-USERNAME/YOUR-USERNAME`. If you do not have one,
[create it](https://github.com/new) and tick **Add a README file**.

**B. Create the workflow.** In that repository, choose **Add file → Create new file**, name
it `.github/workflows/orbit.yml`, and paste this:

```yaml
name: Grow my constellation

on:
  push:
    branches: [main, master]
    paths: ['.github/workflows/orbit.yml'] # Redraw as soon as you change your style.
  schedule:
    - cron: '23 3 * * *' # And once a day; GitHub may start it a few hours late.
  workflow_dispatch:

permissions:
  contents: write

concurrency:
  group: git-orbit-${{ github.ref }}
  cancel-in-progress: false

jobs:
  orbit:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          ref: ${{ github.ref_name }}
      - uses: mowhry/git-orbit@v1
        with:
          username: ${{ github.repository_owner }}
          output-dir: output
          # ---- Your style ----
          preset: classic
          # body: black-hole
          # satellites: ufo
          # colors: 'ff8800'
          # theme: midnight
          # sky: nebula
          # orbits: dashes
      - name: Save the constellation
        shell: bash
        run: |
          git config user.name 'github-actions[bot]'
          git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
          git add -- output/orbit.svg output/orbit-static.svg output/.orbit-state
          if ! git diff --cached --quiet; then
            git commit -m 'chore: grow my constellation'
            git pull --rebase # You may have edited your README in the meantime.
            git push
          fi
```

Replace `classic` with the preset you picked, then **commit**. The first image is drawn
right away: follow it in the **Actions** tab. It usually takes less than a minute.

**C. Show the image.** Once the run is green, edit your profile `README.md` and add:

```md
[![My GitHub constellation](output/orbit.svg)](https://mowhry.github.io/git-orbit/)
```

The image links to the studio, so that visitors can make their own. For the image alone, use
`![My GitHub constellation](output/orbit.svg)`.

That's it. Your constellation now updates itself every day.

## 3. Make it yours

The easy way: design your new look in the [studio](https://mowhry.github.io/git-orbit/), then follow its two update steps.

By hand: edit `.github/workflows/orbit.yml` on GitHub, change the lines under **Your style**, and
commit. The image is redrawn automatically.

Start from a preset and change only what you want, or combine the options freely. An option
you set yourself always wins over the preset. Remove the `#` at the start of a line to turn
it on:

```yaml
          # ---- Your style ----
          preset: interstellar
          satellites: astronaut
          colors: 'ff8800'
```

Changing your style never affects your progress.

### `body`: what your satellites orbit

<table>
  <tr>
    <td align="center"><img src="assets/earth/earth.svg" width="108" height="108" alt="Earth"><br><code>earth</code></td>
    <td align="center"><img src="assets/bodies/moon.svg" width="108" height="108" alt="Moon"><br><code>moon</code></td>
    <td align="center"><img src="assets/bodies/mars.svg" width="108" height="108" alt="Mars"><br><code>mars</code></td>
    <td align="center"><img src="assets/bodies/jupiter.svg" width="108" height="108" alt="Jupiter"><br><code>jupiter</code></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/bodies/saturn.svg" width="192" height="108" alt="Saturn"><br><code>saturn</code></td>
    <td align="center"><img src="assets/bodies/neptune.svg" width="144" height="108" alt="Ice giant"><br><code>neptune</code></td>
    <td align="center"><img src="assets/bodies/lava.svg" width="108" height="108" alt="Lava world"><br><code>lava</code></td>
    <td align="center"><img src="assets/bodies/alien.svg" width="108" height="108" alt="Alien world"><br><code>alien</code></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/bodies/sun.svg" width="144" height="144" alt="Star"><br><code>sun</code></td>
    <td align="center"><img src="assets/bodies/black-hole.svg" width="192" height="108" alt="Black hole"><br><code>black-hole</code></td>
    <td align="center"><img src="assets/bodies/wormhole.svg" width="132" height="132" alt="Wormhole"><br><code>wormhole</code></td>
    <td align="center"><img src="assets/bodies/pulsar.svg" width="192" height="132" alt="Pulsar"><br><code>pulsar</code></td>
  </tr>
</table>

### `satellites`: what flies around it

<table>
  <tr>
    <td align="center"><img src="assets/satellites/tier-4.svg" width="102" height="72" alt="cubesat"><br><code>cubesat</code></td>
    <td align="center"><img src="assets/satellites/station-4.svg" width="102" height="72" alt="station"><br><code>station</code></td>
    <td align="center"><img src="assets/satellites/telescope-4.svg" width="102" height="72" alt="telescope"><br><code>telescope</code></td>
    <td align="center"><img src="assets/satellites/probe-4.svg" width="102" height="72" alt="probe"><br><code>probe</code></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/satellites/sputnik-4.svg" width="102" height="72" alt="sputnik"><br><code>sputnik</code></td>
    <td align="center"><img src="assets/satellites/ufo-4.svg" width="102" height="72" alt="ufo"><br><code>ufo</code></td>
    <td align="center"><img src="assets/satellites/rocket-4.svg" width="102" height="72" alt="rocket"><br><code>rocket</code></td>
    <td align="center"><img src="assets/satellites/astronaut-4.svg" width="102" height="72" alt="astronaut"><br><code>astronaut</code></td>
  </tr>
</table>

Use `mixed` for a fleet with a bit of everything.

### `colors`: the livery of your fleet

<table>
  <tr>
    <td align="center"><img src="examples/styles/swatch-classic.svg" width="102" height="72" alt="classic livery"><br><code>classic</code></td>
    <td align="center"><img src="examples/styles/swatch-gold.svg" width="102" height="72" alt="gold livery"><br><code>gold</code></td>
    <td align="center"><img src="examples/styles/swatch-crimson.svg" width="102" height="72" alt="crimson livery"><br><code>crimson</code></td>
    <td align="center"><img src="examples/styles/swatch-emerald.svg" width="102" height="72" alt="emerald livery"><br><code>emerald</code></td>
    <td align="center"><img src="examples/styles/swatch-violet.svg" width="102" height="72" alt="violet livery"><br><code>violet</code></td>
  </tr>
  <tr>
    <td align="center"><img src="examples/styles/swatch-rose.svg" width="102" height="72" alt="rose livery"><br><code>rose</code></td>
    <td align="center"><img src="examples/styles/swatch-mono.svg" width="102" height="72" alt="mono livery"><br><code>mono</code></td>
    <td align="center"><img src="examples/styles/swatch-neon.svg" width="102" height="72" alt="neon livery"><br><code>neon</code></td>
    <td align="center"><img src="examples/styles/swatch-ff8800.svg" width="102" height="72" alt="ff8800 livery"><br><code>'ff8800'</code></td>
    <td align="center"><code>mixed</code></td>
  </tr>
</table>

`mixed` paints each satellite differently. Any hex colour works too. Keep the quotes around it: `colors: 'ff8800'`.

### `theme`: the background

<table>
  <tr>
    <td align="center"><img src="examples/styles/theme-dark.svg" width="260" alt="dark theme"><br><code>theme: dark</code></td>
    <td align="center"><img src="examples/styles/theme-light.svg" width="260" alt="light theme"><br><code>theme: light</code></td>
    <td align="center"><img src="examples/styles/theme-midnight.svg" width="260" alt="midnight theme"><br><code>theme: midnight</code></td>
  </tr>
  <tr>
    <td align="center"><img src="examples/styles/theme-synthwave.svg" width="260" alt="synthwave theme"><br><code>theme: synthwave</code></td>
    <td align="center"><img src="examples/styles/theme-ember.svg" width="260" alt="ember theme"><br><code>theme: ember</code></td>
    <td align="center"><img src="examples/styles/theme-aurora.svg" width="260" alt="aurora theme"><br><code>theme: aurora</code></td>
  </tr>
</table>

The default, `transparent`, blends into both light and dark GitHub pages. It also removes
the background of any preset.

### `sky`: the scenery

<table>
  <tr>
    <td align="center"><img src="examples/styles/sky-nebula.svg" width="260" alt="nebula sky"><br><code>sky: nebula</code></td>
    <td align="center"><img src="examples/styles/sky-meteors.svg" width="260" alt="meteors sky"><br><code>sky: meteors</code></td>
    <td align="center"><img src="examples/styles/sky-galaxy.svg" width="260" alt="galaxy sky"><br><code>sky: galaxy</code></td>
  </tr>
</table>

The default is `stars`. Nebulas and galaxies are shaped by your username.

### `orbits`: the lines

<table>
  <tr>
    <td align="center"><img src="examples/styles/orbits-dashes.svg" width="260" alt="dashes orbits"><br><code>orbits: dashes</code></td>
    <td align="center"><img src="examples/styles/orbits-line.svg" width="260" alt="line orbits"><br><code>orbits: line</code></td>
    <td align="center"><img src="examples/styles/orbits-none.svg" width="260" alt="none orbits"><br><code>orbits: none</code></td>
  </tr>
</table>

The default is `dots`.

### Every value at a glance

| Option | Values (default first) |
| --- | --- |
| `preset` | `classic`, `interstellar`, `warp`, `red-planet`, `moonshot`, `invasion`, `synthwave`, `lighthouse`, `inferno`, `random` |
| `theme` | `transparent`, `dark`, `light`, `midnight`, `synthwave`, `ember`, `aurora` |
| `body` | `earth`, `moon`, `mars`, `jupiter`, `saturn`, `neptune`, `lava`, `alien`, `sun`, `black-hole`, `wormhole`, `pulsar`, `random` |
| `satellites` | `cubesat`, `station`, `telescope`, `probe`, `sputnik`, `ufo`, `rocket`, `astronaut`, `mixed`, `random` |
| `colors` | `classic`, `gold`, `crimson`, `emerald`, `violet`, `rose`, `mono`, `neon`, `mixed`, `random`, or a hex colour |
| `orbits` | `dots`, `dashes`, `line`, `none`, `random` |
| `sky` | `stars`, `nebula`, `meteors`, `galaxy`, `random` |

## How it grows

| 1 satellite | 8 satellites |
| :---: | :---: |
| ![First satellite](examples/constellations/new-dark.svg) | ![Active constellation](examples/constellations/active-dark.svg) |
| **14 satellites** | **21 satellites, the maximum** |
| ![Expanding constellation](examples/constellations/growing-dark.svg) | ![Mature constellation](examples/constellations/veteran-dark.svg) |

Satellites unlock gradually, and every kind of spacecraft evolves through four levels:

<table>
  <tr>
    <td align="center"><img src="assets/satellites/tier-1.svg" width="102" height="72" alt="cubesat, level 1"></td>
    <td align="center"><img src="assets/satellites/tier-2.svg" width="102" height="72" alt="cubesat, level 2"></td>
    <td align="center"><img src="assets/satellites/tier-3.svg" width="102" height="72" alt="cubesat, level 3"></td>
    <td align="center"><img src="assets/satellites/tier-4.svg" width="102" height="72" alt="cubesat, level 4"></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/satellites/ufo-1.svg" width="102" height="72" alt="ufo, level 1"></td>
    <td align="center"><img src="assets/satellites/ufo-2.svg" width="102" height="72" alt="ufo, level 2"></td>
    <td align="center"><img src="assets/satellites/ufo-3.svg" width="102" height="72" alt="ufo, level 3"></td>
    <td align="center"><img src="assets/satellites/ufo-4.svg" width="102" height="72" alt="ufo, level 4"></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/satellites/rocket-1.svg" width="102" height="72" alt="rocket, level 1"><br><sub>Level 1</sub></td>
    <td align="center"><img src="assets/satellites/rocket-2.svg" width="102" height="72" alt="rocket, level 2"><br><sub>Level 2</sub></td>
    <td align="center"><img src="assets/satellites/rocket-3.svg" width="102" height="72" alt="rocket, level 3"><br><sub>Level 3</sub></td>
    <td align="center"><img src="assets/satellites/rocket-4.svg" width="102" height="72" alt="rocket, level 4"><br><sub>Level 4</sub></td>
  </tr>
</table>

| GitHub activity | Visual effect |
| --- | --- |
| Commits | Main source of growth: 1 point per commit |
| Pull requests | 5 points each, plus more advanced satellite designs |
| Code reviews | 3 points each, plus brief communication signals |
| Private contributions | 1 point each, if [your profile shows them](#help) |
| Stars received | A richer star field, without adding satellites |
| Current streak | Brighter LEDs, radio signals, and slightly faster movement |

Quiet periods never remove the satellites you have earned.

## Help

- **The image does not show.** Check that the last run in the **Actions** tab is green and
  that `output/orbit.svg` exists in your repository.
- **The run failed.** Open it to read the message: a misspelled option lists the accepted
  values. Your previous image is kept.
- **My change is not visible.** GitHub caches images. Wait a few minutes, then reload.
- **My custom colour is ignored.** Put it in quotes. Without them, YAML reads `#ff8800` as
  a comment.
- **I have fewer satellites than I expected.** Private work only counts if your profile shows
  it. On your profile, above the contribution calendar, open **Contribution settings** and
  turn on **[Private contributions](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements)**.
  GitHub then shares a total, never the repositories, and the next run counts it.
- **I want to stop showing my private total.** It is saved in the public
  `output/.orbit-state/` folder and stays there, with its satellites, if you hide private
  contributions again. To remove it, turn the setting off, then set `privateContributions`
  to `0` in the file. Your Git history still contains the old number.
- **Can an organization use it?** Not yet: only personal accounts are supported.
- **I prefer a still image.** Use `output/orbit-static.svg`. Animations also stop for
  visitors who asked their system for reduced motion.
- **Where is my progress stored?** In `output/.orbit-state/`. Keep that folder: it holds
  aggregate counts only, never a token.
- **How do I remove it?** Delete `.github/workflows/orbit.yml`, the `output` folder, and
  the image line in your README.

Still stuck? [Report a problem](https://github.com/mowhry/git-orbit/issues/new?template=problem.yml).

---

The rest of this page is for people who want to run or modify the project.

## Run locally

Requires **Node.js 22 or later** and npm.

```sh
git clone https://github.com/mowhry/git-orbit.git
cd git-orbit
npm ci
npm run generate -- your-username --demo --output orbit.svg
```

`--demo` uses sample activity and works without a token or network connection.
To use real GitHub activity, set `GITHUB_TOKEN` or `GH_TOKEN` in your environment,
then omit `--demo`:

```sh
npm run generate -- your-username --output orbit.svg
```

Additional examples:

```sh
# Dark background or static export.
npm run generate -- your-username --demo --theme dark --output orbit.svg
npm run generate -- your-username --demo --static --output orbit-static.svg

# Your own style.
npm run generate -- your-username --demo --preset interstellar --output orbit.svg
npm run generate -- your-username --demo --body saturn --satellites ufo --colors ff8800 --output orbit.svg

# Render saved activity without contacting GitHub.
npm run generate -- your-username --fixture fixtures/growing.json --output orbit.svg

# Generate all examples, then open examples/constellations/index.html
# or examples/styles/index.html locally.
npm run demo

# After building, write only SVG to stdout.
node dist/src/cli.js your-username --demo > orbit.svg
node dist/src/cli.js --help
```

The CLI writes diagnostics to stderr. GitHub failures return a nonzero exit code;
when using `--output`, an existing image is preserved.

## GitHub Action inputs

| Input | Default | Description |
| --- | --- | --- |
| `username` | Repository owner | GitHub account to render |
| `github-token` | `${{ github.token }}` | Token used to read the GitHub API |
| `output-dir` | `output` | Destination for images and persistent activity data |
| `preset`, `theme`, `body`, `satellites`, `colors`, `orbits`, `sky` | Original look | See [Make it yours](#3-make-it-yours) |

The action generates:

```text
output/
├── orbit.svg
├── orbit-static.svg
└── .orbit-state/
    └── your-username.json
```

The action renders files; the example workflow commits them. Activity snapshots
contain aggregate metrics and a fetch timestamp, never the token.

## Progression settings

Use `--static` to disable all animation. For the look of the scene, see
[Make it yours](#3-make-it-yours).

Scoring weights, unlock thresholds, and effect levels can be adjusted without
changing the renderer:

```sh
node dist/src/cli.js your-username --demo \
  --config examples/progression.json --output orbit.svg
```

See [examples/progression.json](examples/progression.json) for the available
settings. The layout supports a maximum of 21 satellites and four orbits.

## Optional HTTP endpoint

```sh
npm start
```

- Sample data: `http://127.0.0.1:3000/api/demo?username=your-username`
- GitHub activity: `http://127.0.0.1:3000/api/orbit?username=your-username`
- Options: `&animation=false`, and every style option, such as `&body=black-hole&colors=ff8800`

Real activity requires `GITHUB_TOKEN` or `GH_TOKEN`. Configure `HOST`, `PORT`, and
`ORBIT_CACHE_DIR` through the environment. An optional local configuration template
is provided in [.env.example](.env.example).

The server binds to `127.0.0.1:3000` by default. Using its URL in a GitHub README
requires deploying it to a publicly accessible host. The GitHub Actions workflow
works without running this server.

## Rendering and data

The same username, visual state, style, and engine version produce identical SVG bytes.

Images are **800 × 400** and contain all required assets. Satellites use reusable
SVG symbols; the central body uses an embedded PNG frame strip. Animation runs entirely in
CSS, with no scripts or external resources inside the image. Animated images have
been checked in Chromium and Firefox, and respect `prefers-reduced-motion`.

Activity is collected through GitHub GraphQL, year by year from account creation.
Commit, pull request, and review counts follow GitHub's contribution rules. Stars
are collected from public repositories owned by the account. Private work
counts through the total that GitHub shares when the user shows private contributions on
their profile. Organization accounts are not
currently supported.

Activity is cached for 30 minutes. Temporary API failures and rate limits fall
back to the last cached snapshot when available. Stored contribution totals retain
earned hardware if data visibility changes.

GitHub's image proxy may delay visible updates. See
[GitHub's image caching documentation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls).

## Development

The renderer has no runtime dependencies. TypeScript, Node types, and the pinned
JavaScript PNG compressor are build-time dependencies.

```sh
npm ci
npm test
npm run assets             # Regenerate artwork and the embedded asset module.
npm run demo               # Rebuild the example gallery.
npm run studio             # Serve the studio on http://127.0.0.1:4000/.
npm run verify:generated   # Check generated files against committed versions.
```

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

Tests use mocked GitHub responses and do not require credentials. Generated assets
and examples are committed so changes can be reviewed visually. See
[CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and
[CHANGELOG.md](CHANGELOG.md) for release notes.

## Acknowledgments

Inspired by [git-bonsai](https://github.com/egorthinks/git-bonsai) and
[git-koi](https://github.com/yalongwastaken/git-koi). Git Orbit's constellation engine
and artwork are original to this project.

## License

[MIT](LICENSE).
