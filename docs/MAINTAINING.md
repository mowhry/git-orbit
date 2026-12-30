# Maintaining git-orbit

This guide is for the repository owner. To add a constellation to your own profile, use the
[studio](https://mowhry.github.io/git-orbit/) or follow the
[README](../README.md#2-add-it-to-your-profile).

This repository holds the engine, the action, and the studio. It does not draw anyone's
constellation: each profile repository runs its own workflow and keeps its own `output/`
folder, including `mowhry/mowhry`.

## Publishing a version

**Merging a new version publishes it.** Profiles use `mowhry/git-orbit@v1`, and get it at their
next daily run.

In the pull request, set the version in `package.json` and `package-lock.json`
(`npm version 1.4.0 --no-git-tag-version`), and describe it in `CHANGELOG.md` under `## 1.4.0`.
Once it is merged, the **Release** workflow tests the code, creates the GitHub release, moves the
`v1` tag, and publishes the studio.

A merge that keeps the same version publishes nothing: neither profiles nor the studio change.
Profiles installed before 1.1.0 may still say `@master` and get every merge at their next run, so
keep `master` working.

If a release fails, open **Actions → Release** and choose **Run workflow** on `master`: it only
does what is missing.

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
