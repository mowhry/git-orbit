# Advanced usage

To put a constellation on your profile, use the [studio](https://mowhry.github.io/git-orbit/) or the
[guide](GUIDE.md). This page covers the action inputs, the command line, and the data.

## GitHub Action inputs

| Input | Default | Description |
| --- | --- | --- |
| `username` | Repository owner | GitHub account to render |
| `github-token` | `${{ github.token }}` | Token used to read the GitHub API |
| `output-dir` | `output` | Destination for images and persistent activity data |
| `preset`, `theme`, `body`, `satellites`, `colors`, `orbits`, `sky` | Original look | See [every option](GUIDE.md#every-option) |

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

## CLI

Requires **Node.js 22 or later** and npm:

```sh
git clone https://github.com/mowhry/git-orbit.git
cd git-orbit
npm ci
npm run build
```

`--demo` uses sample activity, without a token or a network connection.

```sh
node dist/src/cli.js mowhry --demo > orbit.svg
node dist/src/cli.js mowhry --fixture fixtures/growing.json --theme dark -o growing.svg
node dist/src/cli.js mowhry --static --output orbit-static.svg
node dist/src/cli.js mowhry --refresh --output orbit.svg
node dist/src/cli.js --help
```

Without `--demo` or `--fixture`, set `GITHUB_TOKEN` or `GH_TOKEN` in your environment. To
use `git-orbit mowhry > orbit.svg` directly, run `npm link` after building. The package
is not published on npm.

The SVG is the only output on stdout; diagnostics go to stderr. A GitHub error produces a
"No signal" SVG on stdout and a nonzero exit code. With `--output`, an error preserves
the existing file. Fixtures accept normalized metrics or a snapshot saved by the cache.

## Style

```sh
node dist/src/cli.js mowhry --demo --preset interstellar -o orbit.svg
node dist/src/cli.js mowhry --demo --body saturn --satellites ufo --colors ff8800 -o orbit.svg
node dist/src/cli.js mowhry --demo --preset random -o orbit.svg
```

| Option | Effect |
| --- | --- |
| `--preset` | A complete ready-made look; the other options win over it |
| `--theme` | Image background |
| `--body` | Central body: planets, star, black hole, wormhole, pulsar |
| `--satellites` | Kind of spacecraft, or `mixed` for a varied fleet |
| `--colors` | Spacecraft livery, `mixed`, or a hex colour |
| `--orbits` | Orbit lines, `none` to hide them |
| `--sky` | Scenery behind the stars |

The [guide](GUIDE.md#every-option) shows every value, and `--help` lists them. `random` draws a
value from the username: the result is personal and does not change from one run to the
next. Style has no effect on progression.

The same names are used as GitHub Action inputs and HTTP endpoint parameters. A colour
can be written with or without `#`. In YAML, always keep the quotes (`colors: 'ff8800'`
or `colors: '#ff8800'`): without them, `#` starts a comment and the colour is ignored. In
a URL, encode `#` as `%23`.

## Progression

```sh
node dist/src/cli.js mowhry --demo --config examples/progression.json -o orbit.svg
```

Weights, thresholds, satellite levels, and effects can be configured in
[`examples/progression.json`](../examples/progression.json). Stars are excluded from the
score. For readability, the default is at most 8 satellites, two on each of the four orbits. To
allow more, up to 21, raise `maxSatellites` and `satellitesPerOrbit` (up to six), and add a score to
`satelliteThresholds` for each extra satellite. Further progress shows in the mothership, with one
section for each of the `mothershipThresholds`, and in the moons (`moonThresholds`, in pull
requests).

## Rendering

The same username, visual state, style, and engine version produce identical SVG bytes. Images
are **800 × 400** and contain everything they need: no scripts, no external resources. The
animation runs in CSS and respects `prefers-reduced-motion`; `--static` removes it.

## Collection and cache

GraphQL is queried year by year, with non-overlapping windows. Commits, pull requests,
and reviews are the contributions counted by GitHub, not every Git object on every
branch. Collection paginates through owned public repositories to count their stars.
Missing activity is never invented. Only personal accounts are supported, not organizations.

Private work is counted through `restrictedContributionsCount`, a total that GitHub only
shares when the user shows private contributions on their profile. It does not say what the
contributions are, so each is worth one point, like a commit (`privateContributions` in the
weights). The total is saved with the other metrics in the public state file.
It stays there if the user hides private contributions later; to remove it, turn the setting
off, then set `privateContributions` to `0` in that file. Otherwise the satellites stay, and
new work adds to the score once it makes up for the hidden total.

The disk cache lasts 30 minutes; `--cache PATH` sets its location. Simultaneous requests
for the same account are grouped. During an outage or when an API limit is reached, the
last snapshot remains usable. Cumulative maximums for commits, pull requests, reviews, and
the overall total preserve earned hardware if data visibility changes, without counting
work twice when a repository becomes public or private. Stars and the streak remain current
signals.

The action stores the cache in `output/.orbit-state/` to keep it in Git. Metrics are
aggregated and contain no token. The default local cache is `.cache/orbit/`, ignored by
Git.

The query structure follows the [GitHub GraphQL reference](https://docs.github.com/en/graphql/reference/users#contributionscollection).

## Optional HTTP endpoint

```sh
npm start
```

- Demo without a token: `http://127.0.0.1:3000/api/demo?username=mowhry`
- Real activity: `http://127.0.0.1:3000/api/orbit?username=mowhry`
- Options: `&animation=false` and every style option, for example
  `&body=black-hole&colors=ff8800`

`HOST`, `PORT`, and `ORBIT_CACHE_DIR` are configurable. To use a local `.env` file, copy
[`.env.example`](../.env.example), fill it in, and start the server:

```sh
node --env-file=.env dist/src/server.js
```

The server listens on `127.0.0.1:3000` by default. The local address cannot be reached
from GitHub; the daily workflow lets you use the images without hosting this endpoint.

An image error returns a valid SVG with HTTP 200, `Cache-Control: no-store`, and an
`X-Orbit-Error` header. Successful responses include an ETag and
`X-Orbit-Source: live`, `cache`, `stale`, or `demo`.

## Troubleshooting

- **Image missing after the push**: wait for the first successful run of
  **Grow my constellation**, then check `output/orbit.svg` in your profile repository.
- **Image unreachable from the profile**: the repository that contains the image must be
  public; never put a private access token in the README URL.
- **Automatic commit rejected**: check `permissions: contents: write` and the branch
  protection rules.
- **Action not found**: the profile workflow references `mowhry/git-orbit@v1`. The
  source repository must be accessible from that workflow.
- **Outdated image**: GitHub caches images; see
  [its Camo documentation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls).
- **Reproducibility error**: use `npm ci`, then `npm run assets` and `npm run demo`, and
  commit the generated files. The pinned JavaScript compressor avoids differences between
  native zlib versions.
