# HACS default catalog preparation

[Back to README](../README.md)

The card is currently available as a **custom HACS dashboard repository**. Installation and updates have been demonstrated by the maintainer through v0.2.0; the tag-triggered release attached the correct JS asset. Being installable through a custom repository is not the same as inclusion in the default HACS catalog.

## Before submitting

- [x] Public repository, English README, configuration documentation, issue templates, software license and actual screenshots.
- [x] `hacs.json` and a self-contained JavaScript card, with a matching asset on published releases.
- [x] Local automated tests, deterministic build, hosted validation and successful hosted release for v0.2.0.
- [x] Ten interface languages; no external data or image requests from the card.
- [x] Updated hosted release workflow succeeded for v0.2.1. The separate official HACS validation (`hacs/action@main`, category `plugin`, no ignores configured) passed all eight checks on main at commit `65d766d` after restoring the standard MIT license.
- [ ] Push v0.2.3 and verify both workflows pass on its exact main commit without errors or ignores; only then push the v0.2.3 tag and verify the full release and JS asset.
- [ ] Test v0.2.1 on a real Home Assistant installation, including language selection. Do not claim a minimum HA version without testing it.
- [x] Review the official inclusion instructions supplied by the maintainer on December 22, 2026: owner/major contributor, public custom repository, HACS action passing without errors or ignores, full release created after successful checks. No waiting period before submission is stated in the supplied instructions. Hassfest is for integrations only. See [HACS inclusion instructions](https://hacs.xyz/docs/publish/include/) and [hacs/default](https://github.com/hacs/default). Recheck the live instructions and PR template before submission.
- [ ] Confirm third-party logo redistribution rights and required attribution. The maintainer chose to retain all 30 existing images; this does not establish permission. See [logo notices](LOGOS.md) and [source records](../LOGO-SOURCES.txt).
- [x] Submitted [PR #17006](https://github.com/hacs/default/pull/17006); maintainer reported all automated checks passed.
- [ ] Address any review feedback and wait for manual approval before claiming default-catalog availability.

## Before publishing v0.2.3

In GitHub, select **Actions → HACS validation → Run workflow → main**. Inspect the result for the v0.2.3 commit before tagging. If the workflow fails, use the actual error to determine what needs to change; do not alter a published tag. After both checks succeed, create the full release via the tag workflow. A passing validation is not equivalent to catalog acceptance.

## Submission

Use the personal account `goto-one` to fork `hacs/default`, create a new branch from `master` in that fork (do not edit `master` directly), and insert `"goto-one/ha-fuel-price-monitor-card"` alphabetically into the JSON `plugin` list. Keep the change limited to this entry. The card is not restricted to specific countries or providers. Open an editable PR from the fork branch to upstream `master`, and answer the current template accurately. Do not claim unresolved requirements have been met. Review and inclusion may take months.

## Translation coverage

The ten languages are a first European expansion, not full European coverage. Additional Nordic, Central/Eastern European and Balkan languages can be contributed using `src/languages.json` and `src/translations.json`; see [CONTRIBUTING.md](../CONTRIBUTING.md). Regional translations may need native-speaker review. Prices remain sourced from the chosen Home Assistant integration; no country-specific provider is included.
