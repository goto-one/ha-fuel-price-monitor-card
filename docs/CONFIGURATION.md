# Configuration guide

[Back to README](../README.md) · [Deutsche Anleitung](../INSTALLATION_DE.md)

The visual editor is designed to work with minimal setup. Start with one numeric fuel-price sensor per station. All other fields are optional; add only what you need.

## 1. Station list

Add your stations in the desired order. Expand one station at a time; the arrows move it up or down. The red delete button removes the station from this card only, not from Home Assistant. The manual order stays fixed when prices change unless you explicitly choose automatic sorting.

![Real HA visual editor, collapsed station list](screenshots/editor-overview.webp)

## 2. A single station

![Expanded station configuration in HA](screenshots/editor-station.webp)

| Field | What to select |
| --- | --- |
| Fuel type | A label such as E10, E5, Diesel or HVO100. Use the same label for comparable fuels across stations. |
| Price entity | An existing sensor (or compatible numeric entity) with the actual fuel price. |
| Add fuel type | Optional: add another fuel and its price entity. |
| Station name | Override the automatically inferred name if needed. |
| Status entity | Optional: the corresponding open/closed sensor or binary sensor. |
| Brand logo | Auto detection, a bundled brand, or the generic station icon. |
| Find related sensors | Suggest additional fuel/status entities on the same HA device, when registry information is available. You choose which suggestions to apply. |

Advanced station options allow a custom local image path and raw open/closed values. Most users can leave those blank. Common raw states (`on`/`off`, `open`/`closed`, localized equivalents) are recognized automatically. Unknown status is not interpreted as closed. Custom status lists accept comma-separated raw states; when used, unmatched values are unknown.

The card only consumes the entities you assign. It does not configure or query Tankerkönig or any other provider. If you have different integrations, manually select their appropriate entities.

## 3. Price display

![Price display and chart settings](screenshots/editor-display-history.webp)

| Setting | Effect |
| --- | --- |
| Columns | Choose 1–4 columns. Narrow all-fuels layouts use one column for readability. |
| Station order | Manual (default), by price, or by name. |
| Fuel display | When multiple fuels are configured, show one selectable fuel or all fuels. |
| Show logos | Show logos on the station tiles. The chart header retains its logo. |
| Highlight cheapest | Show the best-price border; all tied eligible stations are highlighted. |
| Opening status | Show the assigned status on the tiles. |
| Dim closed stations | Visually dim stations that are known to be closed. |
| Exclude closed from best price | Exclude confirmed closed stations from the best-price comparison. |
| Show price difference | Display the difference from the cheapest comparable price. |

Advanced options include logo size (24–80 px), decimals (0–5) and a fallback unit. Invalid, zero and unavailable prices are not included in the best-price comparison. The comparison is per fuel and reported unit; no currency conversion is performed. When a status is not configured or unknown, the price can still be compared.

### Closed stations and closing time (v0.2.3)

Configure a status entity to enable the automatic closing behavior. For a confirmed closed station the card reads a bounded seven-day raw Recorder history batch, separately from the chart. The batch includes the status entity and all configured fuel-price entities, works even if the chart is disabled, and is cached for five minutes. Relevant status/price changes can trigger a new request. No extra settings or sensors are required.

A verified open-to-closed transition is shown in the configured HA time zone (today, yesterday or date). A history-boundary value or unknown state alone does not establish a closing time. When the live sensor is unavailable, the last valid raw observation at or before the verified closure is used; when the transition is unknown, the last available raw observation is used and the status stays simply closed. A valid live price is retained. Missing history yields the original dash. Reopening or an unknown status disables the fallback immediately.

The historical fallback is presentation-only: it is dimmed even with tile dimming disabled, and cannot participate in best-price comparisons, price differences, or historical extrema. Existing options to dim closed tiles and exclude valid live prices of closed stations are preserved. No future opening times are estimated.

## 4. Price history

| Setting | Effect |
| --- | --- |
| Show price graph | Enable the optional chart. When disabled, no chart history is requested. Closed stations may still request bounded raw history. |
| Graph mode | Show the selected station or compare stations with compatible units. |
| Default range | 24 hours, 7, 14, 30 days, 6 months, 1 year or Max; seven days by default. Custom numeric defaults (1–365 days) can be entered in advanced settings. |
| Show daily minimum and maximum | Display both reference lines together. |
| Show min/current/max | Display the three summary values under the chart. |
| Show legend | Show the chart series legend. |

Tap a tile to select its graph; a blue double check marks the selection. Change the range directly in the chart header: 24 hours, 7, 14, 30 days, 6 months (182 days), 1 year (365 days) or Max (and any other custom configured default). Old 3- and 90-day defaults are migrated to 7 and 182 days respectively. The temporary range persists while switching station or fuel; reloading the card restores the saved default.

The orange current value (or your chosen line color) opens the original Home Assistant more-info/history dialog for the selected sensor when clicked. The card does not provide a separate custom history dialog.

