# git-orbit

**Your GitHub activity, as a tiny pixel-art solar system on your profile.** Pick a world, and
satellites appear around it as you commit, review, and open pull requests.

[![A black hole surrounded by golden probes](examples/hero.svg)](https://mowhry.github.io/git-orbit/)

### [See yours in the studio →](https://mowhry.github.io/git-orbit/)

Free, no server, no token to create.

## Add it to your profile

1. **Open the [studio](https://mowhry.github.io/git-orbit/)**, type your username, and pick a look.
2. **Commit the file** it opens for you on GitHub, already filled in.
3. **Paste the line** it gives you into your profile README.

GitHub Actions then redraws your image every day. Prefer to do it without the studio? Follow
[the manual steps](docs/GUIDE.md#add-it-by-hand).

## Pick a look

<table>
  <tr>
    <td align="center"><img src="examples/presets/warp.svg" width="270" alt="Wormhole, mixed fleet, galaxy"><br><code>warp</code></td>
    <td align="center"><img src="examples/presets/invasion.svg" width="270" alt="Alien world, flying saucers, aurora"><br><code>invasion</code></td>
    <td align="center"><img src="examples/presets/red-planet.svg" width="270" alt="Mars, crimson rockets"><br><code>red-planet</code></td>
  </tr>
  <tr>
    <td align="center"><img src="examples/presets/lighthouse.svg" width="270" alt="Pulsar, space telescopes, nebula"><br><code>lighthouse</code></td>
    <td align="center"><img src="examples/presets/moonshot.svg" width="270" alt="Moon, astronauts, meteors"><br><code>moonshot</code></td>
    <td align="center"><img src="examples/presets/inferno.svg" width="270" alt="Lava world, golden stations, meteors"><br><code>inferno</code></td>
  </tr>
</table>

Twelve worlds, eight kinds of spacecraft, and any colour you like:
[see every option](docs/GUIDE.md#every-option).

## How it grows

| First day | Years later |
| :---: | :---: |
| ![One satellite](examples/constellations/new-static.svg) | ![Eight satellites, three moons and a mothership](examples/constellations/veteran-static.svg) |

| What you see | What it stands for |
| --- | --- |
| Satellites, up to 8 | Points: 1 for a commit, 3 for a review, 5 for a pull request |
| Mothership | The same points, from 2,500: it grows section by section |
| Moons, up to 3 | Your 1st, 100th and 1,500th pull requests |
| Stars in the sky | The stars your repositories receive |

A satellite is not a repository, and quiet periods never take anything away.
[All the rules](docs/GUIDE.md#how-it-grows)

If you like Git Orbit, a star on this repository helps other people find it.

## Help

Something looks wrong? See the [common questions](docs/GUIDE.md#help), or
[report a problem](https://github.com/mowhry/git-orbit/issues/new?template=problem.yml).

To go further: [command line and action inputs](docs/USAGE.md) · [contributing](CONTRIBUTING.md) ·
[release notes](CHANGELOG.md)

---

Inspired by [git-bonsai](https://github.com/egorthinks/git-bonsai) and
[git-koi](https://github.com/yalongwastaken/git-koi), with its own engine and artwork.
[MIT license](LICENSE).
