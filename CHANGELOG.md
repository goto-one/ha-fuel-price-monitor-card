# Changelog

## 0.2.5 — Restore manual light/dark selection

- Add a compact Design dropdown for **Automatic (Home Assistant)**, **Light** and **Dark**; the previous releases followed HA themes without a manual selector.
- Follow `hass.themes.darkMode` in Automatic mode and preserve the original Home Assistant appearance when no manual mode is configured.
- Apply independent high-contrast text, muted-text, divider and control palettes for explicit Light and Dark modes.
- Do not change the configured background color/opacity, border, outer shadow, graph lines, station data or price history.
- Add translations for the three new editor labels in all ten supported languages.
- Add focused regression tests and an offline Chromium theme/editor test; existing behavior remains covered.


## 0.2.4 — Translation coverage and maintenance

- Validate actual source-level translation keys, including editor field labels, options, section descriptions and direct dictionary accesses; reject missing keys, unresolved dynamic references, missing locales and inconsistent placeholders.
- Audit 123 used keys across ten languages. Remove five unused entries; existing displayed translations are unchanged.
- Make finite range, closing-time, status, chart and summary translation choices explicit. Clean up editor callback names and formatting without changing saved configuration or rendering behavior.
- Add source-coverage and intentional-build-failure regression tests. Retain the existing deterministic build, validation and release workflows.
- Update English and German installation documentation for official HACS catalog inclusion. Add a dedicated trademark notice; all 30 logo files, mappings and source records are unchanged. Outstanding redistribution rights remain unverified. Thanks to Frenck for the HACS review and constructive feedback.

## 0.2.3 — Last price after closing

- Retain the last valid raw Recorder price when a confirmed closed station's live price becomes unavailable; show the same dimmed value in the chart summary. Keep valid live prices unchanged.
- Show the confirmed closing time in the existing status line, localized in all ten languages and using the HA time zone. Unknown closing times remain simply closed. No predicted opening hours.
- Batch the preceding seven days of raw status and fuel-price history separately from the chart; cache for five minutes, discard obsolete responses, and remove historical replacements immediately on reopening. Works with the graph disabled and with all-fuels view.
- Preserve the existing best-price comparison, station order, extrema, configuration, logo assets and release workflows. Historical fallback prices are display-only and never compete as live offers.
- Add nine automated logic cases and offline browser coverage for the closing behavior; update documentation. Hosted validation and real HA testing of this version are pending.

## 0.2.2 — HACS submission preparation

- Preserve the standard MIT license text recognized by GitHub; third-party logo notices remain separate in the README and logo documentation. No change to logo assets or their rights status.
- Prepare a new release after the successful official HACS validation on main (commit `65d766d`, all 8 checks passed); rerun validation for this release commit before publishing its tag.
- Align release metadata and documentation. No intended change to card functionality, configuration, translations or appearance.

## 0.2.1 — European languages and HACS readiness

- Added Portuguese (European wording), Turkish, Czech, Dutch and Polish to the existing five languages; localized the default title, full editor, status and chart labels. Added locale normalization, Czech short-range plural handling, additional localized opening states and diesel sensor-name aliases. Existing custom titles and station configurations are preserved.
- Centralized locale metadata in `src/languages.json` and validate all 125 keys across all ten languages during the offline build. Refresh the editor if its automatic language changes.
- Updated both GitHub workflows to Node 24-based action versions and Node.js 24 for CI; added the separate HACS repository validation workflow and submission checklist. Retained all 30 logo files and their notices.
- Local validation: 52 Node tests (Node 22), 8 Python registry tests and the full offline Chromium regression suite, including all 10 locales. Hosted workflow runs, native-speaker review and live HA verification of v0.2.1 remain pending.

## 0.2.0 — Extended history and automated releases

