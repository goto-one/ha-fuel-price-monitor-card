# Fuel Price Monitor Card v0.2.3

## Changes

- Show the last valid fuel price in dimmed form when a confirmed closed station's price sensor becomes unavailable, including the selected station's current summary below the chart.
- Display the verified closing time in the existing status line (e.g. **Geschlossen seit 21:00 Uhr**), with today/yesterday/date formatting in all ten languages and the HA time zone.
- Use bounded, cached Home Assistant raw Recorder history for closed stations, even when the graph is disabled. Never invent prices or future opening times. Restore the live display immediately on reopening.
- Historical replacement prices are excluded from the best-price comparison; price history extrema remain unchanged. The existing display settings, logo assets, HACS configuration and installation method are preserved.

## Installation

Update through the existing custom HACS repository. No configuration migration is needed. A configured open/closed status entity and available Recorder history enable the feature. Without a confirmed closure time the status simply says closed; without a valid price the dash remains. This release does not imply acceptance into the HACS default catalog. Third-party logo redistribution rights and native-speaker review remain outstanding; see `LOGO-SOURCES.txt` and `docs/LOGOS.md`.
