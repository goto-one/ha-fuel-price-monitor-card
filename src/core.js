//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// File:         core.js
// Date:         2026-12-22
// Comments:     Configuration, pricing, station metadata and local logo helpers.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

const VERSION = '0.2.5';
const DEFAULTS = {
	title: 'Fuel prices',
	language: 'auto',
	theme_mode: 'auto',
	columns: 2,
	sort: 'manual',
	fuel_display: 'single',
	default_fuel: '',
	show_logos: true,
	logo_size: 42,
	show_status: true,
	dim_closed: true,
	exclude_closed: true,
	show_difference: false,
	highlight: true,
	highlight_color: '#00b83f',
	highlight_width: 2,
	decimals: 3,
	default_unit: '€',
	show_graph: true,
	graph_mode: 'selected',
	history_days: 7,
	history_source: 'auto',
	graph_height: 175,
	show_limits: true,
	show_legend: true,
	show_summary: true,
	line_color: '#ff9800',
	min_color: '#00b83f',
	max_color: '#e53935',
	line_width: 2,
	axis_mode: 'auto',
	axis_min: 1.0,
	axis_max: 3.0,
	background_color: '#ffffff',
	background_opacity: 0,
	show_border: true,
	border_color: '#000000',
	border_opacity: 40,
	border_width: 1,
	border_radius: 12,
	show_shadow: true,
	stations: []
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     asText
// Date:         2026-12-22
// Return Value: string
// Comments:     Accept a string value or use the supplied fallback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const asText = (vValue, sFallback = '') =>
{
	return typeof vValue === 'string' ? vValue : sFallback;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flag
// Date:         2026-12-22
// Return Value: boolean
// Comments:     Accept a boolean value or use the supplied fallback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const flag = (vValue, bFallback) =>
{
	return typeof vValue === 'boolean' ? vValue : bFallback;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     clamp
// Date:         2026-12-22
// Return Value: number
// Comments:     Validate and constrain a numeric configuration value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const clamp = (vValue, dMinimum, dMaximum, dFallback) =>
{
	return vValue !== '' && vValue !== null && Number.isFinite(Number(vValue)) ? Math.max(dMinimum, Math.min(dMaximum, Number(vValue))) : dFallback;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     hex
// Date:         2026-12-22
// Return Value: string
// Comments:     Accept a six-digit hexadecimal color or use the fallback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const hex = (vValue, sFallback) =>
{
	return typeof vValue === 'string' && /^#[\da-f]{6}$/i.test(vValue) ? vValue : sFallback;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     enumVal
// Date:         2026-12-22
// Return Value: value
// Comments:     Return an allowed configuration value or its fallback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const enumVal = (vValue, aAllowed, vFallback) =>
{
	return aAllowed.includes(vValue) ? vValue : vFallback;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     esc
// Date:         2026-12-22
// Return Value: string
// Comments:     Escape text before inserting it into HTML or SVG markup.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const esc = (vValue) =>
{
	return String(vValue ?? '').replace(/[&<>"']/g, sCharacter => ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;'
	}[sCharacter]));
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     norm
// Date:         2026-12-22
// Return Value: string
// Comments:     Normalize text for case- and accent-insensitive matching.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const norm = (vValue) =>
{
	return String(vValue ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     fuelKey
// Date:         2026-12-22
// Return Value: string
// Comments:     Convert a fuel label to its comparison key.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const fuelKey = (vValue) =>
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sFuelKey = norm(String(vValue ?? '').replace(/\+/g, ' plus ')).replace(/\s/g, '');

	return ({ supere10: 'e10', supere5: 'e5' })[sFuelKey] || sFuelKey;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     uniq
// Date:         2026-12-22
// Return Value: array
// Comments:     Remove duplicate values without changing their order.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const uniq = (aValues) =>
{
	return [...new Set(aValues)];
};
// Runtime range choices are separate from the saved editor configuration.
const HISTORY_PRESETS = Object.freeze([1, 7, 14, 30, 182, 365, 'max']);

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeHistoryDays
// Date:         2026-12-22
// Return Value: number | string
// Comments:     Normalize ranges; migrate the two retired presets without losing other custom ranges.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function normalizeHistoryDays(vDays)
{
	if (vDays === 'max')
	{
		return 'max';
	}
	const iDays = Math.round(clamp(vDays, 1, 365, 7));
	return iDays === 3 ? 7 : iDays === 90 ? 182 : iDays;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     historyOptions
// Date:         2026-12-22
// Return Value: array
// Comments:     Return the preset ranges and the configured default, sorted by days.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function historyOptions(vDefaultDays)
{
	const vDays = normalizeHistoryDays(vDefaultDays);
	const aDays = uniq([...HISTORY_PRESETS.filter(vPreset => vPreset !== 'max'), ...(vDays === 'max' ? [] : [vDays])]);
	return [...aDays.sort((iFirstDays, iSecondDays) => iFirstDays - iSecondDays), 'max'];
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     historyLabel
// Date:         2026-12-29
// Return Value: string
// Comments:     Format the selected history range in the interface language.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function historyLabel(vDays, sLanguage)
{
	// Translate the finite preset choices explicitly so the build can check every key.
	const sLabel = ({
		1: t(sLanguage, 'last_24_hours'),
		182: t(sLanguage, 'half_year'),
		365: t(sLanguage, 'one_year'),
		max: t(sLanguage, 'range_max')
	})[vDays];
	if (sLabel)
	{
		return sLabel;
	}
	const sDays = sLanguage === 'cs' && vDays >= 2 && vDays <= 4 ? t(sLanguage, 'days_few') : t(sLanguage, 'days');
	return `${vDays} ${sDays}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     lang
// Date:         2026-12-22
// Return Value: string
// Comments:     Select one of the supported interface languages.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const lang = (oConfig, oHass) =>
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sLocale = oConfig.language === 'auto' ? (oHass?.locale?.language || oHass?.language || 'en') : oConfig.language;
	const sLanguage = asText(sLocale, 'en').toLowerCase().split(/[-_]/)[0];

	return Object.hasOwn(LANGUAGES, sLanguage) ? sLanguage : 'en';
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     resolveTheme
// Date:         2027-01-01
// Return Value: string
// Comments:     Select Light/Dark manually or follow Home Assistant in Auto.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function resolveTheme(oConfig, oHass)
{
	const sMode = oConfig?.theme_mode;
	return sMode === 'dark' || (sMode !== 'light' && oHass?.themes?.darkMode === true) ? 'dark' : 'light';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     t
// Date:         2026-12-22
// Return Value: string
// Comments:     Resolve a translation, falling back to English or the key.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const t = (sLanguage, sKey) =>
{
	return TRANSLATIONS[sKey]?.[sLanguage] ?? TRANSLATIONS[sKey]?.en ?? sKey;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     clone
// Date:         2026-12-22
// Return Value: value
// Comments:     Create an independent JSON-compatible copy.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const clone = vValue =>
{
	return JSON.parse(JSON.stringify(vValue));
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     numberFormat
// Date:         2026-12-22
// Return Value: string
// Comments:     Format a finite price using the configured decimal precision.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const numberFormat = (dValue, sLanguage, iDecimals = 3) =>
{
	return Number.isFinite(dValue) ? new Intl.NumberFormat(sLanguage, { minimumFractionDigits: iDecimals, maximumFractionDigits: iDecimals }).format(dValue) : '—';
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeConfig
// Date:         2026-12-22
// Return Value: object
// Comments:     Validate configuration and migrate legacy graph switches.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function normalizeConfig(oRawConfig = {})
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oConfig = { ...oRawConfig, ...DEFAULTS, type: 'custom:fuel-price-monitor-card' };

	for (const [sKey, vDefault] of Object.entries(DEFAULTS))
	{
		if (typeof vDefault === 'boolean')
		{
			oConfig[sKey] = flag(oRawConfig[sKey], vDefault);
		}
	}
	// Migrate old switches: any previously visible limit stays visible, now as a pair.
	oConfig.show_limits = flag(oRawConfig.show_limits, ['show_min', 'show_max', 'show_band'].some(sKey => typeof oRawConfig[sKey] === 'boolean') ? ['show_min', 'show_max', 'show_band'].some(sKey => flag(oRawConfig[sKey], true)) : DEFAULTS.show_limits);
	for (const sKey of ['show_graph_logo', 'selection_color', 'show_band', 'show_min', 'show_max', 'band_color', 'band_opacity'])
	{
		delete oConfig[sKey];
	}
	for (const sKey of ['title', 'default_fuel', 'default_unit'])
	{
		oConfig[sKey] = asText(oRawConfig[sKey], DEFAULTS[sKey]);
	}
	for (const [sKey, aAllowed] of Object.entries({
		language: ['auto', ...Object.keys(LANGUAGES)],
		theme_mode: ['auto', 'light', 'dark'],
		sort: ['manual', 'price', 'name'],
		fuel_display: ['single', 'all'],
		graph_mode: ['selected', 'compare'],
		history_source: ['auto', 'history', 'statistics'],
		axis_mode: ['auto', 'manual']
	}))
	{
		oConfig[sKey] = enumVal(oRawConfig[sKey], aAllowed, DEFAULTS[sKey]);
	}
	for (const [sKey, aLimits] of Object.entries({
		columns: [1, 4],
		logo_size: [24, 80],
		decimals: [0, 5],
		graph_height: [100, 420],
		line_width: [0.5, 5],
		highlight_width: [1, 5],
		axis_min: [0, 100000],
		axis_max: [0, 100000],
		background_opacity: [0, 100],
		border_opacity: [0, 100],
		border_width: [0, 5],
		border_radius: [0, 32]
	}))
	{
		oConfig[sKey] = clamp(oRawConfig[sKey], ...aLimits, DEFAULTS[sKey]);
	}
	for (const sKey of ['columns', 'logo_size', 'decimals', 'graph_height', 'background_opacity', 'border_opacity', 'border_radius'])
	{
		oConfig[sKey] = Math.round(oConfig[sKey]);
	}
	oConfig.history_days = normalizeHistoryDays(oRawConfig.history_days);
	for (const sKey of ['highlight_color', 'line_color', 'min_color', 'max_color', 'background_color', 'border_color'])
	{
		oConfig[sKey] = hex(oRawConfig[sKey], DEFAULTS[sKey]);
	}
	const oStationIds = new Set();
	oConfig.stations = (Array.isArray(oRawConfig.stations) ? oRawConfig.stations : []).filter(oStation => oStation && typeof oStation === 'object').map((oStation, iIndex) =>
	{
		let sId = asText(oStation.id, `station-${iIndex + 1}`).trim() || `station-${iIndex + 1}`;
		while (oStationIds.has(sId))
		{
			sId += '-';
		}
		oStationIds.add(sId);
		const aPrices = (Array.isArray(oStation.prices) ? oStation.prices : []).filter(oPrice => oPrice && typeof oPrice === 'object').map(oPrice => ({ fuel: asText(oPrice.fuel, 'E10').trim() || 'E10', entity: asText(oPrice.entity).trim() }));
		const oSeenKeys = new Set();
		const aUniquePrices = aPrices.filter(oPrice =>
		{
			const sKey = fuelKey(oPrice.fuel);
			if (oSeenKeys.has(sKey))
			{
				return false;
			}
			oSeenKeys.add(sKey);
			return true;
		});
		return {
			id: sId,
			name: asText(oStation.name),
			brand: asText(oStation.brand, 'auto') || 'auto',
			logo: asText(oStation.logo),
			status_entity: asText(oStation.status_entity),
			open_values: asText(oStation.open_values),
			closed_values: asText(oStation.closed_values),
			prices: aUniquePrices
		};
	});
	return oConfig;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     priceValue
// Date:         2026-12-22
// Return Value: number | null
// Comments:     Parse a positive price; unavailable or invalid values remain missing.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function priceValue(vRaw)
{
	if (typeof vRaw !== 'number' && typeof vRaw !== 'string')
	{
		return null;
	}
	const sPrice = String(vRaw).trim();
	if (!/^\+?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(sPrice))
	{
		return null;
	}
	const dPrice = Number(sPrice.replace(',', '.'));
	return Number.isFinite(dPrice) && dPrice > 0 ? dPrice : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     displayUnit
// Date:         2026-12-22
// Return Value: string
// Comments:     Normalize common currency unit labels for display and comparison.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function displayUnit(sUnit)
{
	return ({ EUR: '€', USD: 'USD', GBP: '£' })[sUnit.trim().toUpperCase()] || sUnit.trim();
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     priceState
// Date:         2026-12-22
// Return Value: object
// Comments:     Read the current price, unit and raw state of a configured entity.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function priceState(oHass, sEntityId, oConfig)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oState = oHass?.states?.[sEntityId];

	return { value: priceValue(oState?.state), unit: displayUnit(asText(oState?.attributes?.unit_of_measurement, oConfig.default_unit) || oConfig.default_unit), state: oState };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     statusValue
// Date:         2026-12-22
// Return Value: string
// Comments:     Resolve the optional opening status using raw or custom state values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function statusValue(oHass, oStation)
{
	if (!oStation.status_entity)
	{
		return 'unconfigured';
	}
	const oState = oHass?.states?.[oStation.status_entity];
	const sStatus = norm(oState?.state);
	if (!sStatus || ['unavailable', 'unknown', 'none', 'null'].includes(sStatus))
	{
		return 'unknown';
	}
	const aCustomOpen = oStation.open_values.split(',').map(norm).filter(Boolean);
	const aCustomClosed = oStation.closed_values.split(',').map(norm).filter(Boolean);
	if (aCustomOpen.includes(sStatus))
	{
		return 'open';
	}
	if (aCustomClosed.includes(sStatus))
	{
		return 'closed';
	}
	if (aCustomOpen.length || aCustomClosed.length)
	{
		return 'unknown';
	}
	if (['on', 'open', 'opened', 'geoffnet', 'offen', 'true', '1', 'ouvert', 'ouverte', 'abierto', 'abierta', 'aperto', 'aperta', 'aberto', 'aberta', 'acik', 'acık', 'otevreno', 'otevreny', 'otwarte', 'otwarty', ...Object.values(TRANSLATIONS.open).map(norm)].includes(sStatus))
	{
		return 'open';
	}
	if (['off', 'closed', 'geschlossen', 'false', '0', 'ferme', 'fermee', 'cerrado', 'cerrada', 'chiuso', 'chiusa', 'fechado', 'fechada', 'kapalı', 'kapali', 'zavreno', 'zavreny', 'zamkniete', 'zamkniety', ...Object.values(TRANSLATIONS.closed).map(norm)].includes(sStatus))
	{
		return 'closed';
	}
	return 'unknown';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     allFuels
// Date:         2026-12-22
// Return Value: array
// Comments:     Collect distinct configured fuel types in their original order.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function allFuels(oConfig)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oFuelMap = new Map();

	for (const oStation of oConfig.stations)
	{
		for (const oPrice of oStation.prices)
		{
			if (oPrice.entity && !oFuelMap.has(fuelKey(oPrice.fuel)))
			{
				oFuelMap.set(fuelKey(oPrice.fuel), oPrice.fuel);
			}
		}
	}
	return [...oFuelMap].map(([sKey, sLabel]) => ({ key: sKey, label: sLabel }));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getPrice
// Date:         2026-12-22
// Return Value: object | undefined
// Comments:     Find the configured price entity for a given fuel key.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function getPrice(oStation, sFuelKey)
{
	return oStation.prices.find(oPrice => fuelKey(oPrice.fuel) === sFuelKey && oPrice.entity);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stationBrand
// Date:         2026-12-22
// Return Value: string
// Comments:     Recognize a station brand from its name and entity metadata.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stationBrand(oStation, oHass)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aStates = oStation.prices.map(oPrice => oHass?.states?.[oPrice.entity]).filter(Boolean);

	return detectBrand([oStation.name, ...aStates.map(oState => oState.attributes?.brand), ...aStates.map(oState => oState.attributes?.friendly_name), ...oStation.prices.map(oPrice => oPrice.entity.replace(/^\w+\./, ''))]);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stationName
// Date:         2026-12-22
// Return Value: string
// Comments:     Keep an explicit name or infer a suitable station label.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stationName(oStation, oHass)
{
	if (oStation.name.trim())
	{
		return oStation.name.trim();
	}
	const oPrice = oStation.prices.find(oPrice => oPrice.entity);
	const oState = oHass?.states?.[oPrice?.entity];
	const sBrandId = stationBrand(oStation, oHass);
	return BRANDS.find(oBrand => oBrand.id === sBrandId)?.name || asText(oState?.attributes?.friendly_name, oPrice?.entity || '').trim() || oStation.id;
}
const APPEARANCE_KEYS = ['theme_mode', 'highlight_color', 'highlight_width', 'line_color', 'min_color', 'max_color', 'line_width', 'background_color', 'background_opacity', 'show_border', 'border_color', 'border_opacity', 'border_width', 'border_radius', 'show_shadow'];

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     resetAppearance
// Date:         2026-12-22
// Return Value: object
// Comments:     Restore visual defaults without changing station or graph assignments.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function resetAppearance(oConfig)
{
	for (const sKey of APPEARANCE_KEYS)
	{
		oConfig[sKey] = DEFAULTS[sKey];
	}
	return oConfig;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     comparePrices
// Date:         2026-12-22
// Return Value: array
// Comments:     Compare compatible price units and mark eligible cheapest stations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function comparePrices(oConfig, oHass, sFuelKey)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aRows = oConfig.stations.map(oStation => ({ s: oStation, status: statusValue(oHass, oStation), ...priceState(oHass, getPrice(oStation, sFuelKey)?.entity, oConfig) }));
	const oBestByUnit = new Map();

	for (const oRow of aRows)
	{
		if (oRow.value === null || (oConfig.exclude_closed && oRow.status === 'closed'))
		{
			continue;
		}
		const dPreviousBest = oBestByUnit.get(oRow.unit);
		if (dPreviousBest === undefined || oRow.value < dPreviousBest)
		{
			oBestByUnit.set(oRow.unit, oRow.value);
		}
	}
	return aRows.map(oRow => ({ ...oRow, best: oRow.value !== null && !(oConfig.exclude_closed && oRow.status === 'closed') && oBestByUnit.has(oRow.unit) && Math.abs(oRow.value - oBestByUnit.get(oRow.unit)) < 1e-8, difference: oRow.value !== null && oBestByUnit.has(oRow.unit) && !(oConfig.exclude_closed && oRow.status === 'closed') ? oRow.value - oBestByUnit.get(oRow.unit) : null }));
}
// Brand detection uses complete word sequences, never substring matching (e.g. Eni inside "benin").

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     detectBrand
// Date:         2026-12-22
// Return Value: string
// Comments:     Match full brand aliases; avoid accidental substring matches.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function detectBrand(aValues)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	let oBestMatch = null;

	for (const vValue of aValues)
	{
		const sNormalized = ' ' + norm(vValue) + ' ';
		for (const oBrand of BRANDS)
		{
			for (const sAlias of oBrand.aliases)
			{
				const sAliasKey = norm(sAlias);
				if (sAliasKey && sNormalized.includes(' ' + sAliasKey + ' ') && (!oBestMatch || sAliasKey.length > oBestMatch.length))
				{
					oBestMatch = { id: oBrand.id, length: sAliasKey.length };
				}
			}
		}
		if (oBestMatch)
		{
			return oBestMatch.id;
		}
	}
	return '';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     localLogo
// Date:         2026-12-22
// Return Value: string
// Comments:     Accept only permitted same-origin Home Assistant image paths.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function localLogo(vValue, sOrigin = typeof location !== 'undefined' ? location.origin : 'https://homeassistant.local')
{
	if (typeof vValue !== 'string' || !vValue.trim() || /[\\\x00-\x1f]/.test(vValue))
	{
		return '';
	}
	try
	{
		const oUrl = new URL(vValue, sOrigin);
		if (oUrl.origin !== sOrigin || !['http:', 'https:'].includes(oUrl.protocol) || oUrl.username || oUrl.password)
		{
			return '';
		}
		if (!/^\/(local\/|api\/image\/serve\/|image\/|media\/)/.test(oUrl.pathname))
		{
			return '';
		}
		return oUrl.pathname + oUrl.search;
	}
	catch
	{
		return '';
	}
}
// Explicit local overrides are optional. Automatic brand logos are self-contained and
// must not depend on old entity_picture files in the HA www folder.

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     logoCandidates
// Date:         2026-12-22
// Return Value: array
// Comments:     Build the local logo fallback list, preferring embedded known brands.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function logoCandidates(oStation, oHass)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sCustomLogo = localLogo(oStation.logo);
	const sBrandId = oStation.brand || 'auto';
	const fnEmbeddedLogo = sId => BRANDS.find(vSecond => vSecond.id === sId)?.data || '';

	if (sBrandId === 'generic')
	{
		return sCustomLogo ? [sCustomLogo] : [];
	}
	if (sBrandId !== 'auto')
	{
		return uniq([sCustomLogo, fnEmbeddedLogo(sBrandId)].filter(Boolean));
	}
	const sBundledLogo = fnEmbeddedLogo(stationBrand(oStation, oHass));
	const aPictures = oStation.prices.map(oPrice => localLogo(oHass?.states?.[oPrice.entity]?.attributes?.entity_picture));
	// A known brand uses its embedded logo, not an arbitrary entity picture. Unknown
	// brands can still use existing local pictures. Never fetch an external image.
	return uniq([sCustomLogo, sBundledLogo, ...(sBundledLogo ? [] : aPictures)].filter(Boolean));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     resolveLogo
// Date:         2026-12-22
// Return Value: string
// Comments:     Return the first eligible image path or embedded image.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function resolveLogo(oStation, oHass)
{
	return logoCandidates(oStation, oHass)[0] || '';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     logoMarkup
// Date:         2026-12-22
// Return Value: string
// Comments:     Build the station logo markup or generic gas-station icon.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function logoMarkup(oStation, oHass, sCssClass = '')
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sLogo = resolveLogo(oStation, oHass);

	return sLogo ? `<img${sCssClass ? ` class="${esc(sCssClass)}"` : ''} data-logo-station="${esc(oStation.id)}" src="${esc(sLogo)}" alt="" decoding="async" referrerpolicy="no-referrer">` : '<ha-icon icon="mdi:gas-station"></ha-icon>';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     attachLogoFallbacks
// Date:         2026-12-22
// Return Value: none
// Comments:     Handle missing local images without requesting external assets.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function attachLogoFallbacks(oRoot, aStations, oHass)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oStationsById = new Map(aStations.map(oStation => [oStation.id, oStation]));

	oRoot.querySelectorAll('img[data-logo-station]').forEach(oImage =>
	{
		const oMatchedStation = oStationsById.get(oImage.dataset.logoStation);
		if (!oMatchedStation)
		{
			return;
		}
		const aCandidates = logoCandidates(oMatchedStation, oHass);
		let iIndex = 0;
		const fnFallback = () =>
		{
			if (!oRoot.contains(oImage))
			{
				return;
			}
			iIndex++;
			if (iIndex < aCandidates.length)
			{
				oImage.src = aCandidates[iIndex];
				return;
			}
			const vIcon = oImage.ownerDocument.createElement('ha-icon');
			vIcon.setAttribute('icon', 'mdi:gas-station');
			oImage.replaceWith(vIcon);
		};
		oImage.addEventListener('error', fnFallback);
		// Also handle errors that were already cached before the listener was attached.
		if (oImage.complete && oImage.naturalWidth === 0)
		{
			fnFallback();
		}
	});
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     inferFuel
// Date:         2026-12-22
// Return Value: string
// Comments:     Recognize common fuel labels from entity names and metadata.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function inferFuel(sText)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sNormalized = norm(sText);

	if (/\b(e10|super e 10)\b/.test(sNormalized))
	{
		return 'E10';
	}
	if (/\b(e5|super e 5)\b/.test(sNormalized))
	{
		return 'E5';
	}
	if (/\b(diesel|gasoil|gazole|gasoleo|motorin|nafta|olej napedowy)\b/.test(sNormalized))
	{
		return 'Diesel';
	}
	if (/\b(hvo100|hvo 100)\b/.test(sNormalized))
	{
		return 'HVO100';
	}
	if (/\b(lpg|autogas|gpl)\b/.test(sNormalized))
	{
		return 'LPG';
	}
	if (/\b(super plus|ultimate 102|sp98)\b/.test(sNormalized))
	{
		return 'Super Plus';
	}
	if (/\b(super|sp95)\b/.test(sNormalized))
	{
		return 'E5';
	}
	return '';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     suggestRelated
// Date:         2026-12-22
// Return Value: object
// Comments:     Suggest fuel and status entities belonging to the same HA device.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function suggestRelated(oStation, oHass, vRegistry)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oFirstPrice = oStation.prices.find(oPrice => oPrice.entity);

	if (!oFirstPrice)
	{
		return { prices: [], status: '' };
	}
	const aRecords = Array.isArray(vRegistry) ? vRegistry : Object.entries(vRegistry || {}).map(([sId, oRegistryEntry]) => ({ ...oRegistryEntry, entity_id: oRegistryEntry?.entity_id || sId }));
	const oEntry = aRecords.find(oRegistryEntry => oRegistryEntry.entity_id === oFirstPrice.entity) || oHass?.entities?.[oFirstPrice.entity];
	if (!oEntry?.device_id)
	{
		return { prices: [], status: '' };
	}
	const aRelatedEntries = aRecords.filter(oRegistryEntry => oRegistryEntry.device_id === oEntry.device_id && oRegistryEntry.entity_id && oHass?.states?.[oRegistryEntry.entity_id]);
	const aPrices = [];
	let sStatus = '';
	for (const oRegistryEntry of aRelatedEntries)
	{
		const oState = oHass.states[oRegistryEntry.entity_id];
		const sText = `${oRegistryEntry.entity_id.replace(/^\w+\./, '')} ${oState.attributes?.friendly_name || ''} ${oRegistryEntry.original_name || ''}`;
		if (/\b(status|open|opening|offnungsstatus|geoffnet|closed)\b/.test(norm(sText)) && (!sStatus || oRegistryEntry.entity_id.startsWith('binary_sensor.')))
		{
			sStatus = oRegistryEntry.entity_id;
		}
		const sFuel = inferFuel(sText);
		if (sFuel && ['sensor', 'input_number', 'number'].includes(oRegistryEntry.entity_id.split('.')[0]) && !aPrices.some(oPrice => fuelKey(oPrice.fuel) === fuelKey(sFuel)))
		{
			aPrices.push({ fuel: sFuel, entity: oRegistryEntry.entity_id });
		}
	}
	return { prices: aPrices, status: sStatus };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     rgba
// Date:         2026-12-22
// Return Value: string
// Comments:     Combine a validated color with an opacity percentage.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function rgba(sColor, iOpacity)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sHexColor = hex(sColor, '#ffffff');

	return `rgba(${parseInt(sHexColor.slice(1, 3), 16)},${parseInt(sHexColor.slice(3, 5), 16)},${parseInt(sHexColor.slice(5, 7), 16)},${iOpacity / 100})`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     dispatchConfig
// Date:         2026-12-22
// Return Value: none
// Comments:     Notify the HA editor of a configuration change.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function dispatchConfig(oElement, oConfig)
{
	oElement.dispatchEvent(new CustomEvent('config-changed', { detail: { config: clone(oConfig) }, bubbles: true, composed: true }));
}
