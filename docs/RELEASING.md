# Publishing and releases

[Back to README](../README.md)

## First GitHub repository

Recommended repository name: `ha-fuel-price-monitor-card`.

Suggested description: **Fast, integration-independent Home Assistant dashboard card for fuel prices, station logos and price history.**

Suggested topics: `home-assistant`, `hacs`, `lovelace`, `custom-card`, `fuel-price`, `tankerkonig`, `dashboard`, `energy`.

1. Review the [logo notices](LOGOS.md) and [source records](../LOGO-SOURCES.txt) before public redistribution. Review screenshots for details you do not wish to share (the station-detail screenshot contains a station name and street). Confirm whether you want a public or private repository; HACS distribution generally requires accessible repository/release assets.
2. Create an empty repository on GitHub (do not initialize it with another README, license or gitignore). Extract this archive and open its `ha-fuel-price-monitor-card` folder. It includes the root build file and hidden `.github`/`.gitignore` files, which should be kept.
3. Run the following in that folder, after replacing `<your-account>` with your GitHub account name:

```sh
git init
git add .
git commit -m "Initial release: Fuel Price Monitor Card v0.1.7"
git branch -M main
git remote add origin https://github.com/<your-account>/ha-fuel-price-monitor-card.git
git push -u origin main
```

Alternatively use GitHub Desktop to publish the extracted repository.

## Validate before creating a release

```sh
python tools/build.py
node --check fuel-price-monitor-card.js
node --test tests/core.test.cjs
```

The checked-in JS must be identical to the output of the build. The supplied GitHub Actions workflow runs the build and Node tests on push and pull requests. The browser test is optional and requires Python Playwright and a Chromium executable (`CHROMIUM_PATH` if needed). The GitHub CI workflow does not claim a live HA test.

## Create v0.1.8 on GitHub

1. Open **Releases → Draft a new release**.
2. Choose a new tag `v0.1.8` at `main` and title `Fuel Price Monitor Card v0.1.8`.
3. Copy the text from [release notes](RELEASE_NOTES.md).
4. Attach the root `fuel-price-monitor-card.js` **without a version suffix** as a release asset. No separate logos are needed. Do not attach the repository archive as the only installation asset.
5. Publish the release when the remaining pre-release checks are complete.
6. Add the GitHub repository URL as a custom Dashboard repository in HACS and test installation, reload and update. The custom HACS repository was successfully installed by the maintainer for v0.1.7. The v0.1.8 update remains to be tested on a live installation.

Do not modify the existing v0.1.7 tag. Commit both the reformatted sources and rebuilt JavaScript before publishing the new maintenance release.

## Subsequent versions

Update the version in `package.json` and `src/core.js`, change the relevant installation examples and changelog, rebuild and test. Commit both source and built JS. Publish a new tag/release and attach the correctly named JS file.

## Screenshot provenance

- `screenshots/light-mode.webp`: actual v0.1.7 light dashboard with Diesel.
- `screenshots/dark-mode.webp`: cropped, otherwise unchanged actual v0.1.7 dark live preview from the HA editor.
- `screenshots/editor-*.webp`: actual v0.1.7 HA editor screenshots; German interface with example station data.
- `screenshots/dark-dashboard-early.webp`: earlier v0.1.4 dark dashboard, retained for project history only.

Prices visible in the screenshots are historical captures. No live-price claim is made.
