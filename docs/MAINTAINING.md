# Maintaining git-orbit

This guide is for the repository owner. To add a constellation to your own profile, use the
[studio](https://mowhry.github.io/git-orbit/) or follow the
[README](../README.md#2-add-it-to-your-profile).

This repository holds the engine, the action, and the studio. It does not draw anyone's
constellation: each profile repository runs its own workflow and keeps its own `output/`
folder, including `mowhry/mowhry`.

## Merging to `master` publishes

Profiles use `mowhry/git-orbit@master`, so a merge reaches everyone at their next daily run.
Before merging, check that CI is green:

| Job | What it checks |
| --- | --- |
| `test` | Build, tests, studio build, and reproducible assets and examples |
| `this-action` | The action of the branch, on live data |
| `published-action` | The action on `master`, as profiles use it today |

Do not rename or remove an option, a value, or a saved counter: existing workflows and
`output/.orbit-state/` files must keep working.

## Workflows

- **Test Git Orbit** (`ci.yml`) runs on every push and pull request.
- **Publish the studio** (`pages.yml`) runs on `master` when the studio or the engine
  changes. It can also be started with **Run workflow**.

## Repository settings

- **Pages → Source**: GitHub Actions.
- **General → Social preview**: `docs/social-preview.png`. The studio uses the same file;
  the repository setting has to be updated by hand.
