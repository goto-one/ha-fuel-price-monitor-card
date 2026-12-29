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

4. Run `python tools/build.py` and `node --test tests/core.test.cjs`. The asset-count test follows the registry automatically; no manual test-count edit is needed. The build rejects unregistered images, missing files, duplicate IDs/names and ambiguous aliases across brands, and regenerates [the logo gallery](docs/LOGO_GALLERY.md). Inspect the new logo at 24–80 px in both light and dark themes. Include changes to the generated root `fuel-price-monitor-card.js` in the pull request.

### Optional import tool

To import an authorized local raster logo and create its registry entry and source record in one step:

```sh
python -m pip install Pillow
python tools/add_logo.py my-logo.png --id my-brand --name "My Brand" --alias "my brand" --source "Original source URL" --rights "License/permission and attribution"
python tools/build.py
```

The importer converts static PNG/JPEG/WebP images to lossless WebP at a maximum of 256 px while preserving aspect ratio and transparency. It rejects existing IDs and validates the registry before writing. Repeat `--alias` for additional matches; omit aliases for manually selected variants. Review the image and the source/license record. Pillow is optional for contributors only; normal builds and the card have no dependency on it. The build embeds images without re-encoding them, so results are reproducible across machines.

## Translations and code

For JavaScript changes, follow the [project coding style](docs/CODING_STYLE.md). Keep type-oriented local names, tab indentation and the documented function headers.

Translations live in `src/translations.json`; the supported codes and native display names live in `src/languages.json`. To add a language, register its two-letter code and native name, then provide a non-empty translation for every key (including short chart labels, status, and accessibility text). The offline build checks all JavaScript translation calls, editor field/section/option helpers, direct dictionary accesses, missing or extra locale entries and mismatched placeholders. Use literal keys for `t`, `fnTranslate`, `fnGlobalField`, `fnStationField`, `fnAddControl`, `fnDetails` and `fnOptions`. Translate finite alternatives before selecting one. Do not construct keys dynamically; the small lexical checker in `tools/translation_keys.py` validates the known editor forwarding helpers and rejects unresolved calls. Add regression tests for new translation patterns. The editor and automatic language selection use the same registry. Test native number/date formatting, narrow layouts, opening-state aliases and plurals. Native-speaker corrections are welcome. Maintain the local-only architecture: the card consumes Home Assistant data and must not make its own external requests. Do not add a runtime dependency on another custom card or a third-party CDN. The browser test is optional for local contributors but recommended for UI changes.

## Local checks and pull requests

```sh
python tools/build.py
node --check fuel-price-monitor-card.js
node --test tests/core.test.cjs
python -m unittest discover -s tests -p "test_*.py"
```

For UI changes, optionally install Python Playwright and run `python tests/browser_test.py` with an installed Chromium browser. On systems where Chromium is not at `/usr/bin/chromium`, set the `CHROMIUM_PATH` environment variable to its executable. The smoke test uses simulated HA data and blocks external requests; it does not replace testing inside Home Assistant.

The [configuration guide](docs/CONFIGURATION.md) describes the visible UI and [release guide](docs/RELEASING.md) covers versioning and packaging. For a bug report, include sanitized configuration and exact steps; never attach access tokens or API keys.
