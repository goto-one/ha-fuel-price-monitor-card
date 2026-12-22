# HACS default catalog preparation

[Back to README](../README.md)

The card is currently available as a **custom HACS dashboard repository**. Installation and updates have been demonstrated by the maintainer through v0.2.0; the tag-triggered release attached the correct JS asset. Being installable through a custom repository is not the same as inclusion in the default HACS catalog.

## Before submitting

- [x] Public repository, English README, configuration documentation, issue templates, software license and actual screenshots.
- [x] `hacs.json` and a self-contained JavaScript card, with a matching asset on published releases.
- [x] Local automated tests, deterministic build, hosted validation and successful hosted release for v0.2.0.
- [x] Ten interface languages; no external data or image requests from the card.
- [ ] Verify the updated v0.2.1 workflows and run **HACS validation** against the published repository. This separate workflow uses `hacs/action@main` with category `plugin` (frontend custom card). Run it manually after publishing if needed; do not suppress a failing check to obtain a green badge.
- [ ] Test v0.2.1 on a real Home Assistant installation, including language selection. Do not claim a minimum HA version without testing it.
- [ ] Check the current HACS publishing instructions, supported category, submission process, eligibility and any waiting period. See [HACS documentation](https://www.hacs.xyz/docs/publish/start/) and [hacs/default](https://github.com/hacs/default). Current requirements could not be verified live during preparation.
- [ ] Confirm third-party logo redistribution rights and required attribution. The maintainer chose to retain all 30 existing images; this does not establish permission. See [logo notices](LOGOS.md) and [source records](../LOGO-SOURCES.txt).
- [ ] Submit to the official default catalog following its current instructions, address review feedback, and wait for approval before claiming default-catalog availability.

## After publishing v0.2.1

In GitHub, select **Actions → HACS validation → Run workflow → main**. Inspect the result. If the workflow fails, use the actual error to determine what needs to change; do not alter a published tag. A passing validation is not equivalent to catalog acceptance.

## Translation coverage

The ten languages are a first European expansion, not full European coverage. Additional Nordic, Central/Eastern European and Balkan languages can be contributed using `src/languages.json` and `src/translations.json`; see [CONTRIBUTING.md](../CONTRIBUTING.md). Regional translations may need native-speaker review. Prices remain sourced from the chosen Home Assistant integration; no country-specific provider is included.
