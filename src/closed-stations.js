//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// File:         closed-stations.js
// Date:         2026-12-23
// Comments:     Read-only closing status and last known raw fuel prices.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

const CLOSED_LOOKBACK = 7 * DAY;
const CLOSED_REFRESH = 5 * 60 * 1000;

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     closedStationRequests
// Date:         2026-12-23
// Return Value: array
// Comments:     Collect closed stations and identify the current closure/state generation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function closedStationRequests(oConfig, oHass)
{
	return oConfig.stations.filter(oStation => statusValue(oHass, oStation) === 'closed').map(oStation =>
	{
		const oStatus = oHass.states[oStation.status_entity];
		const aPrices = oStation.prices.map(oPrice => oPrice.entity).filter(Boolean);
		const sKey = JSON.stringify([oStation.id, oStation.status_entity, oStation.open_values, oStation.closed_values,
			oStatus.state, oStatus.last_changed, aPrices.map(sId => [sId, oHass.states[sId]?.state, oHass.states[sId]?.last_changed])]);

		return { station: oStation, status: { ...oStatus }, prices: aPrices, key: sKey };
	});
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     closingTime
// Date:         2026-12-23
// Return Value: number | null
// Comments:     Require an observed open-to-closed transition; never invent a time
//               from a history boundary, an unknown state or a restart alone.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function closingTime(oRequest, aHistory, iStart, iNow)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oStation = oRequest.station;
	const oEvents = new Map();
	let sPrevious = 'unknown';
	let iClosed = null;

	for (const oItem of Array.isArray(aHistory) ? aHistory : [])
	{
		const iTime = timeMs(oItem?.lc ?? oItem?.last_changed ?? oItem?.lu ?? oItem?.last_updated);
		if (Number.isFinite(iTime) && iTime <= iNow)
		{
			oEvents.set(iTime, statusValue({ states: { [oStation.status_entity]: { state: oItem.s ?? oItem.state } } }, oStation));
		}
	}
	// Include the current transition if the recorder has not yet written it.
	const iLive = timeMs(oRequest.status.last_changed);
	if (Number.isFinite(iLive) && iLive >= iStart && iLive <= iNow && ![...oEvents.keys()].some(iTime => iTime > iLive))
	{
		oEvents.set(iLive, 'closed');
	}
	for (const [iTime, sStatus] of [...oEvents].sort((aFirst, aSecond) => aFirst[0] - aSecond[0]))
	{
		if (sStatus !== sPrevious)
		{
			iClosed = sPrevious === 'open' && sStatus === 'closed' && iTime > iStart ? iTime : null;
			sPrevious = sStatus;
		}
	}
	return sPrevious === 'closed' ? iClosed : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     lastRecordedPrice
// Date:         2026-12-23
// Return Value: number | null
// Comments:     Use a real positive raw observation, never a statistic or held plot value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function lastRecordedPrice(aHistory, iCutoff)
{
	const aPoints = historyPoints(aHistory);
	for (let iIndex = aPoints.length - 1; iIndex >= 0; iIndex--)
	{
		const oPoint = aPoints[iIndex];
		if (oPoint.t <= iCutoff && oPoint.v !== null)
		{
			return oPoint.v;
		}
	}
	return null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     loadClosedStations
// Date:         2026-12-23
// Return Value: Promise<Map>
// Comments:     Batch bounded raw recorder requests independently of the chart range.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
async function loadClosedStations(oHass, aRequests, iNow = Date.now())
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const iStart = iNow - CLOSED_LOOKBACK;
	const aIds = uniq(aRequests.flatMap(oRequest => [oRequest.station.status_entity, ...oRequest.prices]));
	const oResult = new Map();
	let oHistory = {};

	if (!aIds.length)
	{
		return oResult;
	}
	try
	{
		oHistory = await requestRaw(oHass, aIds, iStart, iNow);
	}
	catch
	{
		// A missing/disabled recorder must not hide valid live prices or statuses.
	}
	for (const oRequest of aRequests)
	{
		const iClosed = closingTime(oRequest, oHistory[oRequest.station.status_entity], iStart, iNow);
		const oPrices = new Map(oRequest.prices.map(sId => [sId, lastRecordedPrice(oHistory[sId], iClosed ?? iNow)]));
		oResult.set(oRequest.key, { closedAt: iClosed, prices: oPrices });
	}
	return oResult;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     displayPrice
// Date:         2026-12-23
// Return Value: number | null
// Comments:     Historical fallback is presentation only, never a competing live price.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function displayPrice(dLivePrice, sStatus, sEntity, oClosed)
{
	return dLivePrice ?? (sStatus === 'closed' ? oClosed?.prices.get(sEntity) ?? null : null);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     closedStatusLabel
// Date:         2026-12-29
// Return Value: string
// Comments:     Format the confirmed transition in the HA time zone and interface language.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function closedStatusLabel(iClosed, sLanguage, sTimeZone, iNow = Date.now())
{
	if (!Number.isFinite(iClosed) || iClosed > iNow)
	{
		return t(sLanguage, 'closed');
	}
	try
	{
		const oDay = new Intl.DateTimeFormat('en-CA', { timeZone: sTimeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' });
		const fnDay = iTime =>
		{
			const oParts = Object.fromEntries(oDay.formatToParts(iTime).map(oPart => [oPart.type, oPart.value]));
			return Date.UTC(Number(oParts.year), Number(oParts.month) - 1, Number(oParts.day)) / DAY;
		};
		const iAge = fnDay(iNow) - fnDay(iClosed);
		const sTime = new Intl.DateTimeFormat(sLanguage, { timeZone: sTimeZone || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(iClosed);
		const sDate = new Intl.DateTimeFormat(sLanguage, { timeZone: sTimeZone || undefined, dateStyle: 'medium' }).format(iClosed);
		const sLabel = iAge === 0 ? t(sLanguage, 'closed_since_today')
			: iAge === 1 ? t(sLanguage, 'closed_since_yesterday')
			: t(sLanguage, 'closed_since_date');

		return sLabel.replace('{time}', sTime).replace('{date}', sDate);
	}
	catch
	{
		return t(sLanguage, 'closed');
	}
}
