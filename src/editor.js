//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// File:         editor.js
// Date:         2026-12-22
// Comments:     Visual configuration editor and entity selection.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

const EDITOR_CSS = `:host{display:block;color:var(--primary-text-color);font-family:inherit;font-size:14px}*{box-sizing:border-box} .editor{display:flex;flex-direction:column;gap:12px;padding:3px 1px 14px}h3,h4,p{margin:0}h3{font-size:16px}.editor-title{display:flex;align-items:center;justify-content:space-between}.editor-title .version{white-space:nowrap}h4{font-size:14px}.hint{font-size:12px;color:var(--secondary-text-color);line-height:1.45}.field{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}.field>span{font-size:12px;font-weight:500;color:var(--secondary-text-color)}input:not([type=checkbox]),select{font:inherit;color:var(--primary-text-color);background:var(--secondary-background-color,var(--card-background-color,#8881));border:1px solid var(--divider-color,#8885);border-radius:6px;padding:8px;min-height:36px;width:100%;min-width:0}input[type=color]{padding:3px;min-height:34px;cursor:pointer}.row{display:flex;align-items:flex-end;gap:9px;min-width:0}.row.wrap{flex-wrap:wrap}.row.wrap>.field{flex:1 1 130px}.actions{display:flex;align-items:center;gap:5px;margin-left:auto}button{font:inherit;color:var(--primary-color);cursor:pointer;padding:7px 10px;border:1px solid var(--divider-color,#8885);border-radius:6px;background:transparent;white-space:nowrap}button:hover{background:var(--secondary-background-color,#8881)}button:disabled{opacity:.35;cursor:default}button.danger{color:var(--error-color,#d66)}button.add{align-self:flex-start;border-color:var(--primary-color);font-weight:500}.station{padding:10px;border:1px solid var(--divider-color,#8885);border-radius:9px;display:flex;flex-direction:column;gap:10px;min-width:0}.station-heading{display:flex;align-items:center;gap:8px}.station-heading strong{min-width:0;overflow-wrap:anywhere;display:block}.station-heading .station-toggle{border:0;padding:2px 0;background:none;display:flex;gap:8px;align-items:center;flex:1;min-width:0;color:var(--primary-text-color);text-align:left;white-space:normal}.station-title{min-width:0;flex:1}.station-title small{display:block;color:var(--secondary-text-color);font-size:11px;line-height:1.35;margin-top:3px;overflow-wrap:anywhere}.station-chevron{color:var(--secondary-text-color);font-size:16px;flex:none}.station-body{display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:1px solid var(--divider-color,#8883)}.station-heading .actions{margin-left:0;gap:3px}.station-heading .actions button{padding:5px 7px;min-width:25px}.station-heading .danger{font-size:12px}.station-heading ha-icon{flex:none;color:var(--secondary-text-color)}.suggestion{display:flex;align-items:center;gap:6px;min-width:0}.suggestion .hint{flex:1;overflow-wrap:anywhere}.suggestion button{padding:5px 8px}.station-body details{border:0;background:var(--secondary-background-color,#8881)}.editor details[data-section$="-advanced"] summary{font-size:12px;color:var(--secondary-text-color)}.price-config button{min-height:36px}.section-description{font-size:11px;font-weight:400;color:var(--secondary-text-color);margin-top:4px;padding-left:13px}.station-body .add{font-size:13px}.reset-button{align-self:flex-start;white-space:normal;text-align:left}.mini-logo{width:32px;height:26px;object-fit:contain;flex:none}.switch{display:flex;gap:8px;align-items:center;cursor:pointer;line-height:1.3;margin:3px 0}.switch input{accent-color:var(--primary-color);width:17px;height:17px;flex:none}details{border:1px solid var(--divider-color,#8885);border-radius:8px;padding:9px 10px}summary{cursor:pointer;font-weight:600;user-select:none}details .body{display:flex;flex-direction:column;gap:10px;padding-top:12px} .price-config{display:grid;grid-template-columns:minmax(65px,1fr) minmax(110px,2.4fr) auto;gap:6px;align-items:end}ha-entity-picker{width:100%;min-width:0} .version{text-align:right;font-size:11px;color:var(--secondary-text-color)}.section-head{display:flex;justify-content:space-between;align-items:center;gap:6px}.msg{font-size:12px;color:var(--secondary-text-color)}@media(max-width:400px){.row:not(.wrap){flex-wrap:wrap}.price-config{grid-template-columns:1fr auto}.price-config>.field:first-child{grid-column:1/-1}.station-heading .actions button{padding:5px 7px}}`;
if (typeof HTMLElement !== 'undefined')
{
	class FuelPriceMonitorEditor extends HTMLElement
	{

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     constructor
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Initialize the shadow root and editor state.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		constructor()
		{
			super();
			this.attachShadow({ mode: 'open' });
			this._config = normalizeConfig();
			this._hass = null;
			this._expanded = new Set(['stations']);
			this._openStation = '';
			this._suggestions = {};
			this._registry = null;
			this._rendered = false;
			this._messages = {};
			this._renderId = 0;
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     setConfig
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Apply the configuration received from the Home Assistant editor.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		setConfig(oRawConfig)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oConfig = normalizeConfig(oRawConfig);

			if (this._rendered && JSON.stringify(oConfig) === JSON.stringify(this._config))
			{
				return;
			}
			this._config = oConfig;
			if (!oConfig.stations.some(oStation => oStation.id === this._openStation))
			{
				this._openStation = '';
			}
			this._render();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     set hass
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Update entity pickers and refresh the editor when required.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		set hass(oHass)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const bFirstUpdate = !this._hass;

			this._hass = oHass;
			if (bFirstUpdate || !this._rendered || this._renderLanguage !== lang(this._config, oHass))
			{
				this._render();
			}
			else
			{
				this.shadowRoot.querySelectorAll('ha-entity-picker').forEach(oPicker =>
				{
					oPicker.hass = oHass;
				});
			}
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     connectedCallback
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Render the visual editor on its first attachment.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		connectedCallback()
		{
			if (!this._rendered)
			{
				this._render();
			}
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _edit
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Apply an editor change to a copy, normalize and emit the configuration.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_edit(fnEdit)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oNext = clone(this._config);

			fnEdit(oNext);
			this._config = normalizeConfig(oNext);
			this._render();
			dispatchConfig(this, this._config);
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _newId
		// Date:         2026-12-22
		// Return Value: string
		// Comments:     Generate a unique identifier for a new station.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_newId()
		{
			return 'station-' + (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7));
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _getStation
		// Date:         2026-12-22
		// Return Value: object | undefined
		// Comments:     Find a station by its stored identifier.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_getStation(oConfig, sId)
		{
			return oConfig.stations.find(oStation => oStation.id === sId);
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _detect
		// Date:         2026-12-22
		// Return Value: Promise<void>
		// Comments:     Find related entities using the available local entity registry.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		async _detect(sId)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oStation = this._getStation(this._config, sId);
			const oHass = this._hass;
			const sLanguage = lang(this._config, oHass);

			if (!oStation || !oHass)
			{
				return;
			}
			if (!oStation.prices.some(oPrice => oPrice.entity))
			{
				this._messages[sId] = t(sLanguage, 'select_first');
				this._render();
				return;
			}
			this._messages[sId] = t(sLanguage, 'detecting');
			this._render();
			let vRegistry = oHass.entities || {};
			if (this._registry)
			{
				vRegistry = this._registry;
			}
			else
			{
				try
				{
					const vResult = await oHass.callWS({ type: 'config/entity_registry/list' });
					if (Array.isArray(vResult))
					{
						vRegistry = vResult;
						this._registry = vResult;
					}
				}
				catch
				{ /* Non-admin users can still use the frontend registry if available. */
				}
			}
			const oCurrentStation = this._getStation(this._config, sId);
			if (!oCurrentStation)
			{
				return;
			}
			const oFound = suggestRelated(oCurrentStation, oHass, vRegistry);
			this._suggestions[sId] = oFound;
			this._messages[sId] = oFound.prices.some(oPrice => !oCurrentStation.prices.some(oExistingPrice => oExistingPrice.entity === oPrice.entity || fuelKey(oExistingPrice.fuel) === fuelKey(oPrice.fuel) && oExistingPrice.entity)) || (!oCurrentStation.status_entity && oFound.status) ? t(sLanguage, 'suggestions_hint') : t(sLanguage, 'nothing_detected');
			this._render();
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _choosePrice
		// Date:         2026-12-22
		// Return Value: none
		// Comments:     Assign a price sensor and infer optional metadata for the first sensor.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_choosePrice(oConfig, sId, iIndex, sEntityId)
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oStation = this._getStation(oConfig, sId);
			const oPrice = oStation?.prices[iIndex];

			if (!oPrice)
			{
				return;
			}
			const bFirstPrice = !oStation.prices.some(oExistingPrice => oExistingPrice.entity);
			oPrice.entity = sEntityId || '';
			if (bFirstPrice && sEntityId)
			{
				const oState = this._hass?.states?.[sEntityId];
				const sFuel = inferFuel(`${sEntityId.replace(/^\w+\./, '')} ${oState?.attributes?.friendly_name || ''}`);
				if (sFuel && oPrice.fuel === 'E10')
				{
					oPrice.fuel = sFuel;
				}
				const oSuggestions = suggestRelated(oStation, this._hass, this._registry || this._hass?.entities || {});
				if (!oStation.status_entity && oSuggestions.status)
				{
					oStation.status_entity = oSuggestions.status;
				}
			}
			delete this._suggestions[sId];
			delete this._messages[sId];
		}

		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     _render
		// Date:         2026-12-29
		// Return Value: none
		// Comments:     Render grouped controls, station details and local sensor suggestions.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		_render()
		{
			//+++++++++++++++++++++++
			// Local variables
			//+++++++++++++++++++++++
			const oConfig = this._config;
			const oHass = this._hass;
			const sLanguage = lang(oConfig, oHass);
			this._renderLanguage = sLanguage;
			const fnTranslate = sKey => esc(t(sLanguage, sKey));
			const oRoot = this.shadowRoot;
			const oActiveElement = oRoot.activeElement;
			const sRestoreFocus = oActiveElement?.dataset?.focus;
			const iPreviousScroll = oRoot.querySelector('.editor')?.scrollTop || 0;
			const aControls = [];
			const fnAddControl = (sLabel, vValue, sType, fnApply, oOptions = {}) =>
			{
				const sControlKey = 'field-' + aControls.length;
				aControls.push({
					key: sControlKey,
					apply: fnApply,
					type: sType,
					value: vValue,
					opts: oOptions
				});
				let sInner = '';
				if (sType === 'checkbox')
				{
					return `<label class="switch"><input data-control="${sControlKey}" type="checkbox" ${vValue ? 'checked' : ''}>${fnTranslate(sLabel)}</label>`;
				}
				if (sType === 'select')
				{
					sInner = `<select data-control="${sControlKey}" data-focus="${sControlKey}">${oOptions.options.map(aOption => `<option value="${esc(aOption[0])}" ${String(vValue) === String(aOption[0]) ? 'selected' : ''}>${esc(aOption[1])}</option>`).join('')}</select>`;
				}
				else if (sType === 'entity')
				{
					if (customElements.get('ha-entity-picker'))
					{
						sInner = `<ha-entity-picker data-control="${sControlKey}" data-focus="${sControlKey}"></ha-entity-picker>`;
					}
					else
					{
						sInner = `<input data-control="${sControlKey}" data-focus="${sControlKey}" value="${esc(vValue)}" list="entity-list-${oOptions.domains?.join('-') || 'all'}" placeholder="${fnTranslate('entity_placeholder')}">`;
					}
				}
				else
				{
					sInner = `<input data-control="${sControlKey}" data-focus="${sControlKey}" type="${sType}" value="${esc(vValue)}" ${oOptions.min !== undefined ? `min="${oOptions.min}" max="${oOptions.max}" step="${oOptions.step || 1}"` : ''} ${oOptions.placeholder ? `placeholder="${esc(oOptions.placeholder)}"` : ''}>`;
				}
				return `<label class="field"><span>${fnTranslate(sLabel)}</span>${sInner}</label>`;
			};
			const fnGlobalField = (sKey, sType, oOptions = {}) => fnAddControl(sKey, oConfig[sKey], sType, (oDraftConfig, vNewValue) =>
			{
				oDraftConfig[sKey] = vNewValue;
			}, oOptions);
			const fnStationField = (oStation, sKey, sType, oOptions = {}) => fnAddControl(sKey, oStation[sKey], sType, (oDraftConfig, vNewValue) =>
			{
				this._getStation(oDraftConfig, oStation.id)[sKey] = vNewValue;
			}, oOptions);
			const fnOptions = (...aKeys) => aKeys.map(sKey => [sKey, t(sLanguage, sKey)]);
			const fnRow = (...aBody) => `<div class="row wrap">${aBody.join('')}</div>`;
			const fnDetails = (sId, sTitle, sBody, sDescription = '') => `<details data-section="${esc(sId)}" ${this._expanded.has(sId) ? 'open' : ''}><summary>${fnTranslate(sTitle)}${sDescription ? `<div class="section-description">${fnTranslate(sDescription)}</div>` : ''}</summary><div class="body">${sBody}</div></details>`;
			let sHtml = `<style>${EDITOR_CSS}</style><div class="editor"><div class="editor-title"><h3>Fuel Price Monitor Card</h3><span class="version">v${VERSION}</span></div>${fnGlobalField('title', 'text')}`;
			let sStationsMarkup = `<div class="hint">${fnTranslate('station_help_short')}</div>`;

			for (let iIndex = 0; iIndex < oConfig.stations.length; iIndex++)
			{
				const oStation = oConfig.stations[iIndex];
				const sName = oStation.name || oStation.prices.some(oPrice => oPrice.entity) ? stationName(oStation, oHass) : t(sLanguage, 'new_station');
				const bOpen = this._openStation === oStation.id;
				const aFuels = oStation.prices.filter(oPrice => oPrice.entity).map(oPrice => oPrice.fuel);
				const sSummary = [aFuels.join(' · ') || t(sLanguage, 'select_first'), oStation.status_entity ? t(sLanguage, 'status_configured') : ''].filter(Boolean).join(' · ');
				sStationsMarkup += `<section class="station"><div class="station-heading"><button type="button" class="station-toggle" data-action="toggle-station" data-id="${esc(oStation.id)}" aria-expanded="${bOpen}"><span class="station-chevron">${bOpen ? '▾' : '▸'}</span>${logoMarkup(oStation, oHass, 'mini-logo')}<span class="station-title"><strong>${iIndex + 1}. ${esc(sName)}</strong><small>${esc(sSummary)}</small></span></button><div class="actions"><button data-action="up" data-id="${esc(oStation.id)}" ${iIndex === 0 ? 'disabled' : ''} title="${fnTranslate('up')}" aria-label="${fnTranslate('up')}">↑</button><button data-action="down" data-id="${esc(oStation.id)}" ${iIndex === oConfig.stations.length - 1 ? 'disabled' : ''} title="${fnTranslate('down')}" aria-label="${fnTranslate('down')}">↓</button><button class="danger" data-action="remove" data-id="${esc(oStation.id)}" title="${fnTranslate('remove')}" aria-label="${fnTranslate('remove')}">✕</button></div></div>`;
				if (bOpen)
				{
					sStationsMarkup += `<div class="station-body"><h4>${fnTranslate('prices')}</h4>`;
					for (let iSubIndex = 0; iSubIndex < oStation.prices.length; iSubIndex++)
					{
						const oPrice = oStation.prices[iSubIndex];
						sStationsMarkup += `<div class="price-config">${fnAddControl('fuel', oPrice.fuel, 'text', (oDraftConfig, vNewValue) =>
						{
							const oEditedPrice = this._getStation(oDraftConfig, oStation.id).prices[iSubIndex];
							oEditedPrice.fuel = vNewValue || 'E10';
						}, { placeholder: 'E10' })}${fnAddControl('price_entity', oPrice.entity, 'entity', (oDraftConfig, vNewValue) => this._choosePrice(oDraftConfig, oStation.id, iSubIndex, vNewValue), { domains: ['sensor', 'input_number', 'number'] })}<button class="danger" data-action="remove-price" data-id="${esc(oStation.id)}" data-index="${iSubIndex}" title="${fnTranslate('remove')}" aria-label="${fnTranslate('remove')}">✕</button></div>`;
					}
					sStationsMarkup += `<button class="add" data-action="add-price" data-id="${esc(oStation.id)}">+ ${fnTranslate('add_fuel')}</button>${fnStationField(oStation, 'name', 'text', { placeholder: oStation.prices.some(oPrice => oPrice.entity) ? stationName({ ...oStation, name: '' }, oHass) : t(sLanguage, 'auto') })}${fnStationField(oStation, 'status_entity', 'entity', { domains: ['binary_sensor', 'sensor', 'input_boolean', 'input_select', 'switch'] })}${fnStationField(oStation, 'brand', 'select', { options: [['auto', t(sLanguage, 'auto')], ['generic', t(sLanguage, 'generic')], ...BRANDS.map(oBrand => [oBrand.id, oBrand.name]).sort((aFirstBrand, aSecondBrand) => aFirstBrand[1].localeCompare(aSecondBrand[1], sLanguage))] })}`;
					if (oStation.prices.some(oPrice => oPrice.entity))
					{
						sStationsMarkup += `<button data-action="detect" data-id="${esc(oStation.id)}">${fnTranslate('detect_short')}</button>`;
					}
					if (this._messages[oStation.id])
					{
						sStationsMarkup += `<div class="msg">${esc(this._messages[oStation.id])}</div>`;
					}
					const oSuggestions = this._suggestions[oStation.id];
					if (oSuggestions)
					{
						if (oSuggestions.status && !oStation.status_entity)
						{
							sStationsMarkup += `<div class="suggestion"><div class="hint">${fnTranslate('status_entity')}: ${esc(oHass?.states?.[oSuggestions.status]?.attributes?.friendly_name || oSuggestions.status)}</div><button data-action="use-status" data-id="${esc(oStation.id)}">+ ${fnTranslate('use_sensor')}</button></div>`;
						}
						for (let iSubIndex = 0; iSubIndex < oSuggestions.prices.length; iSubIndex++)
						{
							const oPrice = oSuggestions.prices[iSubIndex];
							if (!oStation.prices.some(oExistingPrice => oExistingPrice.entity === oPrice.entity) && !oStation.prices.some(oExistingPrice => fuelKey(oExistingPrice.fuel) === fuelKey(oPrice.fuel) && oExistingPrice.entity))
							{
								sStationsMarkup += `<div class="suggestion"><div class="hint">${esc(oPrice.fuel)} · ${esc(oHass?.states?.[oPrice.entity]?.attributes?.friendly_name || oPrice.entity)}</div><button data-action="use-price" data-id="${esc(oStation.id)}" data-index="${iSubIndex}">+ ${fnTranslate('use_sensor')}</button></div>`;
							}
						}
					}
					sStationsMarkup += fnDetails('station-' + oStation.id + '-advanced', 'advanced', fnStationField(oStation, 'logo', 'text', { placeholder: '/local/logos/my-station.webp' }) + `<div class="hint">${fnTranslate('local_only')}</div>` + (oStation.status_entity ? fnRow(fnStationField(oStation, 'open_values', 'text', { placeholder: 'on, open' }), fnStationField(oStation, 'closed_values', 'text', { placeholder: 'off, closed' })) + `<div class="hint">${fnTranslate('status_help')}</div>` : '')) + '</div>';
				}
				sStationsMarkup += '</section>';
			}
			sStationsMarkup += `<button class="add" data-action="add-station">+ ${fnTranslate('add_station')}</button>`;
			sHtml += fnDetails('stations', 'stations', sStationsMarkup);
			const aFuels = allFuels(oConfig);
			const bHasStatus = oConfig.stations.some(oStation => oStation.status_entity);
			sHtml += fnDetails('display', 'display', fnRow(fnGlobalField('columns', 'number', { min: 1, max: 4 }), fnGlobalField('sort', 'select', { options: [['manual', t(sLanguage, 'manual')], ['price', t(sLanguage, 'price')], ['name', t(sLanguage, 'name_sort')]] })) + (aFuels.length > 1 ? fnGlobalField('fuel_display', 'select', { options: fnOptions('single', 'all') }) + fnGlobalField('default_fuel', 'select', { options: [['', t(sLanguage, 'auto')], ...aFuels.map(oFuel => [oFuel.label, oFuel.label])] }) : '') + fnGlobalField('show_logos', 'checkbox') + fnGlobalField('highlight', 'checkbox') + (bHasStatus ? fnGlobalField('show_status', 'checkbox') + fnGlobalField('dim_closed', 'checkbox') + fnGlobalField('exclude_closed', 'checkbox') : '') + fnGlobalField('show_difference', 'checkbox') + fnDetails('display-advanced', 'advanced', (oConfig.show_logos ? fnGlobalField('logo_size', 'number', { min: 24, max: 80 }) : '') + fnRow(fnGlobalField('decimals', 'number', { min: 0, max: 5 }), fnGlobalField('default_unit', 'text'))), 'display_description');
			let sGraphMarkup = fnGlobalField('show_graph', 'checkbox');
			if (oConfig.show_graph)
			{
				sGraphMarkup += fnRow(fnGlobalField('graph_mode', 'select', { options: fnOptions('selected', 'compare') }), fnGlobalField('history_days', 'select', { options: historyOptions(oConfig.history_days).map(vDays => [vDays, historyLabel(vDays, sLanguage)]) })) + fnGlobalField('show_limits', 'checkbox') + fnGlobalField('show_summary', 'checkbox') + fnGlobalField('show_legend', 'checkbox') + fnDetails('graph-advanced', 'advanced', fnAddControl('history_days_custom', oConfig.history_days === 'max' ? '' : oConfig.history_days, 'number', (oDraftConfig, iDays) =>
				{
					oDraftConfig.history_days = iDays;
				}, { min: 1, max: 365 }) + fnGlobalField('history_source', 'select', { options: fnOptions('auto', 'history', 'statistics') }) + `<div class="hint">${fnTranslate('history_help')}</div>` + fnRow(fnGlobalField('graph_height', 'number', { min: 100, max: 420 }), fnGlobalField('line_width', 'number', { min: .5, max: 5, step: .1 })) + fnGlobalField('axis_mode', 'select', { options: fnOptions('auto', 'manual') }) + (oConfig.axis_mode === 'manual' ? fnRow(fnGlobalField('axis_min', 'number', { min: 0, max: 100000, step: .01 }), fnGlobalField('axis_max', 'number', { min: 0, max: 100000, step: .01 })) : ''));
			}
			sHtml += fnDetails('graph', 'graph', sGraphMarkup, 'graph_description');
			let sDesignMarkup = fnGlobalField('theme_mode', 'select', { options: fnOptions('auto', 'light', 'dark') }) + fnRow(fnGlobalField('background_color', 'color'), fnGlobalField('background_opacity', 'number', { min: 0, max: 100 })) + fnGlobalField('show_border', 'checkbox') + (oConfig.show_border ? fnRow(fnGlobalField('border_color', 'color'), fnGlobalField('border_opacity', 'number', { min: 0, max: 100 }), fnGlobalField('border_width', 'number', { min: 0, max: 5 })) : '') + fnGlobalField('show_shadow', 'checkbox') + fnGlobalField('border_radius', 'number', { min: 0, max: 32 });
			sDesignMarkup += fnDetails('colors-advanced', 'colors', (oConfig.highlight ? fnRow(fnGlobalField('highlight_color', 'color'), fnGlobalField('highlight_width', 'number', { min: 1, max: 5 })) : '') + (oConfig.show_graph ? fnGlobalField('line_color', 'color') + (oConfig.show_limits ? fnRow(fnGlobalField('min_color', 'color'), fnGlobalField('max_color', 'color')) : '') : '') || `<div class="hint">${fnTranslate('nothing_to_configure')}</div>`);
			sDesignMarkup += `<button class="reset-button" data-action="reset-appearance">${fnTranslate('reset_appearance')}</button><div class="hint">${fnTranslate('reset_appearance_help')}</div>`;
			sHtml += fnDetails('design', 'design', sDesignMarkup, 'design_description');
			sHtml += fnDetails('general-advanced', 'advanced', fnGlobalField('language', 'select', { options: [['auto', t(sLanguage, 'auto')], ...Object.entries(LANGUAGES)] }));
			sHtml += `<div class="version">${fnTranslate('local_only_short')}</div></div>`;
			if (!customElements.get('ha-entity-picker'))
			{
				const oGroups = new Map(aControls.filter(oControl => oControl.type === 'entity').map(oControl => [oControl.opts.domains?.join('-') || 'all', oControl.opts.domains]));
				for (const [sDomainGroupKey, aDomains] of oGroups)
				{
					sHtml += `<datalist id="entity-list-${esc(sDomainGroupKey)}">${Object.keys(oHass?.states || {}).filter(sId => !aDomains || aDomains.includes(sId.split('.')[0])).sort().map(sId => `<option value="${esc(sId)}">${esc(oHass.states[sId].attributes?.friendly_name || sId)}</option>`).join('')}</datalist>`;
				}
			}
			oRoot.innerHTML = sHtml;
			this._rendered = true;
			attachLogoFallbacks(oRoot, oConfig.stations, oHass);
			for (const oField of aControls)
			{
				const oElement = oRoot.querySelector(`[data-control="${oField.key}"]`);
				if (!oElement)
				{
					continue;
				}
				const fnChange = vNewValue =>
				{
					if (oField.type === 'number' && (vNewValue === '' || !Number.isFinite(Number(vNewValue))))
					{
						return;
					}
					this._edit(oDraftConfig => oField.apply(oDraftConfig, oField.type === 'number' ? Number(vNewValue) : oField.type === 'checkbox' ? !!vNewValue : vNewValue));
				};
				if (oElement.tagName === 'HA-ENTITY-PICKER')
				{
					oElement.hass = oHass;
					oElement.value = oField.value;
					oElement.includeDomains = oField.opts.domains;
					oElement.allowCustomEntity = true;
					oElement.label = '';
					oElement.addEventListener('value-changed', oEvent =>
					{
						oEvent.stopPropagation();
						const vNewValue = oEvent.detail?.value || '';
						if (vNewValue !== oField.value)
						{
							fnChange(vNewValue);
						}
					});
				}
				else
				{
					oElement.addEventListener('change', oEvent => fnChange(oField.type === 'checkbox' ? oElement.checked : oElement.value));
				}
			}
			oRoot.querySelectorAll('details').forEach(dValue => dValue.addEventListener('toggle', () =>
			{
				if (dValue.open)
				{
					this._expanded.add(dValue.dataset.section);
				}
				else
				{
					this._expanded.delete(dValue.dataset.section);
				}
			}));
			oRoot.querySelectorAll('[data-action]').forEach(oButton => oButton.addEventListener('click', () =>
			{
				const { action: sAction, id: sId, index: sActionIndex } = oButton.dataset;
				if (sAction === 'detect')
				{
					this._detect(sId);
					return;
				}
				if (sAction === 'toggle-station')
				{
					this._openStation = this._openStation === sId ? '' : sId;
					this._render();
					return;
				}
				if (sAction === 'reset-appearance')
				{
					this._edit(oDraftConfig => resetAppearance(oDraftConfig));
					return;
				}
				this._edit(oDraftConfig =>
				{
					const iIndex = oDraftConfig.stations.findIndex(oStation => oStation.id === sId);
					const oStation = oDraftConfig.stations[iIndex];
					switch (sAction)
					{
						case 'add-station': {
							const sNewId = this._newId();
							oDraftConfig.stations.push({ id: sNewId, name: '', brand: 'auto', prices: [{ fuel: 'E10', entity: '' }] });
							this._openStation = sNewId;
							this._expanded.add('stations');
							break;
						}
						case 'remove':
							if (iIndex >= 0)
							{
								oDraftConfig.stations.splice(iIndex, 1);
								if (this._openStation === sId)
								{
									this._openStation = '';
								}
								delete this._suggestions[sId];
								delete this._messages[sId];
							}
							break;
						case 'up':
							if (iIndex > 0)
							{
								[oDraftConfig.stations[iIndex - 1], oDraftConfig.stations[iIndex]] = [oDraftConfig.stations[iIndex], oDraftConfig.stations[iIndex - 1]];
							}
							break;
						case 'down':
							if (iIndex >= 0 && iIndex < oDraftConfig.stations.length - 1)
							{
								[oDraftConfig.stations[iIndex + 1], oDraftConfig.stations[iIndex]] = [oDraftConfig.stations[iIndex], oDraftConfig.stations[iIndex + 1]];
							}
							break;
						case 'add-price':
							if (oStation)
							{
								const aLabels = ['E10', 'E5', 'Diesel', 'Super Plus', 'HVO100', 'LPG'];
								let sFuel = aLabels.find(sFirst => !oStation.prices.some(oPrice => fuelKey(oPrice.fuel) === fuelKey(sFirst))) || 'Fuel ' + (oStation.prices.length + 1);
								let sKey = oStation.prices.length + 1;
								while (oStation.prices.some(oPrice => fuelKey(oPrice.fuel) === fuelKey(sFuel)))
								{
									sFuel = 'Fuel ' + (++sKey);
								}
								oStation.prices.push({ fuel: sFuel, entity: '' });
							}
							break;
						case 'remove-price':
							if (oStation)
							{
								oStation.prices.splice(Number(sActionIndex), 1);
							}
							break;
						case 'use-status':
							if (oStation && !oStation.status_entity)
							{
								oStation.status_entity = this._suggestions[sId]?.status || '';
							}
							break;
						case 'use-price': {
							const oPrice = this._suggestions[sId]?.prices[Number(sActionIndex)];
							if (oStation && oPrice && !oStation.prices.some(oExistingPrice => oExistingPrice.entity === oPrice.entity))
							{
								const oSamePrice = oStation.prices.find(oExistingPrice => fuelKey(oExistingPrice.fuel) === fuelKey(oPrice.fuel));
								if (oSamePrice && !oSamePrice.entity)
								{
									oSamePrice.entity = oPrice.entity;
								}
								else if (!oSamePrice)
								{
									oStation.prices.push({ ...oPrice });
								}
							}
							break;
						}
					}
				});
			}));
			if (sRestoreFocus)
			{
				const oElement = oRoot.querySelector(`[data-focus="${sRestoreFocus}"]`);
				if (oElement?.tagName === 'INPUT' && oActiveElement?.type === 'text')
				{
					oElement.focus({ preventScroll: true });
				}
			}
			if (iPreviousScroll)
			{
				oRoot.querySelector('.editor').scrollTop = iPreviousScroll;
			}
		}
	}
	if (!customElements.get('fuel-price-monitor-card-editor'))
	{
		customElements.define('fuel-price-monitor-card-editor', FuelPriceMonitorEditor);
	}
	window.customCards = window.customCards || [];
	if (!window.customCards.some(oConfig => oConfig.type === 'fuel-price-monitor-card'))
	{
		window.customCards.push({
			type: 'fuel-price-monitor-card',
			name: 'Fuel Price Monitor Card',
			description: 'Compare fuel prices from any Home Assistant entity. Local logos and optional history.',
			preview: true,
			documentationURL: 'https://github.com/goto-one/ha-fuel-price-monitor-card'
		});
	}
	console.info('%c FUEL PRICE MONITOR CARD %c v' + VERSION + ' ', 'background:#176b94;color:white;font-weight:bold', 'background:#333;color:white');
}
