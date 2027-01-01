//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// File:         card.js
// Date:         2026-12-22
// Comments:     Home Assistant dashboard card and lifecycle.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

const CARD_CSS = `
:host{display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,inherit)}
*{box-sizing:border-box}ha-card{display:block;overflow:hidden;padding:14px;position:relative;container-type:inline-size;border-style:solid;box-shadow:var(--card-shadow);background:var(--card-bg);border-radius:var(--radius);border-color:var(--border-color);border-width:var(--border-width)}
.header{display:flex;align-items:center;gap:8px;margin:0 0 12px;font-size:18px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}.header ha-icon{color:var(--primary-color);flex:none}.header span{flex:1}.fuel-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}button{font:inherit;color:inherit;cursor:pointer}button:focus-visible,select:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}.fuel-tabs button{font-size:12px;padding:6px 12px;border:1px solid var(--divider-color,#8886);background:none;border-radius:20px}.fuel-tabs button[aria-pressed=true]{color:var(--primary-color);border-color:var(--primary-color);font-weight:600}.stations{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:8px}.station{display:flex;align-items:center;gap:9px;min-width:0;text-align:left;padding:9px;border:var(--highlight-width) solid transparent;background:transparent;border-radius:var(--tile-radius);position:relative;width:100%;margin:0}.station{box-shadow:inset 0 0 0 1px var(--divider-color,#8883)}.station.is-best{border-color:var(--highlight-color);box-shadow:none}.station:disabled{cursor:default;opacity:1}.station.dim .logo,.station.dim .station-info{opacity:.48}.station:not(.dim) .price.historical{opacity:.48}.selection-check{position:absolute;top:3px;right:4px;width:18px;height:18px;color:#34b7f1;pointer-events:none}.station:not(:disabled) .station-name{padding-right:17px}.logo{width:var(--logo-size);height:var(--logo-size);flex:0 0 var(--logo-size);display:flex;align-items:center;justify-content:center;overflow:hidden}.logo img{width:100%;height:100%;object-fit:contain;display:block}.logo ha-icon{--mdc-icon-size:30px;color:var(--secondary-text-color)}.station-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.station-name{font-size:13px;font-weight:500;overflow-wrap:anywhere;line-height:1.2}.price{font-size:clamp(15px,4.2cqi,23px);font-weight:600;font-variant-numeric:tabular-nums;line-height:1.25;white-space:nowrap;letter-spacing:-.3px}.unit{font-size:.64em;font-weight:500;letter-spacing:0}.status,.delta,.small{font-size:11px;color:var(--secondary-text-color);line-height:1.35}.status.open{color:var(--success-color,#00b83f)}.status.closed{color:var(--secondary-text-color)}.status-dot{display:inline-block;width:6px;height:6px;background:currentColor;border-radius:50%;margin-right:5px;vertical-align:1px}.price-row{border:var(--highlight-width) solid transparent;border-radius:5px;display:flex;align-items:center;justify-content:space-between;padding:1px 3px;gap:3px;min-width:0}.price-row.best{border-color:var(--highlight-color)}.price-row .price{font-size:14px;letter-spacing:0}.fuel-label{font-size:11px;color:var(--secondary-text-color);overflow-wrap:anywhere}.station.all .station-info{gap:2px}.graph{border-top:1px solid var(--divider-color,#8884);margin-top:12px;padding-top:12px;position:relative}.graph-header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.graph-heading{display:flex;align-items:center;gap:9px;min-width:0;flex:1}.graph-logo{width:34px;height:34px;flex:0 0 34px}.graph-heading-text{min-width:0;display:flex;align-items:center}.graph-title{font-size:14px;font-weight:600;min-width:0;overflow-wrap:anywhere}.graph-logo ha-icon{--mdc-icon-size:26px}.graph-header .small{flex:none}.graph-select{font:inherit;font-size:12px;max-width:45%;color:var(--primary-text-color);background:var(--ha-card-background,var(--card-background-color));border:1px solid var(--divider-color,#8885);border-radius:6px;padding:4px}.range-select{font:inherit;font-size:12px;color:var(--secondary-text-color);background:transparent;border:0;border-radius:4px;padding:4px 2px 4px 5px;max-width:45%;flex:none;cursor:pointer;text-align:right}.range-select:hover{color:var(--primary-text-color);background:var(--divider-color,#8883)}.range-select option{background:var(--card-background-color,#262626);color:var(--primary-text-color)}.chart-content{position:relative}.summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;width:86%;margin:10px auto 0;align-items:start}.summary>div{min-width:0}.summary>div:nth-child(1){text-align:left}.summary>div:nth-child(2){text-align:center}.summary>div:nth-child(3){text-align:right}.summary .dim{opacity:.65}.summary .dim .summary-value{color:var(--secondary-text-color)!important}.summary-value{font-size:clamp(12px,3.8cqi,16px);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.summary-current{display:block;width:100%;margin:0;padding:0;border:0;background:transparent;color:inherit;text-align:center;border-radius:4px;line-height:inherit}.summary-current:hover .summary-value{text-decoration:underline;text-underline-offset:3px}.summary-current:focus-visible{outline:2px solid var(--primary-color);outline-offset:3px}.price-chart{display:block;width:100%;overflow:visible;touch-action:pan-y}.gridline{stroke:var(--divider-color,#8885);stroke-dasharray:3 3;stroke-width:1;vector-effect:non-scaling-stroke}.axis-label{fill:var(--secondary-text-color);font-size:10px}.cursor{stroke:var(--primary-text-color);stroke-dasharray:3 3;opacity:.65;pointer-events:none;vector-effect:non-scaling-stroke}.legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;margin:3px 0 0;font-size:11px;color:var(--secondary-text-color)}.legend span{display:inline-flex;align-items:center;gap:4px}.legend i{width:10px;height:2px;display:inline-block}.chart-tooltip{position:absolute;top:auto;bottom:30px;left:54px;padding:7px 10px;background:var(--ha-card-background,var(--card-background-color,#262626));border:1px solid var(--divider-color,#8885);border-radius:6px;box-shadow:0 2px 6px #0003;font-size:11px;z-index:2;pointer-events:none;max-width:80%;color:var(--primary-text-color)}.notice{padding:14px 4px;color:var(--secondary-text-color);font-size:13px;text-align:center}.graph .notice{min-height:60px}.error{color:var(--error-color,#e55)}
@container (max-width:350px){.graph-header:has(.graph-select){flex-wrap:wrap}.graph-header:has(.graph-select) .graph-heading{flex-basis:100%}.graph-header:has(.graph-select) .range-select{margin-left:auto}.stations.all-mode{grid-template-columns:1fr}.station.all .fuel-label{white-space:nowrap}.station.all .price-row{gap:10px}}
.summary-value{overflow-wrap:normal}@container (max-width:340px){.summary{width:96%}}@container (max-width:290px){.station{gap:4px;padding:5px}.logo{width:28px;height:28px;flex-basis:28px}.price{font-size:15px}.station-name{font-size:12px}.summary-value{font-size:13px}}
/* Explicit appearance mode adjusts the internal palette only. User background,
 * outer border and shadow are intentionally unchanged. Auto uses the HA theme. */
ha-card.fuel-light {
 color: #23313b;
 --primary-text-color: #23313b;
 --secondary-text-color: #596873;
 --divider-color: rgba(57,78,94,.24);
 --primary-color: #1576aa;
 --card-background-color: #ffffff;
 --ha-card-background: #ffffff;
 --secondary-background-color: #eff3f6;
}
ha-card.fuel-dark {
 color: #f0f2f4;
 --primary-text-color: #f0f2f4;
 --secondary-text-color: #b6c0c9;
 --divider-color: rgba(218,227,236,.23);
 --primary-color: #75caff;
 --card-background-color: #1d2228;
 --ha-card-background: #1d2228;
 --secondary-background-color: #282e35;
}
`;
let iInstanceSeq = 0;
// The pure functions are also exported when this bundle is loaded in Node for offline tests.
if (typeof module !== 'undefined' && module.exports)
{
	module.exports = {
		VERSION,
		BRANDS,
		TRANSLATIONS,
		LANGUAGES,
		lang,
		t,
		numberFormat,
		DEFAULTS,
		normalizeConfig,
		resetAppearance,
		resolveTheme,
		stationName,
		priceValue,
		priceState,
		statusValue,
		allFuels,
		comparePrices,
		detectBrand,
		localLogo,
		resolveLogo,
		logoCandidates,
		inferFuel,
		suggestRelated,
		historyPoints,
		rawSegments,
		statsSegments,
		dayBins,
		dailyRanges,
		summarize,
		loadHistory,
		requestRaw,
		niceScale,
		stepPath,
		displayRanges,
		referenceDays,
		chartMarkup,
		trimSegments,
		carryPriceGaps,
		carryRangeGaps,
		historyOptions,
		historyLabel,
		closedStationRequests,
		closingTime,
		lastRecordedPrice,
		loadClosedStations,
		displayPrice,
		closedStatusLabel
	};
}
if (typeof HTMLElement !== 'undefined')
{
	class FuelPriceMonitorCard extends HTMLElement
	{

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     constructor
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Initialize card state, shadow root and local history cache.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		constructor()
		{
			super();
			this.attachShadow({ mode: 'open' });
			this._config = normalizeConfig();
			this._hass = null;
			this._fuel = '';
			this._selected = '';
			this._historyDays = null;
			this._cache = new Map();
			this._pending = new Map();
			this._data = null;
			this._activeKey = '';
			this._fingerprint = '';
			this._timer = null;
			this._width = 0;
			this._observer = null;
			this._seq = ++iInstanceSeq;
			this._closedCache = new Map();
			this._closedKeys = '';
			this._closedPending = null;
			this._closedGeneration = 0;
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     getConfigElement
		// Date:         2026-12-22
		// Return Value: HTMLElement
		// Comments:     Create the visual card configuration editor.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		static getConfigElement()
		{
			return document.createElement('fuel-price-monitor-card-editor');
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     getStubConfig
		// Date:         2026-12-22
		// Return Value: object
		// Comments:     Provide a localized default card configuration.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		static getStubConfig(oHass)
		{
			return { title: t(lang({ language: 'auto' }, oHass), 'default_title'), stations: [] };
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     getCardSize
		// Date:         2026-12-22
		// Return Value: number
		// Comments:     Estimate the card height for the Home Assistant dashboard.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		getCardSize()
		{
			return Math.max(2, Math.ceil(this._config.stations.length / this._config.columns) + 1 + (this._config.show_graph ? Math.ceil(this._config.graph_height / 50) + 2 : 0));
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     getGridOptions
		// Date:         2026-12-22
		// Return Value: object
		// Comments:     Provide the default dashboard grid dimensions.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		getGridOptions()
		{
			return { columns: 12, min_columns: 4, rows: 'auto', min_rows: 2 };
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     setConfig
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Apply a validated dashboard configuration and refresh the card.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		setConfig(oRawConfig)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oNextConfig = normalizeConfig(oRawConfig);

			if (JSON.stringify(oNextConfig) === JSON.stringify(this._config) && this._rendered)
			{
				return;
			}
			const oOldConfig = this._config;
			this._config = oNextConfig;
			if (oOldConfig.default_fuel !== oNextConfig.default_fuel)
			{
				this._fuel = '';
			}
			if (oOldConfig.history_days !== oNextConfig.history_days)
			{
				this._historyDays = null;
			}
			this._fingerprint = '';
			this._activeKey = '';
			this._data = null;
			this._sync();
			this._render();
			this._schedule();
			this._ensureHistory();
			this._ensureClosedHistory();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     set hass
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Receive updated Home Assistant state and render only when needed.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		set hass(oHass)
		{
			this._hass = oHass;
			if (!oHass)
			{
				return;
			}
			this._sync();
			const sFingerprint = this._makeFingerprint();
			if (sFingerprint !== this._fingerprint)
			{
				this._fingerprint = sFingerprint;
				this._render();
			}
			this._ensureHistory();
			this._ensureClosedHistory();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     connectedCallback
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Initialize rendering, history refresh and resize observation.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		connectedCallback()
		{
			this._sync();
			this._render();
			this._schedule();
			this._ensureHistory();
			this._ensureClosedHistory();
			if (typeof ResizeObserver !== 'undefined')
			{
				this._observer = new ResizeObserver(aEntries =>
				{
					const iWidth = Math.round(aEntries[0].contentRect.width);
					if (iWidth > 0 && Math.abs(iWidth - this._width) > 2)
					{
						this._width = iWidth;
						this._render();
					}
				});
				this._observer.observe(this);
			}
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     disconnectedCallback
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Release timers and observers when the card is removed.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		disconnectedCallback()
		{
			this._observer?.disconnect();
			this._observer = null;
			if (this._timer)
			{
				clearInterval(this._timer);
			}
			this._timer = null;
			this._activeKey = '';
			this._closedGeneration++;
			this._closedKeys = '';
			this._closedCache.clear();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _schedule
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Manage the periodic local history refresh timer.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_schedule()
		{
			if (this._timer)
			{
				clearInterval(this._timer);
			}
			this._timer = null;
			if (this.isConnected && (this._config.show_graph || this._config.stations.some(oStation => oStation.status_entity)))
			{
				this._timer = setInterval(() =>
				{
					this._ensureHistory(true);
					this._ensureClosedHistory();
				}, CLOSED_REFRESH);
			}
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _sync
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Keep the selected station and fuel consistent with configuration.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_sync()
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const aFuels = allFuels(this._config);

			if (!aFuels.some(oFuel => oFuel.key === this._fuel))
			{
				this._fuel = aFuels.find(oFuel => oFuel.key === fuelKey(this._config.default_fuel))?.key || aFuels[0]?.key || '';
			}
			const aAvailableStations = this._config.stations.filter(oStation => getPrice(oStation, this._fuel));
			if (!aAvailableStations.some(oStation => oStation.id === this._selected))
			{
				this._selected = aAvailableStations[0]?.id || '';
			}
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _makeFingerprint
		// Date:         2026-12-22
		// Return Value: string
		// Comments:     Track display-relevant state changes to avoid unnecessary renders.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_makeFingerprint()
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const aStateValues = this._config.stations.flatMap(oStation => [stationName(oStation, this._hass), statusValue(this._hass, oStation), this._hass?.states?.[oStation.status_entity]?.last_changed, ...oStation.prices.map(oPrice =>
			{
				const oState = this._hass?.states?.[oPrice.entity];
				return [oState?.state, oState?.last_changed, oState?.attributes?.unit_of_measurement, oState?.attributes?.friendly_name, oState?.attributes?.brand, oState?.attributes?.entity_picture];
			})]);

			return JSON.stringify([lang(this._config, this._hass), resolveTheme(this._config, this._hass), this._hass?.config?.time_zone, aStateValues, this._fuel, this._selected]);
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _series
		// Date:         2026-12-22
		// Return Value: array
		// Comments:     Build the selected or comparable graph series in the same unit.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_series()
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oConfig = this._config;
			const oSelectedStation = oConfig.stations.find(oStation => oStation.id === this._selected);

			if (!oSelectedStation)
			{
				return [];
			}
			const oPrice = getPrice(oSelectedStation, this._fuel);
			if (!oPrice)
			{
				return [];
			}
			const sUnit = priceState(this._hass, oPrice.entity, oConfig).unit;
			return (oConfig.graph_mode === 'compare' ? oConfig.stations : [oSelectedStation]).flatMap(oStation =>
			{
				const oPrice = getPrice(oStation, this._fuel);
				if (!oPrice)
				{
					return [];
				}
				const sSeriesUnit = priceState(this._hass, oPrice.entity, oConfig).unit;
				return sSeriesUnit === sUnit ? [{ id: oStation.id, entity: oPrice.entity, name: stationName(oStation, this._hass), unit: sSeriesUnit }] : [];
			});
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _graphConfig
		// Date:         2026-12-22
		// Return Value: object
		// Comments:     Apply the temporary dashboard range without changing saved settings.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_graphConfig()
		{
			return this._historyDays === null ? this._config : { ...this._config, history_days: this._historyDays };
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _setHistoryDays
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Change the runtime chart range and reload the required history.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_setHistoryDays(vValue)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const vDays = vValue === 'max' ? 'max' : Number(vValue);

			if (!historyOptions(this._config.history_days).includes(vDays) || vDays === this._graphConfig().history_days)
			{
				return;
			}
			this._historyDays = vDays === this._config.history_days ? null : vDays;
			this._data = null;
			this._activeKey = '';
			this._render();
			this._ensureHistory();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _ensureHistory
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Reuse cached history and prevent outdated responses from replacing the active graph.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_ensureHistory(bForce = false)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oConfig = this._graphConfig();
			const oHass = this._hass;

			if (!this.isConnected || !oHass || !oConfig.show_graph)
			{
				this._activeKey = '';
				this._data = null;
				return;
			}
			const aSeries = this._series();
			const aIds = uniq(aSeries.map(oSeries => oSeries.entity)).sort();
			if (!aIds.length)
			{
				this._activeKey = '';
				this._data = null;
				return;
			}
			const sKey = JSON.stringify([aIds, oConfig.history_days, oConfig.history_source, oHass.config?.time_zone]);
			if (this._activeKey !== sKey)
			{
				this._activeKey = sKey;
				this._data = this._cache.get(sKey)?.data || null;
				this._render();
			}
			const oCached = this._cache.get(sKey);
			if (!bForce && oCached && Date.now() - oCached.at < 5 * 60 * 1000)
			{
				return;
			}
			if (this._pending.has(sKey))
			{
				return;
			}
			const oTask = loadHistory(oHass, aIds, oConfig).catch(() => ({ start: Date.now() - (oConfig.history_days === 'max' ? 7 : oConfig.history_days) * DAY, end: Date.now(), byEntity: Object.fromEntries(aIds.map(sId => [sId, { segments: [], error: true }])) }));
			this._pending.set(sKey, oTask);
			oTask.then(oData =>
			{
				this._pending.delete(sKey);
				this._cache.set(sKey, { data: oData, at: Date.now() });
				while (this._cache.size > 16)
				{
					this._cache.delete(this._cache.keys().next().value);
				}
				if (this.isConnected && this._config.show_graph && this._activeKey === sKey)
				{
					this._data = oData;
					this._render();
				}
			});
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _ensureClosedHistory
		// Date:         2026-12-23
		// Return Value: none
		// Comments:     Cache one bounded batch; discard results for obsolete closures.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_ensureClosedHistory()
		{
			if (!this.isConnected || !this._hass)
			{
				return;
			}
			const aRequests = closedStationRequests(this._config, this._hass);
			const sKeys = JSON.stringify(aRequests.map(oRequest => oRequest.key));
			if (sKeys !== this._closedKeys)
			{
				this._closedKeys = sKeys;
				this._closedGeneration++;
				const oKeys = new Set(aRequests.map(oRequest => oRequest.key));
				for (const sKey of this._closedCache.keys())
				{
					if (!oKeys.has(sKey))
					{
						this._closedCache.delete(sKey);
					}
				}
			}
			if (this._closedPending)
			{
				return;
			}
			const aMissing = aRequests.filter(oRequest => !this._closedCache.has(oRequest.key) || Date.now() - this._closedCache.get(oRequest.key).at >= CLOSED_REFRESH);
			if (!aMissing.length)
			{
				return;
			}
			const iGeneration = this._closedGeneration;
			const oTask = loadClosedStations(this._hass, aMissing);
			this._closedPending = oTask;
			oTask.then(oData =>
			{
				if (this.isConnected && iGeneration === this._closedGeneration)
				{
					for (const [sKey, oEntry] of oData)
					{
						this._closedCache.set(sKey, { data: oEntry, at: Date.now() });
					}
					this._render();
				}
			}).finally(() =>
			{
				this._closedPending = null;
				if (iGeneration !== this._closedGeneration)
				{
					this._ensureClosedHistory();
				}
			});
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _setFuel
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Change the fuel selection and refresh the corresponding graph.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_setFuel(sFuelKey)
		{
			if (this._fuel === sFuelKey)
			{
				return;
			}
			this._fuel = sFuelKey;
			this._sync();
			this._data = null;
			this._activeKey = '';
			this._render();
			this._ensureHistory();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _setSelected
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Select a station for the graph without changing best-price highlighting.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_setSelected(sStationId)
		{
			if (this._selected === sStationId)
			{
				return;
			}
			this._selected = sStationId;
			if (this._config.graph_mode === 'selected')
			{
				this._data = null;
				this._activeKey = '';
			}
			this._render();
			this._ensureHistory();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _render
		// Date:         2026-12-29
		// Return Value: none
		// Comments:     Render station tiles, graph selection, price summary and interaction handlers.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_render()
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oConfig = this._graphConfig();
			const oHass = this._hass;
			const sLanguage = lang(oConfig, oHass);
			const aFuels = allFuels(oConfig);
			const oCurrentFuel = aFuels.find(oFuel => oFuel.key === this._fuel);
			const bAllMode = oConfig.fuel_display === 'all' && aFuels.length > 1;
			const oClosedByStation = new Map(closedStationRequests(oConfig, oHass).map(oRequest => [oRequest.station.id, this._closedCache.get(oRequest.key)?.data]));
			const fnFormatPrice = (dNumber) => numberFormat(dNumber, sLanguage, oConfig.decimals);
			const oAllRows = new Map(aFuels.map(oFuel => [oFuel.key, comparePrices(oConfig, oHass, oFuel.key)]));
			let aRows = oAllRows.get(this._fuel) || oConfig.stations.map(oStation => ({
				s: oStation,
				status: statusValue(oHass, oStation),
				value: null,
				unit: oConfig.default_unit,
				best: false,
				difference: null
			}));

			if (oConfig.sort === 'name')
			{
				aRows = [...aRows].sort((oFirstRow, oSecondRow) => stationName(oFirstRow.s, oHass).localeCompare(stationName(oSecondRow.s, oHass), sLanguage));
			}
			else if (oConfig.sort === 'price')
			{
				aRows = [...aRows].sort((oFirstRow, oSecondRow) => ((oConfig.exclude_closed && oFirstRow.status === 'closed') ? Infinity : oFirstRow.value ?? Infinity) - ((oConfig.exclude_closed && oSecondRow.status === 'closed') ? Infinity : oSecondRow.value ?? Infinity));
			}
			const sTitle = oConfig.title ? `<div class="header"><ha-icon icon="mdi:gas-station"></ha-icon><span>${esc(oConfig.title)}</span></div>` : '';
			// Auto leaves the existing Home Assistant theme variables unchanged.
			// Only explicitly selected modes override the inner card palette.
			const sThemeClass = oConfig.theme_mode === 'auto' ? '' : 'fuel-' + resolveTheme(oConfig, oHass);
			let sHtml = `<style>${CARD_CSS}</style><ha-card class="${sThemeClass}" style="--columns:${oConfig.columns};--logo-size:${oConfig.logo_size}px;--highlight-color:${oConfig.highlight_color};--highlight-width:${oConfig.highlight_width}px;--radius:${oConfig.border_radius}px;--tile-radius:${Math.max(3, oConfig.border_radius - 3)}px;--card-shadow:${oConfig.show_shadow ? '0 0 5px rgba(0,0,0,.5)' : 'none'};--card-bg:${oConfig.background_opacity ? rgba(oConfig.background_color, oConfig.background_opacity) : 'transparent'};--border-color:${oConfig.show_border ? rgba(oConfig.border_color, oConfig.border_opacity) : 'transparent'};--border-width:${oConfig.show_border ? oConfig.border_width : 0}px">${sTitle}`;
			if (!aFuels.length)
			{
				sHtml += `<div class="notice">${esc(t(sLanguage, 'empty'))}</div></ha-card>`;
				this.shadowRoot.innerHTML = sHtml;
				this._rendered = true;
				return;
			}
			if (aFuels.length > 1 && !bAllMode)
			{
				sHtml += `<div class="fuel-tabs" role="group" aria-label="${esc(t(sLanguage, 'fuel'))}">${aFuels.map(oFuel => `<button type="button" data-fuel="${esc(oFuel.key)}" aria-pressed="${oFuel.key === this._fuel}">${esc(oFuel.label)}</button>`).join('')}</div>`;
			}
			sHtml += `<div class="stations ${bAllMode ? 'all-mode' : ''}">`;
			for (const oRow of aRows)
			{
				const oStation = oRow.s;
				const sName = stationName(oStation, oHass);
				const sStatus = oRow.status;
				const bDim = oConfig.dim_closed && sStatus === 'closed';
				const bSelected = oConfig.show_graph && this._selected === oStation.id;
				const bHasFuel = !!getPrice(oStation, this._fuel);
				const bBest = oConfig.highlight && !bAllMode && oRow.best;
				const oClosed = oClosedByStation.get(oStation.id);
				const sStatusLabel = sStatus === 'closed'
					? closedStatusLabel(oClosed?.closedAt, sLanguage, oHass?.config?.time_zone)
					: sStatus === 'unknown' ? t(sLanguage, 'status_unknown')
					: sStatus === 'open' ? t(sLanguage, 'open') : sStatus;
				const sStatusHtml = oConfig.show_status && sStatus !== 'unconfigured' ? `<div class="status ${sStatus}"><span class="status-dot"></span>${esc(sStatusLabel)}</div>` : '';
				const fnDisplayValue = (oPriceRow, sFuelKey) => displayPrice(oPriceRow?.value, sStatus, getPrice(oStation, sFuelKey)?.entity, oClosed);
				const fnDisplayPrice = (oPriceRow, sFuelKey) =>
				{
					const dValue = fnDisplayValue(oPriceRow, sFuelKey);
					return dValue !== null ? `${esc(fnFormatPrice(dValue))} <span class="unit">${esc(oPriceRow.unit)}</span>` : '—';
				};
				const fnHistoricalClass = (oPriceRow, sFuelKey) => oPriceRow.value === null && fnDisplayValue(oPriceRow, sFuelKey) !== null ? ' historical' : '';
				const dShownPrice = fnDisplayValue(oRow, this._fuel);
				let sPriceHtml = bAllMode ? aFuels.flatMap(oFuel =>
				{
					if (!getPrice(oStation, oFuel.key))
					{
						return [];
					}
					const oFuelRow = oAllRows.get(oFuel.key).find(oCandidateRow => oCandidateRow.s.id === oStation.id);
					return [`<div class="price-row ${oConfig.highlight && oFuelRow.best ? 'best' : ''}"><span class="fuel-label">${esc(oFuel.label)}</span><span class="price${fnHistoricalClass(oFuelRow, oFuel.key)}">${fnDisplayPrice(oFuelRow, oFuel.key)}</span></div>`];
				}).join('') : `<div class="price${fnHistoricalClass(oRow, this._fuel)}">${fnDisplayPrice(oRow, this._fuel)}</div>${oConfig.show_difference && oRow.difference !== null && oRow.difference > 0 ? `<div class="delta">+${esc(fnFormatPrice(oRow.difference))} ${esc(oRow.unit)}</div>` : ''}`;
				sHtml += `<button type="button" class="station ${bBest ? 'is-best' : ''} ${bDim ? 'dim' : ''} ${bSelected ? 'selected' : ''} ${bAllMode ? 'all' : ''}" data-station="${esc(oStation.id)}" ${!oConfig.show_graph || !bHasFuel ? 'disabled' : ''} ${bSelected ? 'aria-pressed="true"' : oConfig.show_graph ? 'aria-pressed="false"' : ''} aria-label="${esc(sName + (dShownPrice === null ? '' : ': ' + fnFormatPrice(dShownPrice) + ' ' + oRow.unit))}">${oConfig.show_logos ? `<span class="logo">${logoMarkup(oStation, oHass)}</span>` : ''}<span class="station-info"><span class="station-name">${esc(sName)}</span>${sPriceHtml}${sStatusHtml}</span>${bSelected ? '<svg class="selection-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 7 17l-5-5m20-2-7.5 7.5L13 16"/></svg>' : ''}</button>`;
			}
			sHtml += '</div>';
			if (oConfig.show_graph)
			{
				const aSeries = this._series();
				const oSelectedSeries = aSeries.find(oSeries => oSeries.id === this._selected) || aSeries[0];
				const oGraphStation = oConfig.stations.find(oStation => oStation.id === oSelectedSeries?.id);
				sHtml += `<div class="graph"><div class="graph-header"><div class="graph-heading">${oGraphStation ? `<span class="logo graph-logo">${logoMarkup(oGraphStation, oHass)}</span>` : ''}<div class="graph-heading-text"><span class="graph-title">${oSelectedSeries ? esc(oSelectedSeries.name) + (oCurrentFuel ? ' · ' + esc(oCurrentFuel.label) : '') : esc(t(sLanguage, 'graph'))}</span></div></div>${bAllMode ? `<select class="graph-select" aria-label="${esc(t(sLanguage, 'fuel'))}">${aFuels.map(oFuel => `<option value="${esc(oFuel.key)}" ${oFuel.key === this._fuel ? 'selected' : ''}>${esc(oFuel.label)}</option>`).join('')}</select>` : ''}<select class="range-select" aria-label="${esc(t(sLanguage, 'history_range'))}" title="${esc(t(sLanguage, 'history_range'))}">${historyOptions(this._config.history_days).map(vDays => `<option value="${vDays}" ${vDays === oConfig.history_days ? 'selected' : ''}>${esc(historyLabel(vDays, sLanguage))}</option>`).join('')}</select></div>`;
				sHtml += '<div class="chart-content">';
				sHtml += !oSelectedSeries ? `<div class="notice">${esc(t(sLanguage, 'no_history'))}</div>` : !this._data ? `<div class="notice">${esc(t(sLanguage, 'loading'))}</div>` : chartMarkup(this._data, aSeries, this._selected, oConfig, sLanguage, oHass?.config?.time_zone, `fuel-clip-${this._seq}`, Math.max(230, (this._width || this.clientWidth || 548) - 28 - (oConfig.show_border ? oConfig.border_width * 2 : 0)));
				sHtml += '</div>';
				const oSelectedData = this._data?.byEntity?.[oSelectedSeries?.entity];
				if (oConfig.show_summary && oSelectedSeries)
				{
					const oActualPrice = priceState(oHass, oSelectedSeries.entity, oConfig);
					const sGraphStatus = oGraphStation ? statusValue(oHass, oGraphStation) : 'unconfigured';
					const dShownPrice = displayPrice(oActualPrice.value, sGraphStatus, oSelectedSeries.entity, oClosedByStation.get(oSelectedSeries.id));
					const aMetrics = [
						['minimum', t(sLanguage, 'minimum'), oSelectedData?.min, oConfig.min_color],
						['current', t(sLanguage, 'current'), dShownPrice, oConfig.line_color],
						['maximum', t(sLanguage, 'maximum'), oSelectedData?.max, oConfig.max_color]
					];
					sHtml += `<div class="summary">${aMetrics.map(([sKey, sLabel, dValue, sColor]) =>
					{
						const sContent = `<span class="small" style="display:block">${esc(sLabel)}</span><span class="summary-value" style="display:block;color:${sColor}">${dValue != null ? esc(fnFormatPrice(dValue)) + ' ' + esc(oSelectedSeries.unit) : '—'}</span>`;
						return `<div data-metric="${sKey}" class="${sKey === 'current' && sGraphStatus === 'closed' && (oConfig.dim_closed || (oActualPrice.value === null && dShownPrice !== null)) ? 'dim' : ''}">${sKey === 'current' && oHass?.states?.[oSelectedSeries.entity] ? `<button type="button" class="summary-current" data-more-info="${esc(oSelectedSeries.entity)}" title="${esc(t(sLanguage, 'open_entity_history'))}">${sContent}</button>` : sContent}</div>`;
					}).join('')}</div>`;
				}
				sHtml += '</div>';
			}
			this.shadowRoot.innerHTML = sHtml + '</ha-card>';
			this._rendered = true;
			this.shadowRoot.querySelectorAll('[data-fuel]').forEach(oButton => oButton.addEventListener('click', () => this._setFuel(oButton.dataset.fuel)));
			this.shadowRoot.querySelectorAll('[data-station]').forEach(oButton => oButton.addEventListener('click', () => this._setSelected(oButton.dataset.station)));
			this.shadowRoot.querySelector('.graph-select')?.addEventListener('change', oEvent => this._setFuel(oEvent.target.value));
			this.shadowRoot.querySelector('.range-select')?.addEventListener('change', oEvent => this._setHistoryDays(oEvent.target.value));
			this.shadowRoot.querySelector('[data-more-info]')?.addEventListener('click', oEvent =>
			{
				oEvent.stopPropagation();
				const sEntityId = oEvent.currentTarget.dataset.moreInfo;
				if (this._hass?.states?.[sEntityId])
				{
					this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: sEntityId }, bubbles: true, composed: true }));
				}
			});
			attachLogoFallbacks(this.shadowRoot, oConfig.stations, oHass);
			if (oConfig.show_graph && this._data)
			{
				attachChartTooltip(this.shadowRoot, this._data, this._series(), oConfig, sLanguage, oHass?.config?.time_zone);
			}
		}
	}
	if (!customElements.get('fuel-price-monitor-card'))
	{
		customElements.define('fuel-price-monitor-card', FuelPriceMonitorCard);
	}
}
