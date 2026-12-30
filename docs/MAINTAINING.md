# Maintaining git-orbit

This guide is for the repository owner. To add a constellation to your own profile, use the
[studio](https://mowhry.github.io/git-orbit/) or follow the
[README](../README.md#2-add-it-to-your-profile).

This repository holds the engine, the action, and the studio. It does not draw anyone's
constellation: each profile repository runs its own workflow and keeps its own `output/`
folder, including `mowhry/mowhry`.

## Publishing a version

Profiles use `mowhry/git-orbit@v1`. Merging to `master` changes nothing for them, nor for the
studio. Profiles installed before 1.1.0 may still say `@master` and get every merge at their
next run, so keep `master` working. To publish what is on `master`:

1. In the pull request, set the new version in `package.json` and `package-lock.json`
   (`npm version 1.2.0 --no-git-tag-version`), and describe it in `CHANGELOG.md` under
   `## 1.2.0`.
2. Merge it, then open **Actions → Release → Run workflow** on `master`.

The workflow tests the code, creates the GitHub release, moves the `v1` tag, and publishes the
studio. Profiles get the new version at their next daily run. If the workflow fails, run it
again: on the same commit, it only does what is missing.

To list the version on GitHub Marketplace, open the release, choose **Edit**, and tick **Publish
this Action to the GitHub Marketplace**. Only the owner of the repository can do it.

If the new version is broken, move `v1` back to the previous release:

```sh
git fetch --tags --force
git push --force origin 'v1.1.0^{commit}:refs/tags/v1'
```

The studio keeps offering what the broken version added. Fix or revert it on `master`, then
release a new version to bring both back in step.

Within `v1`, do not rename or remove an option, a value, or a saved counter: existing
workflows and `output/.orbit-state/` files must keep working.

## Checks

**Test Git Orbit** (`ci.yml`) runs on every push and pull request:

| Job | What it checks |
| --- | --- |
| `test` | Build, tests, studio build, and reproducible assets and examples |
| `this-action` | The action of the branch, on live data |
| `published-action` | The action at `v1`, as profiles use it today |

## Repository settings

- **Pages → Source**: GitHub Actions.
- **General → Social preview**: `docs/social-preview.png`. The studio uses the same file;
  the repository setting has to be updated by hand.
