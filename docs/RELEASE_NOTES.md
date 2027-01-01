# Fuel Price Monitor Card v0.2.5

## Changes

- Restore the missing manual appearance selector in the visual editor (Design → Appearance mode).
- Choose Automatic (Home Assistant), Light or Dark. Automatic preserves the original theme-following behavior.
- Light and Dark override interface color variables but keep background opacity, card borders, shadows, station data, chart colors and sensor assignments unchanged.
- Add 10-language labels and regression tests without altering the included station logos.

## Installation

Update through HACS. Existing configurations and the release filename `fuel-price-monitor-card.js` are unchanged. Under the card editor, expand **Design** to find the new selector.

The embedded third-party logos are unchanged. Their rights and outstanding permission questions are documented in [logo notices](LOGOS.md) and [source records](../LOGO-SOURCES.txt).
