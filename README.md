# Fuel Price Monitor Card

A fast, independent dashboard card for **Home Assistant** that compares fuel prices from your existing entities. Find the cheapest station at a glance and explore its price history without leaving your dashboard.

**v0.1.8** · Custom HACS repository · MIT-licensed code · English / Deutsch / Français / Español / Italiano

[Deutsche Anleitung](INSTALLATION_DE.md) · [Configuration guide](docs/CONFIGURATION.md) · [Changelog](CHANGELOG.md)

<p align="center">
  <img src="docs/screenshots/dark-mode.webp" alt="Dark theme: four E10 stations, opening status and seven-day price chart" width="46%" valign="top" />
  <img src="docs/screenshots/light-mode.webp" alt="Light theme: seven diesel stations and 30-day price history" width="46%" valign="top" />
</p>

*Real Home Assistant screenshots from v0.1.7: dark editor preview (cropped) and light dashboard. Prices are historical screenshot values, not live offers.*

## Why use this card?

- **Compare at a glance.** Highlight the cheapest valid price with a colored border, without moving stations around. Equal best prices are highlighted together.
- **Use any integration.** Tankerkönig, another fuel-price integration, or your own price sensors. Configure only the stations and fuels you actually need.
- **Make it yours.** Optional opening status, price differences, fuel selection, columns, colors, background, border and shadow. The card adapts to light and dark themes.
- **Explore the history.** Optional interactive step chart, daily min/max reference lines, and a 24-hour to 90-day range selector. Click the current price below the chart to open Home Assistant's own entity history dialog.
- **No extra dependencies.** No Mushroom, ApexCharts, card-mod, helpers, additional API keys or external runtime libraries. Thirty embedded logo files, plus a generic icon and optional local overrides.
- **Easy setup.** A visual editor with a numbered, collapsible station list, local sensor suggestions and live preview. YAML is optional.

## Installation

You need Home Assistant and at least one existing numeric fuel-price entity. This card displays data; it does not fetch fuel prices from providers itself.

### HACS (custom repository)

1. Open **HACS** in Home Assistant and select **Custom repositories** from the menu (⋮).
2. Paste the GitHub URL of this repository and choose **Dashboard** (frontend/plugin, depending on your HACS version).
3. Find **Fuel Price Monitor Card**, download it, and reload your dashboard.
4. Open a dashboard, choose **Edit dashboard → Add card**, and search for **Fuel Price Monitor Card**.

This method requires a published GitHub release containing `fuel-price-monitor-card.js`. Installation from the custom repository was confirmed by the maintainer for v0.1.7; the card is not claimed to be listed in the default HACS store. Menu names may vary with your HA/HACS version.

### Manual installation

1. Download `fuel-price-monitor-card.js` from the GitHub release (or use the built file at the repository root).
2. Copy it into your Home Assistant `/config/www/` folder. Create `www` if needed; a first-time folder creation may require a restart.
3. Under **Settings → Dashboards → Resources**, add `/local/fuel-price-monitor-card.js?v=0.1.8` as a **JavaScript module**. Enable Advanced Mode in your profile if the Resources menu is missing.
4. Reload the browser, then add **Fuel Price Monitor Card** to your dashboard.

The single JS file contains the entire card, editor, chart, translations and logos. Do not copy separate image files unless you want custom local logos.

## Configure your first card

**1. Add your stations.** Give the card a title and select **Add station**. Choose the price sensor for each station. Add the stations in the order you want them displayed.

**2. Add optional details.** The card tries to infer the name, fuel and brand. Expand a station to correct these, add more fuel types, choose a logo or select an opening-status entity. Use **Find related sensors** to get local suggestions, if available.

<p align="center">
  <img src="docs/screenshots/editor-overview.webp" alt="Compact numbered station list with the live dashboard preview" width="49%" valign="top" />
  <img src="docs/screenshots/editor-station.webp" alt="Expanded station: fuel label, price sensor, opening status and brand selection" width="49%" valign="top" />
</p>

**3. Set up the display.** The **Price display**, **Price history** and **Design** groups let you adjust the card without editing YAML. You can leave everything at its defaults, or turn the graph off for a compact price-only view.

[See the complete illustrated configuration guide →](docs/CONFIGURATION.md)

## Everyday use

| On the card | What it means |
| --- | --- |
| Green outline (default) | Cheapest valid price; ties are highlighted |
| Blue double check | Station selected for the chart |
| Opening-status label | Open or closed, when a status entity is configured |
| Tap a station | Display its history, if the graph is enabled |
| Time range in chart header | Switch between 24 hours, 3, 7, 14, 30 and 90 days |
| Current price below chart | Open the native Home Assistant more-info/history dialog |

Only configured fuel types are displayed. With a single fuel, no fuel selector is needed. With several, choose a fuel or an all-fuels view. When the graph is disabled, the card performs no history queries.

## Data, history and privacy

The card uses only existing Home Assistant entities, local entity registry suggestions, and HA history/recorder data. It does not contact fuel providers, external image servers, CDNs or analytics services. Your data provider integration remains responsible for refreshing prices.

- Short ranges prefer actual recorded state changes; longer ranges can use hourly Recorder statistics. Availability depends on your Recorder settings and sensor capabilities.
- Gaps after the first known price are visually bridged using the last known value, not invented linear prices. Daily reference lines can also be carried forward. The current price and real historical extrema remain separate from visual gap filling.
- For the unfinished day, the min/max reference lines also consider the previous day's observed extrema. This avoids a misleading early-day drop in the reference lines. The displayed min/max summary still uses observed data.
- Hourly means do not necessarily reach short-lived true peaks. The chart and summary may therefore show different extrema in aggregated history.

[History details and troubleshooting](docs/CONFIGURATION.md#history-and-recorder)

## Logos and contributions

The bundled images are embedded in the built JS. Recognized brands use their embedded logo even if a previously configured entity picture has been deleted. Unknown brands can use local entity images or a generic gas-station icon. A broken custom local logo falls back to the embedded brand or generic icon.

New brands and translations are welcome. Add a logo and alias entry without changing the card logic; see [CONTRIBUTING.md](CONTRIBUTING.md).

The software is MIT-licensed. Third-party logos identify the respective stations; they are not covered by the software license and do not imply endorsement. See [LOGO-SOURCES.txt](LOGO-SOURCES.txt) and [logo notices](docs/LOGOS.md). Original redistribution permissions have not all been independently verified and must be checked before public redistribution.

## Development and support

```sh
python tools/build.py
node --check fuel-price-monitor-card.js
node --test tests/core.test.cjs
```

The build is offline and uses only the Python standard library. The repository includes an optional offline Chromium smoke test. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [coding style](docs/CODING_STYLE.md) for development, and [release instructions](docs/RELEASING.md) for packaging.

**Validation:** v0.1.7 has been displayed on a real Home Assistant installation in both themes, and its installation through HACS as a custom repository was confirmed by the maintainer. v0.1.8 is a source-only readability and maintainability update, with automated regression tests using simulated HA states and history. The v0.1.8 live HA/HACS update and the native more-info dialog still need explicit end-to-end confirmation.

For bug reports, include the card version, Home Assistant version, browser, expected behavior, and relevant sanitized configuration. Never include API keys, access tokens or private URLs.