- Replaced the 3- and 90-day graph presets with 182 days (6 months), 365 days (1 year) and Max; retained 24 hours, 7, 14 and 30 days. Max starts at the oldest available data point across the displayed series. Saved 3-/90-day defaults migrate to 7/182 days; custom numeric defaults are still editable.
- Daily statistics for older portions of long ranges, hourly statistics for yesterday/today, and available raw prefixes/tails in automatic mode. No arbitrary plot limit for Max, no fabricated leading data. Fixed the 100-day daily-extrema truncation and optimized calendar-day binning, including DST. Longer chart axes include years.
- Added tag-triggered release automation with deterministic build, matching version/tag/release notes, syntax and logic checks, and automatic HACS JS asset upload. Existing releases remain intact.
- Added deterministic logo registry validation, automatic logo gallery, and optional offline raster importer with aspect-ratio-preserving 256-pixel WebP conversion. Retained all 30 existing images. Added LF line-ending policy and translation checks.
- Local validation: 47 Node logic tests, 8 Python registry tests and the offline Chromium regression suite. The maintainer subsequently confirmed a successful hosted automated release with the JS asset, a HACS update and Max history covering nearly two years on the real dashboard.

## 0.1.8 — Source readability and coding style

- Reformatted all five runtime JavaScript source modules: four-column tab indentation, braces on separate lines, explicit control blocks, and individually declared local variables.
- Renamed local variables and parameters to descriptive, type-oriented prefixes; retained external HA/YAML/JSON keys, class properties, function names and behavior.
- Added English file and function headers with date, return value and purpose; marked initial local declaration blocks without changing declaration order or scope.
- Added the coding style guide and EditorConfig; rebuilt the self-contained release file with the same 30 embedded logos.
- Maintenance-only release. No intended change to UI, behavior or configuration.
- All 40 existing Node tests and the offline Chromium regression suite passed. Verified unchanged exports, defaults, logo assets, translations and string/template/regular-expression values except for the version. The maintainer subsequently confirmed a successful live HA/HACS update.

## 0.1.7 — Embedded logo fallback

- Automatic logo matching prefers the embedded brand image over obsolete local entity_picture paths.
- Explicit local logo overrides remain supported; broken overrides fall back to the embedded brand or generic station icon. Unknown brands may still use local entity pictures.
- Consistent fallback behavior in station tiles, chart headers and the editor. All 30 assets remain embedded; no external image requests or configuration migration required.
- 40 Node tests and offline Chromium regressions passed, including a simulated HA origin with missing local image paths. The card was subsequently displayed on a real HA dashboard in both light and dark themes. The maintainer subsequently confirmed installation through HACS as a custom repository; the native HA dialog was not independently verified.

## 0.1.6 — Native Home Assistant history dialog

- Click the current price below the chart to open the native HA more-info dialog for the selected price entity. Uses the standard `hass-more-info` event; no custom dialog, extra network requests or configuration switches.
- Accessible button with localized tooltip and keyboard activation. Minimum and maximum remain noninteractive.
- Station/fuel selection, range and history calculations are unchanged.
- 37 logic tests and Chromium regression test passed, including event payloads for multiple sensors, keyboard activation and no extra card requests. The native HA dialog itself still requires a real HA test.

## 0.1.5 — Dashboard history range selector

- Compact range selector in the chart header: 24 hours, 3, 7, 14, 30 and 90 days, plus any configured custom default.
- Temporary selection is local to the card instance, stays active across station/fuel changes, and never modifies the saved dashboard configuration. Reloading or editing the default restores the configured range.
- Existing history cache remains keyed by selected entities, effective range, source and time zone. Responses for old selections cannot replace the active chart.
- All five languages, no additional editor checkbox, no external requests. Existing graph calculations and settings are retained.
- 37 Node logic tests and Chromium regression test passed, including rapid range switching, cache reuse, custom defaults, disabled graph, and no external HTTP requests.

## 0.1.4 — Continuous chart and balanced summary

- Centered the min/current/max summary in a slightly narrower region (86% width; 96% on narrow cards), retaining equal columns and left/center/right alignment.
- Bridge missing price intervals with the last known price using a horizontal step, including unavailable sensor states and missing statistics. Do not backfill before the first known observation.
- Carry missing daily min/max references forward independently for display, without changing actual daily extrema, live price or historical summary. Keep the existing provisional comparison for today's limits.
- Mark carried price values in the tooltip in all five languages; no new options or visible technical footer.
- 35 Node logic tests and Chromium smoke test passed, including a complete missing day, trailing gaps, unchanged extrema, tooltip, narrow layout and no external HTTP requests. Real HA v0.1.4 validation remains pending.

