# HACS catalog and validation

[Back to README](../README.md)

The maintainer confirmed approval and inclusion in the HACS default catalog via [PR #17006](https://github.com/hacs/default/pull/17006). Users can install the card through HACS search once their catalog has refreshed. Existing custom-repository installations remain compatible.

## Release checklist

- [x] Public repository, English README, configuration documentation, issue templates, software license and real HA screenshots.
- [x] `hacs.json` and a self-contained JavaScript card with a matching asset on published releases.
- [x] HACS custom-repository installation and updates confirmed by the maintainer; earlier official HACS validation passed all eight checks at commit `65d766d`.
- [x] Ten interface languages; deterministic offline build and automated source-level translation coverage checks.
- [x] Default-catalog PR approved and merged, as confirmed by the maintainer.
- [ ] Verify **Validate card** and **HACS validation** on the exact v0.2.4 main commit, without ignores, before pushing its tag. Confirm the full release and JS asset.
- [ ] Test v0.2.4 in a real Home Assistant installation, including language selection. Do not claim a minimum HA version without testing it.
- [ ] Confirm third-party logo redistribution rights and required attribution. The HACS review identified unresolved provenance and license records. All 30 images are retained unchanged at the maintainer's request; the trademark notice is not permission. See [logo notices](LOGOS.md) and [source records](../LOGO-SOURCES.txt).

## Before publishing

See [release instructions](RELEASING.md). Run both validation workflows on main before tagging. A passing HACS workflow is a technical check, not a license determination. A new catalog pull request is not required for routine updates to an already listed repository.

## Translation coverage

The ten languages are a first European expansion, not full European coverage. `tools/build.py` checks actual source references, all language entries and placeholders. Additional languages can be contributed using `src/languages.json` and `src/translations.json`; see [CONTRIBUTING.md](../CONTRIBUTING.md). Native-speaker review remains welcome. Prices remain sourced from the chosen Home Assistant integration; no country-specific provider is included.