### History and Recorder

- **Auto:** uses raw Recorder history preferentially for up to 10 days, hourly statistics for longer ranges below 182 days, and the other source if the preferred one is unavailable. At 182 days or longer and Max, daily statistics cover older data; hourly statistics cover yesterday and today. Available raw states before the first and after the last statistic are combined without overlap for these long ranges.
- **History:** requests recorded sensor state changes. Prices are drawn as steps rather than sloping interpolations.
- **Statistics:** uses the same hourly/daily resolution rules, means for the main line and minima/maxima for daily limits. A short-lived price peak may be higher than the aggregated mean. In explicit statistics mode, neither a raw prefix nor a raw tail is appended.

**Max:** asks HA for all available statistics or retained raw history as appropriate, then starts the graph at the earliest returned valid observation across the displayed entities. It has no fixed 1-year plot limit. Max respects the selected history source. If no data is returned, the normal empty/error state is shown. Large retained raw histories can take longer to load. Daily aggregation reduces the data volume, but extrema at the edges of a partially included bucket have the precision of that bucket.

History is restricted to what Home Assistant retains. If long-term statistics are unavailable, selecting a longer period cannot recover deleted data. For short gaps or closures, the last known price and daily reference lines are carried forward visually; before the first observation, no price is invented. Tooltips identify carried prices as last known. Summary extrema are based on available recorded observations, not the carried-forward visual reference. The live current price comes directly from the sensor. For a confirmed closed station with a missing live price, the displayed current summary can use the dimmed raw-history fallback described above.

Daily limits use the configured Home Assistant time zone. During the incomplete current day the displayed upper reference is the greater of today's observed maximum and yesterday's, and the lower reference is the lesser of the observed minima, when available. Completed days use their own observed extrema. In comparison mode, the limit lines and summary refer to the selected station. The card does not modify Recorder data.

Advanced options include a custom numeric default range (1–365 days; 3 and 90 map to the replacement presets), chart height, line width and automatic/manual Y-axis. History requests are cached by selection and range; normal periodic refreshes are limited to approximately five-minute intervals. Switching to a new uncached range can initiate a request immediately.

## 5. Design and language

![Design options and language in real HA editor](screenshots/editor-design.webp)

Choose **Appearance mode: Automatic, Light, or Dark** in the Design section. Automatic follows Home Assistant's theme; the two manual modes adjust the internal text and control palette without overriding background opacity, border or shadow. Set background color and opacity, card border color/opacity/width, shadow and corner radius separately. Expand **Colors and lines** to customize the best-price outline and graph colors. **Restore default design** resets appearance only; your stations and sensor assignments remain intact.

The Automatic mode follows Home Assistant's light/dark theme for text and interface colors; Light and Dark may be selected manually. The language can follow Home Assistant automatically or be set to Czech, German, English, Spanish, French, Italian, Dutch, Polish, Portuguese or Turkish. The language applies to card-owned interface text, numbers and dates, not the user's station names, titles or fuel labels. Unsupported HA locales fall back to English.

## Additional theme example

[Earlier dark dashboard example with a transparent background (v0.1.4)](screenshots/dark-dashboard-early.webp). This screenshot predates the interactive range selector; the current dark/light examples are shown in the [README](../README.md).

## Optional YAML

The visual editor is recommended. For users who prefer YAML, the smallest useful configuration looks like this (replace the example entity ID):

```yaml
type: custom:fuel-price-monitor-card
title: Fuel prices
stations:
  - name: My station
    prices:
      - fuel: E10
        entity: sensor.my_station_e10
```

[Example with four stations](../examples/straubing.yaml) · [Example with multiple fuels](../examples/multiple-fuels.yaml)

## Custom logos

Automatic matching uses the station name, sensor metadata or entity ID. For a known brand the embedded image is preferred to an old `entity_picture`. To use your own image, store it under `/config/www/logos/` and enter `/local/logos/my-logo.webp` in the station's advanced options. Local images are optional; supported brands do not need separate files. An unavailable local image falls back to the embedded logo or generic symbol. External image URLs are not loaded by the card.

## Troubleshooting

| Problem | Check |
| --- | --- |
| Card not found | Resource is loaded as a JavaScript module; reload the browser and verify the installed file. |
| No price | Entity exists and has a positive numeric state; check Developer Tools → States. |
| Missing status | Select the correct status entity; check its raw state rather than only the translated label. |
| Incorrect logo | Select the brand manually or set a valid local override; update to v0.1.7 if using an older release. |
| Short or empty history | Check Recorder retention, exclusions and whether the sensor provides statistics. |
| Graph peak differs from Max | Hourly means and true extrema are different; use a shorter range or raw history when available. |
| Update still shows old version | Replace the JS or update through HACS, refresh, and avoid duplicate resources. For manual installs, increment the resource version parameter. |