## 0.1.3 — Graph layout cleanup

- Compact chart heading: station logo, station name and fuel, and period; removed the redundant graph title.
- Moved optional min/current/max summary below the chart and aligned three equal-width columns left, center and right. The current value follows the configured price-line color.
- Removed visible technical chart footnotes. Data-source and provisional-limit details remain documented and accessible in the SVG description; actual empty-history and error messages remain visible.
- The tooltip remains anchored to the chart, not the summary. Existing configuration, history calculation, local logos and editor are unchanged.
- Version metadata and installation instructions updated.
- 31 Node logic tests and Chromium integration smoke test passed, including summary positioning, custom line color, narrow layout, hidden technical footer and all existing graph controls. No external HTTP requests observed. Actual HA v0.1.3 validation remains pending.

## 0.1.2 — Graph consistency & simpler selection

- Fixed blue WhatsApp-style double check in the top-right of the selected station tile. Removed tinted background and bottom bar; cheapest-price border and opening status remain unchanged.
- The selected station logo (or generic fallback) is always shown in the chart header.
- Removed the filled daily price band and its color/opacity settings. Replaced separate minimum/maximum toggles with one `show_limits` switch; legacy switches migrate automatically. Graph settings now expose four checkboxes.
- The unfinished local day uses the more extreme available limits of today and yesterday as a temporary reference only. True recorded ranges and summary values remain unchanged. No invented limits for missing observations; local midnight and DST are respected.
- In automatic long-range mode, available raw recorder states after the last hourly statistic are appended. Historical hourly means remain distinct from true extrema; explicit statistics mode is unchanged.
- Improved axis tick precision. Five-language translations and version metadata updated.
- 31 Node logic tests and Chromium smoke test passed, including 20-day statistics, migration, no filled band, permanent logo, double-check marker and disabled-graph request suppression. No external HTTP requests observed. Actual HA v0.1.2 validation remains pending.

## 0.1.1 — Visual alignment & editor cleanup

- Stronger default palette: green best-price outline, orange price line, green minimum, red maximum and subtle blue daily range band.
- Transparent background, adjustable border opacity and optional subtle shadow; card and tile radii aligned. Existing explicit colors remain compatible; a design reset restores the new defaults without altering station configuration.
- Distinct selection indicator and subtle tinted background; selected station name and logo in the chart header. Optional chart logo, no selection marker when the chart is disabled.
- Compact numbered station accordion with one station expanded at a time. Main fields immediately visible, individual status overrides and local logo path in advanced settings.
- Optional related sensor suggestions are applied individually. First sensor selection infers fuel label and can suggest a matching status from the existing HA entity registry. Manual assignments remain available.
- Grouped display, graph and design options, with dependent and advanced controls hidden until relevant. Automatic station names use the recognized brand; manually assigned names are unchanged.
- Updated all five translations and version references. Offline build validates version consistency.
- 22 unit tests plus Chromium integration smoke test passed, including upgrade compatibility, selection, logo toggle, station editor, registry suggestions and design reset. No external HTTP requests observed. Actual HA upgrade test still pending.

## 0.1.0 — initial local test build

- Independent Home Assistant dashboard card and complete visual configuration editor.
- Configurable station order, fuel types, best-price border, optional status and automatic related-entity suggestions.
- Local embedded logo library: 30 images with 26 automatic brand groups; manual variants and generic fallback.
- Native chart with optional daily min/max band and lines, selected-station and comparison modes, recorder history/statistics fallback, five-minute cache.
- Configurable design, graph colors and five interface languages.
- Offline build, unit tests, simulated Chromium UI smoke test and HACS metadata.
- Pending: validation on a real Home Assistant installation, public HACS release and independent logo redistribution-rights review.
