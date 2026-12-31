# Guide

The [studio](https://mowhry.github.io/git-orbit/) does all of this for you. This page is for
doing it by hand, and for looking up an option.

**[Add it by hand](#add-it-by-hand)** · **[Change your look](#change-your-look)** ·
**[Every option](#every-option)** · **[How it grows](#how-it-grows)** · **[Help](#help)**

## Add it by hand

You only need a browser.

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
            for attempt in 1 2 3 4 5; do # You may be editing your README at the same time.
              git pull --rebase && git push && exit 0
              sleep 2
            done
            exit 1
          fi
```

Replace `classic` with the preset you picked, then **commit**. The first image is drawn
right away: follow it in the **Actions** tab. It usually takes less than a minute.

**C. Show the image.** Once the run is green, edit your profile `README.md` and add:

```md
[![My GitHub activity in orbit](output/orbit.svg)](https://mowhry.github.io/git-orbit/)
```

The image links to the studio, so that visitors can make their own. For the image alone, use
`![My GitHub activity in orbit](output/orbit.svg)`.

That's it. Your image now updates itself every day.

## Change your look

Edit `.github/workflows/orbit.yml` on GitHub, change the lines under **Your style**, and commit. The image is redrawn automatically.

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

## Every option

| Option | Values (default first) |
| --- | --- |
| `preset` | `classic`, `interstellar`, `warp`, `red-planet`, `moonshot`, `invasion`, `lighthouse`, `inferno`, `random` |
| `theme` | `transparent`, `dark`, `light`, `midnight`, `ember`, `aurora` |
| `body` | `earth`, `moon`, `mars`, `jupiter`, `saturn`, `neptune`, `lava`, `alien`, `sun`, `black-hole`, `wormhole`, `pulsar`, `random` |
| `satellites` | `cubesat`, `station`, `telescope`, `probe`, `sputnik`, `ufo`, `rocket`, `astronaut`, `mixed`, `random` |
| `colors` | `classic`, `gold`, `crimson`, `emerald`, `violet`, `rose`, `mono`, `neon`, `mixed`, `random`, or a hex colour |
| `orbits` | `dots`, `dashes`, `line`, `none`, `random` |
| `sky` | `stars`, `nebula`, `meteors`, `galaxy`, `random` |

### `preset`: a complete look

Each preset is a complete style. Remember the name of the one you like.

<table>
  <tr>
    <td align="center"><img src="../examples/presets/interstellar.svg" width="400" alt="Black hole, golden probes, nebula"><br><code>preset: interstellar</code><br><sub>Black hole, golden probes, nebula</sub></td>
    <td align="center"><img src="../examples/presets/warp.svg" width="400" alt="Wormhole, mixed fleet, galaxy"><br><code>preset: warp</code><br><sub>Wormhole, mixed fleet, galaxy</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../examples/presets/invasion.svg" width="400" alt="Alien world, flying saucers, aurora"><br><code>preset: invasion</code><br><sub>Alien world, flying saucers, aurora</sub></td>
    <td align="center"><img src="../examples/presets/red-planet.svg" width="400" alt="Mars, crimson rockets"><br><code>preset: red-planet</code><br><sub>Mars, crimson rockets</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../examples/presets/lighthouse.svg" width="400" alt="Pulsar, space telescopes, nebula"><br><code>preset: lighthouse</code><br><sub>Pulsar, space telescopes, nebula</sub></td>
    <td align="center"><img src="../examples/presets/moonshot.svg" width="400" alt="Moon, astronauts, meteors"><br><code>preset: moonshot</code><br><sub>Moon, astronauts, meteors</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../examples/presets/inferno.svg" width="400" alt="Lava world, golden stations, meteors"><br><code>preset: inferno</code><br><sub>Lava world, golden stations, meteors</sub></td>
    <td align="center"><img src="../examples/styles/body-saturn.svg" width="400" alt="Saturn with CubeSats"><br><code>body: saturn</code><br><sub>No preset: just pick a world</sub></td>
  </tr>
</table>

Two more: `classic` is the original Earth with its CubeSats, on a transparent background,
and `random` draws a look from your username. It is yours, and it stays the same every day.

*These pictures are stills, with sample activity: the real ones move, as at the top of the [README](../README.md).*

### `body`: what your satellites orbit

<table>
  <tr>
    <td align="center"><img src="../assets/earth/earth.svg" width="108" height="108" alt="Earth"><br><code>earth</code></td>
    <td align="center"><img src="../assets/bodies/moon.svg" width="108" height="108" alt="Moon"><br><code>moon</code></td>
    <td align="center"><img src="../assets/bodies/mars.svg" width="108" height="108" alt="Mars"><br><code>mars</code></td>
    <td align="center"><img src="../assets/bodies/jupiter.svg" width="108" height="108" alt="Jupiter"><br><code>jupiter</code></td>
  </tr>
  <tr>
    <td align="center"><img src="../assets/bodies/saturn.svg" width="192" height="108" alt="Saturn"><br><code>saturn</code></td>
    <td align="center"><img src="../assets/bodies/neptune.svg" width="144" height="108" alt="Ice giant"><br><code>neptune</code></td>
    <td align="center"><img src="../assets/bodies/lava.svg" width="108" height="108" alt="Lava world"><br><code>lava</code></td>
    <td align="center"><img src="../assets/bodies/alien.svg" width="108" height="108" alt="Alien world"><br><code>alien</code></td>
  </tr>
  <tr>
    <td align="center"><img src="../assets/bodies/sun.svg" width="144" height="144" alt="Star"><br><code>sun</code></td>
    <td align="center"><img src="../assets/bodies/black-hole.svg" width="192" height="108" alt="Black hole"><br><code>black-hole</code></td>
    <td align="center"><img src="../assets/bodies/wormhole.svg" width="132" height="132" alt="Wormhole"><br><code>wormhole</code></td>
    <td align="center"><img src="../assets/bodies/pulsar.svg" width="192" height="132" alt="Pulsar"><br><code>pulsar</code></td>
  </tr>
</table>

### `satellites`: what flies around it

<table>
  <tr>
    <td align="center"><img src="../assets/satellites/tier-4.svg" width="102" height="72" alt="cubesat"><br><code>cubesat</code></td>
    <td align="center"><img src="../assets/satellites/station-4.svg" width="102" height="72" alt="station"><br><code>station</code></td>
    <td align="center"><img src="../assets/satellites/telescope-4.svg" width="102" height="72" alt="telescope"><br><code>telescope</code></td>
    <td align="center"><img src="../assets/satellites/probe-4.svg" width="102" height="72" alt="probe"><br><code>probe</code></td>
  </tr>
  <tr>
    <td align="center"><img src="../assets/satellites/sputnik-4.svg" width="102" height="72" alt="sputnik"><br><code>sputnik</code></td>
    <td align="center"><img src="../assets/satellites/ufo-4.svg" width="102" height="72" alt="ufo"><br><code>ufo</code></td>
    <td align="center"><img src="../assets/satellites/rocket-4.svg" width="102" height="72" alt="rocket"><br><code>rocket</code></td>
    <td align="center"><img src="../assets/satellites/astronaut-4.svg" width="102" height="72" alt="astronaut"><br><code>astronaut</code></td>
  </tr>
</table>

Use `mixed` for a fleet with a bit of everything.

### `colors`: the livery of your fleet

<table>
  <tr>
    <td align="center"><img src="../examples/styles/swatch-classic.svg" width="102" height="72" alt="classic livery"><br><code>classic</code></td>
    <td align="center"><img src="../examples/styles/swatch-gold.svg" width="102" height="72" alt="gold livery"><br><code>gold</code></td>
    <td align="center"><img src="../examples/styles/swatch-crimson.svg" width="102" height="72" alt="crimson livery"><br><code>crimson</code></td>
    <td align="center"><img src="../examples/styles/swatch-emerald.svg" width="102" height="72" alt="emerald livery"><br><code>emerald</code></td>
    <td align="center"><img src="../examples/styles/swatch-violet.svg" width="102" height="72" alt="violet livery"><br><code>violet</code></td>
  </tr>
  <tr>
    <td align="center"><img src="../examples/styles/swatch-rose.svg" width="102" height="72" alt="rose livery"><br><code>rose</code></td>
    <td align="center"><img src="../examples/styles/swatch-mono.svg" width="102" height="72" alt="mono livery"><br><code>mono</code></td>
    <td align="center"><img src="../examples/styles/swatch-neon.svg" width="102" height="72" alt="neon livery"><br><code>neon</code></td>
    <td align="center"><img src="../examples/styles/swatch-ff8800.svg" width="102" height="72" alt="ff8800 livery"><br><code>'ff8800'</code></td>
    <td align="center"><code>mixed</code></td>
  </tr>
</table>

`mixed` paints each satellite differently. Any hex colour works too. Keep the quotes around it: `colors: 'ff8800'`.

### `theme`: the background

<table>
  <tr>
    <td align="center"><img src="../examples/styles/theme-dark.svg" width="260" alt="dark theme"><br><code>theme: dark</code></td>
    <td align="center"><img src="../examples/styles/theme-light.svg" width="260" alt="light theme"><br><code>theme: light</code></td>
    <td align="center"><img src="../examples/styles/theme-midnight.svg" width="260" alt="midnight theme"><br><code>theme: midnight</code></td>
  </tr>
  <tr>
    <td align="center"><img src="../examples/styles/theme-ember.svg" width="260" alt="ember theme"><br><code>theme: ember</code></td>
    <td align="center"><img src="../examples/styles/theme-aurora.svg" width="260" alt="aurora theme"><br><code>theme: aurora</code></td>
  </tr>
</table>

The default, `transparent`, blends into both light and dark GitHub pages. It also removes
the background of any preset.

### `sky`: the scenery

<table>
  <tr>
    <td align="center"><img src="../examples/styles/sky-nebula.svg" width="260" alt="nebula sky"><br><code>sky: nebula</code></td>
    <td align="center"><img src="../examples/styles/sky-meteors.svg" width="260" alt="meteors sky"><br><code>sky: meteors</code></td>
    <td align="center"><img src="../examples/styles/sky-galaxy.svg" width="260" alt="galaxy sky"><br><code>sky: galaxy</code></td>
  </tr>
</table>

The default is `stars`. Nebulas and galaxies are shaped by your username.

### `orbits`: the lines

<table>
  <tr>
    <td align="center"><img src="../examples/styles/orbits-dashes.svg" width="260" alt="dashes orbits"><br><code>orbits: dashes</code></td>
    <td align="center"><img src="../examples/styles/orbits-line.svg" width="260" alt="line orbits"><br><code>orbits: line</code></td>
    <td align="center"><img src="../examples/styles/orbits-none.svg" width="260" alt="none orbits"><br><code>orbits: none</code></td>
  </tr>
</table>

The default is `dots`.

## How it grows

| First day | 8 satellites and a moon |
| :---: | :---: |
| ![One satellite](../examples/constellations/new-static.svg) | ![Eight satellites and a moon](../examples/constellations/active-static.svg) |
| **2 moons, and a first ship** | **3 moons and a mothership** |
| ![Two moons and a small ship](../examples/constellations/growing-static.svg) | ![Three moons and a mothership](../examples/constellations/veteran-static.svg) |

A satellite is not a repository: you earn satellites with points, and every kind of spacecraft evolves through four levels:

<table>
  <tr>
    <td align="center"><img src="../assets/satellites/tier-1.svg" width="102" height="72" alt="cubesat, level 1"></td>
    <td align="center"><img src="../assets/satellites/tier-2.svg" width="102" height="72" alt="cubesat, level 2"></td>
    <td align="center"><img src="../assets/satellites/tier-3.svg" width="102" height="72" alt="cubesat, level 3"></td>
    <td align="center"><img src="../assets/satellites/tier-4.svg" width="102" height="72" alt="cubesat, level 4"></td>
  </tr>
  <tr>
    <td align="center"><img src="../assets/satellites/ufo-1.svg" width="102" height="72" alt="ufo, level 1"></td>
    <td align="center"><img src="../assets/satellites/ufo-2.svg" width="102" height="72" alt="ufo, level 2"></td>
    <td align="center"><img src="../assets/satellites/ufo-3.svg" width="102" height="72" alt="ufo, level 3"></td>
    <td align="center"><img src="../assets/satellites/ufo-4.svg" width="102" height="72" alt="ufo, level 4"></td>
  </tr>
  <tr>
    <td align="center"><img src="../assets/satellites/rocket-1.svg" width="102" height="72" alt="rocket, level 1"><br><sub>Level 1</sub></td>
    <td align="center"><img src="../assets/satellites/rocket-2.svg" width="102" height="72" alt="rocket, level 2"><br><sub>Level 2</sub></td>
    <td align="center"><img src="../assets/satellites/rocket-3.svg" width="102" height="72" alt="rocket, level 3"><br><sub>Level 3</sub></td>
    <td align="center"><img src="../assets/satellites/rocket-4.svg" width="102" height="72" alt="rocket, level 4"><br><sub>Level 4</sub></td>
  </tr>
</table>

Eight satellites is the maximum, reached at 1,350 points, so that each one stays easy to see.
Pull requests bring up to three moons, in the colours of your world: the first one right away, then
at 100 and 1,500. And your activity builds one great ship, a section at a time:

<table>
  <tr>
    <td align="center"><img src="../assets/mothership/level-1.svg" width="192" height="96" alt="Mothership, level 1"><br><sub>2,500 points: crew module</sub></td>
    <td align="center"><img src="../assets/mothership/level-2.svg" width="192" height="96" alt="Mothership, level 2"><br><sub>5,000 points: engines</sub></td>
    <td align="center"><img src="../assets/mothership/level-3.svg" width="192" height="96" alt="Mothership, level 3"><br><sub>9,000 points: solar wings</sub></td>
    <td align="center"><img src="../assets/mothership/level-4.svg" width="192" height="96" alt="Mothership, level 4"><br><sub>16,000 points: habitat ring</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../assets/mothership/level-5.svg" width="192" height="96" alt="Mothership, level 5"><br><sub>25,000 points: fuel tanks</sub></td>
    <td align="center"><img src="../assets/mothership/level-6.svg" width="192" height="96" alt="Mothership, level 6"><br><sub>45,000 points: antenna and dock</sub></td>
    <td align="center"><img src="../assets/mothership/level-7.svg" width="192" height="96" alt="Mothership, level 7"><br><sub>70,000 points: bridge and second wings</sub></td>
    <td align="center"><img src="../assets/mothership/level-8.svg" width="192" height="96" alt="Mothership, level 8"><br><sub>100,000 points: golden flagship</sub></td>
  </tr>
</table>

| GitHub activity | Visual effect |
| --- | --- |
| Commits | Main source of growth: 1 point per commit |
| Pull requests | 5 points each, plus moons and more advanced satellites |
| Code reviews | 3 points each, plus brief communication signals |
| Private contributions | 1 point each, if [your profile shows them](#help) |
| Stars received | More stars in the sky, at 10, 50, 100, 500 and 1,000. They never add satellites |
| Current streak | Brighter LEDs, radio signals, and slightly faster movement |

Quiet periods never remove what you have earned.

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
