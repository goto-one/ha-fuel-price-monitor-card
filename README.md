# Fuel Price Monitor Card

A fast, independent dashboard card for **Home Assistant** that compares fuel prices from your existing entities. Find the cheapest station at a glance and explore its price history without leaving your dashboard.

**v0.2.5** · Available in the default HACS catalog · MIT-licensed code · 10 interface languages

[Deutsche Anleitung](INSTALLATION_DE.md) · [Configuration guide](docs/CONFIGURATION.md) · [Changelog](CHANGELOG.md) · [HACS and validation](docs/HACS_READINESS.md)

[![Validate card](https://github.com/goto-one/ha-fuel-price-monitor-card/actions/workflows/validate.yml/badge.svg)](https://github.com/goto-one/ha-fuel-price-monitor-card/actions/workflows/validate.yml) [![HACS validation](https://github.com/goto-one/ha-fuel-price-monitor-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/goto-one/ha-fuel-price-monitor-card/actions/workflows/hacs.yml)

<p align="center">
  <img src="docs/screenshots/dark-mode.webp" alt="Dark theme: four E10 stations, opening status and seven-day price chart" width="46%" valign="top" />
  <img src="docs/screenshots/light-mode.webp" alt="Light theme: seven diesel stations and 30-day price history" width="46%" valign="top" />
</p>

*Real Home Assistant screenshots from v0.1.7: dark editor preview (cropped) and light dashboard. Prices are historical screenshot values, not live offers.*

## Why use this card?

- **Compare at a glance.** Highlight the cheapest valid price with a colored border, without moving stations around. Equal best prices are highlighted together.
- **See prices after closing.** Confirmed closed stations retain their last valid recorded price if the live sensor becomes unavailable; the status shows the verified closing time when available.
- **Use any integration.** Tankerkönig, another fuel-price integration, or your own price sensors. Configure only the stations and fuels you actually need.
- **Make it yours.** Optional opening status, price differences, fuel selection, columns, colors, background, border and shadow. The card supports Auto/Light/Dark modes without changing saved background transparency.
- **Explore the history.** Optional interactive step chart, daily min/max reference lines, and a range selector from 24 hours to all available history. Click the current price below the chart to open Home Assistant's own entity history dialog.
- **No extra dependencies.** No Mushroom, ApexCharts, card-mod, helpers, additional API keys or external runtime libraries. Thirty embedded logo files, plus a generic icon and optional local overrides.
- **Easy setup.** A visual editor with a numbered, collapsible station list, local sensor suggestions and live preview. YAML is optional.

## Languages

The card and its configuration editor support **Čeština (cs), Deutsch (de), English (en), Español (es), Français (fr), Italiano (it), Nederlands (nl), Polski (pl), Português (pt-PT wording), and Türkçe (tr)**. Choose a language under Advanced settings or let the card follow Home Assistant automatically. Regional language tags fall back to their base language; unsupported languages use English. Existing station names, custom card titles, entity IDs and fuel labels are not translated. Prices and dates use locale-aware formatting; the configured sensor unit is retained without currency conversion.

New translations are welcome. The offline build checks the translation keys actually used in the JavaScript source, all ten language entries and placeholder consistency. This also covers editor field labels, section descriptions and options. The interface translations do not imply that a fuel-price integration is available in every country.

## Installation

You need Home Assistant and at least one existing numeric fuel-price entity. This card displays data; it does not fetch fuel prices from providers itself.

### HACS (recommended)

1. Open **HACS** in Home Assistant and search for **Fuel Price Monitor Card**.
2. Open the repository entry, download the card and reload your dashboard.
3. Open a dashboard, choose **Edit dashboard → Add card**, and search for **Fuel Price Monitor Card**.
4. Configure your existing price entities in the visual editor.

The card was approved and merged into the default HACS catalog in [PR #17006](https://github.com/hacs/default/pull/17006). HACS may need time to refresh its catalog. If the card is not yet visible, the existing custom-repository installation method still works: add `https://github.com/goto-one/ha-fuel-price-monitor-card` as a Dashboard repository in HACS. Existing HACS installations can update normally; no reinstall is required.

Keep one resource registration per card. For an HACS installation, the resource is `/hacsfiles/ha-fuel-price-monitor-card/fuel-price-monitor-card.js` (HACS may append a cache-busting query). Do not add a separate manual `/local/` resource for the same card.

### Manual installation

1. Download `fuel-price-monitor-card.js` from the GitHub release (or use the built file at the repository root).
2. Copy it into your Home Assistant `/config/www/` folder. Create `www` if needed; a first-time folder creation may require a restart.
3. Under **Settings → Dashboards → Resources**, add `/local/fuel-price-monitor-card.js?v=0.2.5` as a **JavaScript module**. Enable Advanced Mode in your profile if the Resources menu is missing.
4. Reload the browser, then add **Fuel Price Monitor Card** to your dashboard.

The single JS file contains the entire card, editor, chart, translations and logos. Do not copy separate image files unless you want custom local logos.

## Configure your first card

**1. Add your stations.** Give the card a title and select **Add station**. Choose the price sensor for each station. Add the stations in the order you want them displayed.

**2. Add optional details.** The card tries to infer the name, fuel and brand. Expand a station to correct these, add more fuel types, choose a logo or select an opening-status entity. Use **Find related sensors** to get local suggestions, if available.

<p align="center">
  <img src="docs/screenshots/editor-overview.webp" alt="Compact numbered station list with the live dashboard preview" width="49%" valign="top" />
  <img src="docs/screenshots/editor-station.webp" alt="Expanded station: fuel label, price sensor, opening status and brand selection" width="49%" valign="top" />
</p>

**3. Set up the display.** The **Price display**, **Price history** and **Design** groups let you adjust the card without editing YAML. Under **Design → Appearance mode**, choose **Automatic (Home Assistant)**, **Light** or **Dark** independently of background opacity and border styling. The default **Automatic** keeps the previous Home Assistant theme behavior. You can also turn the graph off for a compact price-only view.

<p align="center"><img src="docs/screenshots/v0.2.5-theme-dropdown.png" width="390" alt="Appearance mode selector: Automatic, Light or Dark, shown in an offline browser preview" /></p>

*Offline Chromium preview of the new appearance selector. The Home Assistant editor may use different theme colors.*

[See the complete illustrated configuration guide →](docs/CONFIGURATION.md)

## Everyday use

| On the card | What it means |
| --- | --- |
| Green outline (default) | Cheapest valid price; ties are highlighted |
| Blue double check | Station selected for the chart |
| Opening-status label | Open, or closed with the confirmed closing time in the HA time zone (if available) |
| Tap a station | Display its history, if the graph is enabled |
| Time range in chart header | 24 hours, 7, 14, 30 days, 6 months, 1 year or Max |
| Current price below chart | Open the native Home Assistant more-info/history dialog |

Only configured fuel types are displayed. With a single fuel, no fuel selector is needed. With several, choose a fuel or an all-fuels view. When the graph is disabled, no chart history is loaded. Confirmed closed stations can still use a separate, bounded Recorder request for the closing time and last valid price.

## Data, history and privacy

The card uses only existing Home Assistant entities, local entity registry suggestions, and HA history/recorder data. It does not contact fuel providers, external image servers, CDNs or analytics services. Your data provider integration remains responsible for refreshing prices.

- Short ranges prefer actual recorded state changes; longer ranges use hourly Recorder statistics when available. Six months (182 days), one year (365 days) and Max use daily statistics for older data and hourly statistics for yesterday/today, with raw prefix/tail where available in automatic mode. Max starts at the earliest available observation across the displayed series. Availability depends on your Recorder settings and sensor capabilities.
- Gaps after the first known price are visually bridged using the last known value, not invented linear prices. Daily reference lines can also be carried forward. The current price and real historical extrema remain separate from visual gap filling.
- For confirmed closed stations, the last valid raw price is used only when the live price is missing; a still-valid live price is retained. The closing time requires a recorded open-to-closed transition (or a live change supported by earlier Recorder history). Raw history is requested in one batch per card for the preceding seven days, cached for five minutes and refreshed on relevant state changes. When the closure can be confirmed, prices recorded after it are ignored for the fallback. Without a confirmed closing time, the label remains simply closed; without a valid recorded price, the price remains a dash. Historical fallback prices are dimmed and never compete for the best-price border or modify extrema. Reopening immediately removes the fallback; no future opening hours are predicted.
- For the unfinished day, the min/max reference lines also consider the previous day's observed extrema. This avoids a misleading early-day drop in the reference lines. The displayed min/max summary still uses observed data.
- Hourly and daily means do not necessarily reach short-lived true peaks. The chart and summary may therefore show different extrema in aggregated history.

<p align="center"><img src="docs/screenshots/max-history.webp" alt="Max price history covering nearly two years in Home Assistant" width="420" /></p>

*Real v0.2.0 dashboard with Max selected, captured in December 2026. Historical screenshot, not live prices.*

[History details and troubleshooting](docs/CONFIGURATION.md#history-and-recorder)

## Logos and contributions

The bundled images are embedded in the built JS. Recognized brands use their embedded logo even if a previously configured entity picture has been deleted. Unknown brands can use local entity images or a generic gas-station icon. A broken custom local logo falls back to the embedded brand or generic icon.

New brands and translations are welcome. Browse the [logo gallery](docs/LOGO_GALLERY.md). Add a logo and alias entry without changing the card logic; see [CONTRIBUTING.md](CONTRIBUTING.md) for the optional import/optimization tool. The offline build validates the registry and regenerates the gallery.

## Trademarks and Brand Logos

Brand logos are used solely to identify fuel station operators. All trademarks and logos belong to their respective owners. This project is independent and is not affiliated with or endorsed by any fuel station operator. Third-party logos are excluded from the project's MIT license.

The available source and license information remains documented in [LOGO-SOURCES.txt](LOGO-SOURCES.txt) and [logo notices](docs/LOGOS.md). Unknown provenance or permissions remain unresolved; this notice does not grant redistribution rights. The HACS review raised this issue, and approval of the repository does not establish permission to redistribute third-party images. The existing logo assets have been retained unchanged for this maintenance release at the maintainer's request.

## Development and support

```sh
python tools/build.py
node --check fuel-price-monitor-card.js
node --test tests/core.test.cjs
python -m unittest discover -s tests -p "test_*.py"
```

The build is offline and uses only the Python standard library. Tagged releases are built, checked and published with the HACS asset automatically by GitHub Actions; see the release guide. The repository includes an optional offline Chromium smoke test. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [coding style](docs/CODING_STYLE.md) for development, and [release instructions](docs/RELEASING.md) for packaging.

**Validation:** the maintainer confirmed HACS installation and updates through v0.2.0, including an automated release with the JS asset and a real dashboard displaying almost two years of Max history. The official HACS action passed all eight checks on main at commit `65d766d` on December 22, 2026. The maintainer subsequently confirmed approval and default-catalog inclusion in [PR #17006](https://github.com/hacs/default/pull/17006). v0.2.5 adds source-level translation validation, regression tests and maintenance documentation. Hosted validation and live Home Assistant verification of this new release remain pending. Native-speaker review and verification of outstanding logo redistribution rights remain welcome.

For bug reports, include the card version, Home Assistant version, browser, expected behavior, and relevant sanitized configuration. Never include API keys, access tokens or private URLs.
