# Generated constellation

The **Grow my constellation** workflow fills this folder with the repository owner's
GitHub data after the first push to `master`, then every day.

| File | Content |
| --- | --- |
| `orbit.svg` | Animated constellation, transparent background |
| `orbit-static.svg` | The same constellation without animation |
| `.orbit-state/<username>.json` | Cumulative metrics and date of the last snapshot |

These files are tracked by Git. The snapshot contains aggregate metrics only, never the
token. Keep it to preserve progress.

The images appear after the first successful run of the workflow. Ready-made examples are
in [`examples/constellations/`](../examples/constellations/).
