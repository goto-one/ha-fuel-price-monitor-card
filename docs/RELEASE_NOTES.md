# Fuel Price Monitor Card v0.2.0

Longer price history and a more maintainable release process.

## Dashboard and configuration

- New chart ranges: **24 hours, 7 days, 14 days, 30 days, 6 months, 1 year and Max**. Six months and one year represent rolling 182- and 365-day ranges. Removed the 3- and 90-day presets.
- Max starts at the earliest available observation for the selected entity (earliest of the displayed entities in comparison mode), rather than reserving years of empty chart space.
- Long ranges use daily statistics for older data and hourly statistics for yesterday/today, with available raw observations before/after statistics in automatic mode. Daily extrema and live sensor prices remain separate from averaged lines and visual gap filling.
- Fixed the former 100-day limit on daily min/max reference lines. Date labels include the year on longer charts.
- Select the default range in the visual editor. Other custom numeric defaults remain available under advanced settings. Legacy 3- and 90-day defaults migrate to 7 and 182 days respectively.

## Maintenance

- Automatic tagged GitHub releases: build, verify version consistency, run tests and attach the correctly named JS for HACS. No manual asset upload is needed after a successful tag workflow.
- Build-time logo registry checks, generated logo gallery, optional local logo import and size optimization tool. Existing 30 embedded logos are unchanged.
- Consistent LF line endings, deterministic offline build and retained readable JavaScript coding style.
- No new runtime dependencies or external data requests by the card.

## Installation and validation

Update through HACS as usual. Your station assignments and design settings are retained. Max only shows data available from Home Assistant's Recorder; it cannot recover deleted data. Older daily aggregates may not reproduce individual intraday price changes.

Local validation: 47 Node logic tests, 8 Python logo registry tests and the offline Chromium regression suite. Live Home Assistant testing of the new ranges and the first hosted GitHub release workflow remain to be confirmed.
