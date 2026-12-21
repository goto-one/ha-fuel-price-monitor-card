# Fuel Price Monitor Card v0.1.7

First public-release candidate of an independent Home Assistant dashboard card for fuel prices.

- Compare any configured fuel-price entities with a fixed station order and a best-price outline.
- Optional opening status, multiple fuel types and 30 embedded logo files with automatic brand matching.
- Optional interactive price chart with daily min/max lines, continuous step rendering over missing intervals, and a 24-hour to 90-day range selector.
- Click the current price under the chart to open Home Assistant's native entity history dialog.
- Visual editor, light/dark theme support, customizable appearance, and five interface languages.
- No additional custom cards, helper entities, runtime libraries or external data/image requests by the card.

**What's new in v0.1.7:** Recognized brands prefer their embedded logos instead of outdated `entity_picture` paths. Broken local overrides fall back to the embedded brand logo or generic icon. No separate image files are required.

**Installation:** Download `fuel-price-monitor-card.js`, or install via HACS as a custom Dashboard repository after publication. Follow the README for setup.

**Validation:** Real HA screenshots in both themes; offline automated tests with simulated entities and history. Live HACS installation and the native more-info window still require end-to-end verification. See the repository for license and logo-source notices.
