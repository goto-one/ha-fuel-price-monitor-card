# Publishing and releases

[Back to README](../README.md)

## Update an existing GitHub repository

1. In GitHub Desktop, select the correct repository and branch `main`, fetch/pull, and make sure there are no uncommitted changes to preserve.
2. Extract the complete new repository ZIP into a separate folder. Replace the previous project files with the new contents, including `.github`, `.gitignore`, `.gitattributes` and `.editorconfig`. **Never delete the existing `.git` directory.** Keep any independent local work that is not part of the archive.
3. Review the added, changed and deleted files in GitHub Desktop. Commit and push to `main`. Verify both the green **Validate card** and **HACS validation** checks under GitHub Actions for the exact release commit before tagging. A normal push alone does not publish a release.
4. Review the [logo notices](LOGOS.md) and [source records](../LOGO-SOURCES.txt) before redistribution. Verify the release notes and version. Do not modify previous release tags or assets.

## Automated release (v0.2.0 and later)

After pushing the new version, create its version tag directly on the remote. This avoids the local tag-lock error encountered with v0.2.0. The reliable command-line method is to open the existing repository in a terminal (GitHub Desktop → Repository → Open in Terminal/Command Prompt) and run:

```sh
git status
git --no-pager log -1 --oneline
git push origin HEAD:refs/tags/v0.2.4
git fetch --tags
```

Only tag the reviewed, pushed release commit. If using a GitHub Desktop version with **Create tag** in the commit-history context menu, you can instead create the same tag there and push it. Do not also create a manual release in the web interface.

`.github/workflows/release.yml` runs only on a pushed `v*` tag. The workflow:

- checks out the tagged commit and runs the deterministic offline build;
- verifies the generated JS and logo gallery match the committed files;
- checks that the tag, source/package version, HACS filename, release notes and changelog agree;
- runs the Node syntax/logic tests and Python registry/translation tests;
- if all checks pass, publishes a GitHub release using `docs/RELEASE_NOTES.md` and uploads `fuel-price-monitor-card.js` with its exact HACS filename.

GitHub's hosted runner supplies `gh` and the workflow uses its scoped `GITHUB_TOKEN` with `contents: write`. No personal token or extra repository secret is intended. GitHub Actions must be enabled and repository/organization policy must allow the job's write permissions. The first hosted run succeeded for v0.2.0; the updated workflows also successfully published v0.2.1. If the workflow fails, inspect the Actions log; do not overwrite existing published tags/releases. For a transient failure, rerun the failed workflow after checking whether a release or draft already exists. For a code/version error, correct it in a new commit and use a new version/tag rather than moving a public tag. A pre-existing tag will not trigger a new push event just by re-pushing it unchanged.

After success, check Releases for `v0.2.4` and the single JS asset, then update in HACS. HACS may take time to refresh repository data. The existing v0.1.7, v0.1.8, v0.2.0, v0.2.1, v0.2.2 and v0.2.3 releases stay available. The card still installs as a single JS file.

After publishing, manually run the **HACS validation** workflow from the Actions tab against `main` if necessary. A release created using the repository token does not normally trigger another workflow via a release event. The HACS check is separate from the release job; see [HACS readiness](HACS_READINESS.md).

## Local verification and later versions

```sh
python tools/build.py
node --check fuel-price-monitor-card.js
node --test tests/core.test.cjs
python -m unittest discover -s tests -p "test_*.py"
python tools/check_release.py v0.2.4
```

For UI changes, optionally run `python tests/browser_test.py` with Playwright and local Chromium (`CHROMIUM_PATH` if needed). The GitHub workflows run logic, registry and translation tests and do not claim a live HA or Chromium test. For each later release update `package.json`, `src/core.js`, `docs/RELEASE_NOTES.md`, `CHANGELOG.md` and the relevant installation examples, then rebuild and commit. Replace `v0.2.4` in the tag commands with the matching version.

## Screenshot provenance

- `screenshots/light-mode.webp`: actual v0.1.7 light dashboard with Diesel.
- `screenshots/dark-mode.webp`: cropped, otherwise unchanged actual v0.1.7 dark live preview from the HA editor.
- `screenshots/editor-*.webp`: actual v0.1.7 HA editor screenshots; German interface with example station data. The graph settings screenshot predates the new range selector.
- `screenshots/dark-dashboard-early.webp`: earlier v0.1.4 dark dashboard, retained for project history only.

- `screenshots/max-history.webp`: actual v0.2.0 HA dashboard with Max selected, captured December 22, 2026.

Prices visible in the screenshots are historical captures. No live-price claim is made.
