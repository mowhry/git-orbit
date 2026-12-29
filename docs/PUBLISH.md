# Publishing git-orbit and showing it on the mowhry profile

This guide is for the repository owner. To add a constellation to your own profile, follow
the [README](../README.md#2-add-it-to-your-profile) instead.

The local repository is ready for `https://github.com/mowhry/git-orbit`: `master` branch,
commit history, `origin` remote, MIT license, and workflows included. The project is
self-contained: neither the reference repositories nor the local prototypes are needed to
build it.

## 1. Check the remote repository

The target repository is **mowhry/git-orbit**. To show its images directly on your public
profile, make the repository public in its GitHub settings. If you reuse the project under
another name, adapt the remote and the URLs below.

## 2. Push the project

From this folder:

```sh
git push -u origin master
```

Use your usual GitHub authentication. If your account or the repository name is different,
first update the remote and the README links:

```sh
git remote set-url origin https://github.com/YOUR-USERNAME/git-orbit.git
```

## 3. Wait for the generation

The first push to `master` starts two workflows in the **Actions** tab:

- **Test Git Orbit**: build, tests, and asset checks.
- **Grow my constellation**: collects your GitHub history and generates
  `output/orbit.svg`, `output/orbit-static.svg`, and `output/.orbit-state/mowhry.json`.

The second workflow commits the generated files. It runs again every day, scheduled at
03:23 UTC, and can also be started with **Run workflow**. It uses the built-in GitHub
Actions token; no personal secret is needed for public data.

If the automatic push is rejected, check that the workflow has `contents: write` and that
the repository rules allow this commit on `master`. An authenticated run can only be
verified after publishing.

After the automatic commit, update your local copy before you continue working:

```sh
git pull --ff-only
```

## 4. Add the image to the profile README

In the `README.md` of **mowhry/mowhry**, add:

```md
![My GitHub constellation](https://raw.githubusercontent.com/mowhry/git-orbit/master/output/orbit.svg)
```

Or, to centre the image and choose its width:

```html
<p align="center">
  <a href="https://github.com/mowhry/git-orbit">
    <img src="https://raw.githubusercontent.com/mowhry/git-orbit/master/output/orbit.svg"
         width="800" alt="My GitHub constellation" />
  </a>
</p>
```

The image becomes available after the first successful generation. For a still image,
replace `orbit.svg` with `orbit-static.svg`.

This setup keeps the engine and the images in `git-orbit`; a single line in the profile is
enough. No additional server or hosting is needed. GitHub may take a little time to refresh
its [image cache](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls).

## Alternative: generate directly in the profile repository

Once `mowhry/git-orbit` is published, copy
[`examples/profile-workflow.yml`](../examples/profile-workflow.yml) to
`.github/workflows/orbit.yml` in `mowhry/mowhry`. Committing it starts the first run. Then
use a local path in the README:

```md
![My GitHub constellation](output/orbit.svg)
```

Choose only one of these two generation locations. The example workflow uses
`mowhry/git-orbit@master`, without relying on a tag that does not exist yet.

## GitHub references

- [Creating and using a composite action](https://docs.github.com/en/actions/tutorials/create-actions/create-a-composite-action)
- [Triggering workflows, and why commits made with the built-in token do not loop](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
- [Scheduled and manual triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)
