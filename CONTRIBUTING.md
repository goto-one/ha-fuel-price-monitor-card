# Contributing to Fuel Price Monitor Card

Contributions for new tank station brands, better logo variants and translations are welcome. The main card logic should not need changes for a new logo.

## Add a brand logo

1. Obtain a logo that you are allowed to redistribute. Prefer a transparent WebP or PNG at up to 256 px on its longest side; retain its aspect ratio. SVG is supported by the build for trusted, self-contained files with no scripts, embedded remote resources, external references or tracking. Do not copy a station photo.
2. Put the image in `src/logos/` using a unique lowercase, hyphenated file name. For example `example-brand.webp`.
3. Add a record to `src/brands.json`:

```json
{
  "id": "example-brand",
  "name": "Example Brand",
  "aliases": ["example brand", "example-brand"],
  "file": "example-brand.webp",
  "source_file": "example-brand.webp"
}
```

The unique ID is saved in card configurations. Avoid renaming it after release. Aliases match complete normalized words or word sequences, rather than arbitrary substrings. For a manually selected alternative logo, leave `aliases` empty to avoid ambiguity. Update `LOGO-SOURCES.txt` with the original source URL, author/rightsholder, license/permission and transformations.

4. Run `python tools/build.py` and `node --test tests/core.test.cjs`. If you change the number of embedded logos, update the corresponding expected asset count in the tests or use a compatible test assertion. Inspect the new logo at 24–80 px in both light and dark themes. Include changes to the generated root `fuel-price-monitor-card.js` in the pull request.

## Translations and code

For JavaScript changes, follow the [project coding style](docs/CODING_STYLE.md). Keep type-oriented local names, tab indentation and the documented function headers.

Translations live in `src/translations.json`. Provide the same keys for all five languages. Maintain the local-only architecture: the card consumes Home Assistant data and must not make its own external requests. Do not add a runtime dependency on another custom card or a third-party CDN. The browser test is optional for local contributors but recommended for UI changes.

## Local checks and pull requests

```sh
python tools/build.py
node --check fuel-price-monitor-card.js
node --test tests/core.test.cjs
```

For UI changes, optionally install Python Playwright and run `python tests/browser_test.py` with an installed Chromium browser. On systems where Chromium is not at `/usr/bin/chromium`, set the `CHROMIUM_PATH` environment variable to its executable. The smoke test uses simulated HA data and blocks external requests; it does not replace testing inside Home Assistant.

The [configuration guide](docs/CONFIGURATION.md) describes the visible UI and [release guide](docs/RELEASING.md) covers versioning and packaging. For a bug report, include sanitized configuration and exact steps; never attach access tokens or API keys.
