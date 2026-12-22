# Fuel Price Monitor Card v0.2.1

European language expansion and preparation for the HACS default catalog.

## What's new

- Five additional interface languages: Portuguese (European wording), Turkish, Czech, Dutch and Polish. The card now supports ten languages, with automatic Home Assistant language detection and manual selection in the editor.
- Localized default card titles, opening status, history range labels and complete configuration editor. Added recognition of more localized raw opening states and diesel names. Existing user-defined labels and sensor assignments are preserved.
- Central language registry and build-time checks for complete translations. Native-speaker corrections are welcome.
- Modernized GitHub Actions for Node.js 24 and added a separate HACS repository validation workflow. The existing automated release process and all 30 bundled logos remain intact.
- Updated documentation and a real Max-history screenshot.

## Installation and validation

Update through HACS using the existing custom repository. No migration or additional dependencies are required. The v0.2.0 long-range history behavior is unchanged.

Local validation: 52 Node tests on Node 22, 8 Python registry tests and the full offline Chromium regression suite including ten locale selections. Live HA testing, hosted validation of the updated workflows and native-speaker review of the new translations remain pending. This release prepares for a potential HACS default-catalog submission; it does not claim that the card has been accepted or listed.

Third-party logo provenance and the outstanding rights checks remain documented in `LOGO-SOURCES.txt` and `docs/LOGOS.md`.
