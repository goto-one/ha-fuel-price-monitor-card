//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// File:         history.js
// Date:         2026-12-22
// Comments:     Local recorder access and history normalization.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

const HOUR = 3600000;
const DAY = 24 * HOUR;

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     timeMs
// Date:         2026-12-22
// Return Value: number
// Comments:     Convert supported recorder timestamps to milliseconds.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const timeMs = vValue =>
{
	return typeof vValue === 'number' ? (vValue < 1e12 ? vValue * 1000 : vValue) : typeof vValue === 'string' ? (/^\d+(?:\.\d+)?$/.test(vValue) ? timeMs(Number(vValue)) : Date.parse(vValue)) : NaN;
};

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     historyPoints
// Date:         2026-12-22
// Return Value: array
// Comments:     Normalize, deduplicate and sort raw recorder observations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function historyPoints(aItems)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oPointMap = new Map();

	for (const oItem of Array.isArray(aItems) ? aItems : [])
	{
		const iTimestamp = timeMs(oItem?.lu ?? oItem?.last_updated ?? oItem?.lc ?? oItem?.last_changed);
		if (Number.isFinite(iTimestamp))
		{
			oPointMap.set(iTimestamp, { t: iTimestamp, v: priceValue(oItem.s ?? oItem.state) });
		}
	}
	return [...oPointMap.values()].sort((oFirstPoint, oSecondPoint) => oFirstPoint.t - oSecondPoint.t);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     rawSegments
// Date:         2026-12-22
// Return Value: array
// Comments:     Build price intervals from recorded state changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function rawSegments(aItems, iStart, iEnd)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aPoints = historyPoints(aItems);
	const aSegments = [];

	for (let iIndex = 0; iIndex < aPoints.length; iIndex++)
	{
		const oPoint = aPoints[iIndex];
		const iFrom = Math.max(iStart, oPoint.t);
		const iTo = Math.min(iEnd, aPoints[iIndex + 1]?.t ?? iEnd);
		if (iTo > iFrom && oPoint.v !== null)
		{
			aSegments.push({
				from: iFrom,
				to: iTo,
				v: oPoint.v,
				min: oPoint.v,
				max: oPoint.v
			});
		}
	}
	return aSegments;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     statsSegments
// Date:         2026-12-22
// Return Value: array
// Comments:     Normalize recorder statistics; retain true minimum and maximum values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function statsSegments(aItems, iStart, iEnd)
{
	return (Array.isArray(aItems) ? aItems : []).map(oSegment =>
	{
		const iFrom = timeMs(oSegment.start);
		const iTo = timeMs(oSegment.end);
		return {
			from: Math.max(iFrom, iStart),
			to: Math.min(Number.isFinite(iTo) ? iTo : iFrom + HOUR, iEnd),
			v: priceValue(oSegment.mean),
			min: priceValue(oSegment.min),
			max: priceValue(oSegment.max)
		};
	}).filter(oSegment => Number.isFinite(oSegment.from) && oSegment.to > oSegment.from && oSegment.v !== null).sort((oFirstSegment, oSecondSegment) => oFirstSegment.from - oSecondSegment.from);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     dayBins
// Date:         2026-12-22
// Return Value: array
// Comments:     Split an interval by local calendar days, including DST changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function dayBins(iStart, iEnd, sTimeZone)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	let oFormatter;

	try
	{
		oFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: sTimeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' });
	}
	catch
	{
		oFormatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });
	}
	const aBins = [];
	let iCursorTime = iStart;
	while (iCursorTime < iEnd)
	{
		const sKey = oFormatter.format(iCursorTime);
		// Most consecutive local midnights are exactly one day apart.
		// Only partial days and DST transitions need the binary search below.
		const iCandidate = Math.min(iEnd, iCursorTime + DAY);
		if (oFormatter.format(iCandidate - 1) === sKey && oFormatter.format(iCandidate) !== sKey)
		{
			aBins.push({ from: iCursorTime, to: iCandidate, min: null, max: null });
			iCursorTime = iCandidate;
			continue;
		}
		let iHigh = Math.min(iEnd, iCursorTime + 30 * HOUR);
		if (iHigh === iEnd && oFormatter.format(Math.max(iCursorTime, iEnd - 1)) === sKey)
		{
			aBins.push({ from: iCursorTime, to: iEnd, min: null, max: null });
			break;
		}
		if (oFormatter.format(iHigh) === sKey)
		{
			aBins.push({ from: iCursorTime, to: iHigh, min: null, max: null });
			iCursorTime = iHigh;
			continue;
		}
		let iLow = iCursorTime;
		while (iHigh - iLow > 1)
		{
			const iMiddle = Math.floor((iLow + iHigh) / 2);
			if (oFormatter.format(iMiddle) === sKey)
			{
				iLow = iMiddle;
			}
			else
			{
				iHigh = iMiddle;
			}
		}
		aBins.push({ from: iCursorTime, to: iHigh, min: null, max: null });
		iCursorTime = iHigh;
	}
	return aBins;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     dailyRanges
// Date:         2026-12-22
// Return Value: array
// Comments:     Calculate daily observed extrema from the available segments.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function dailyRanges(aSegments, iStart, iEnd, sTimeZone)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aBins = dayBins(iStart, iEnd, sTimeZone);
	let iCursor = 0;

	for (const oBin of aBins)
	{
		while (iCursor < aSegments.length && aSegments[iCursor].to <= oBin.from)
		{
			iCursor++;
		}
		for (let iSubIndex = iCursor; iSubIndex < aSegments.length && aSegments[iSubIndex].from < oBin.to; iSubIndex++)
		{
			const oSegment = aSegments[iSubIndex];
			if (oSegment.to <= oBin.from)
			{
				continue;
			}
			if (oSegment.min !== null && Number.isFinite(oSegment.min))
			{
				oBin.min = oBin.min === null ? oSegment.min : Math.min(oBin.min, oSegment.min);
			}
			if (oSegment.max !== null && Number.isFinite(oSegment.max))
			{
				oBin.max = oBin.max === null ? oSegment.max : Math.max(oBin.max, oSegment.max);
			}
		}
	}
	return aBins;
}
// Only the unfinished local calendar day uses yesterday's extrema as a provisional reference.
// Never mutate the recorded daily ranges or the historical summary.

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     referenceDays
// Date:         2026-12-22
// Return Value: object
// Comments:     Locate today and yesterday in the configured time zone.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function referenceDays(iEnd, sTimeZone)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aBins = dayBins(iEnd - 3 * DAY, iEnd + 1, sTimeZone);

	return { today: aBins[aBins.length - 1], yesterday: aBins[aBins.length - 2] };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     displayRanges
// Date:         2026-12-22
// Return Value: array
// Comments:     Use provisional previous-day limits for the unfinished current day.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function displayRanges(aRanges, iEnd, sTimeZone, oYesterdayRange)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const { today: oToday } = referenceDays(iEnd, sTimeZone);
	const aOutput = aRanges.map(oRange => ({ ...oRange }));
	const oLastRange = aOutput[aOutput.length - 1];

	if (!oLastRange || !oToday || oLastRange.from < oToday.from || oLastRange.to !== iEnd)
	{
		return aOutput;
	}
	const oPreviousRange = oYesterdayRange || aOutput[aOutput.length - 2];
	if (!oPreviousRange || oPreviousRange.to !== oToday.from)
	{
		return aOutput;
	}
	if (Number.isFinite(oLastRange.min) && Number.isFinite(oPreviousRange.min))
	{
		oLastRange.min = Math.min(oLastRange.min, oPreviousRange.min);
	}
	if (Number.isFinite(oLastRange.max) && Number.isFinite(oPreviousRange.max))
	{
		oLastRange.max = Math.max(oLastRange.max, oPreviousRange.max);
	}
	return aOutput;
}
// Display only: extend the last known price across missing observations.
// Never backfill before the first known price; never add held prices to statistics.

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     carryPriceGaps
// Date:         2026-12-22
// Return Value: array
// Comments:     Bridge display-only gaps with the last known price.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function carryPriceGaps(aSegments, iEnd)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aOutput = [];
	let oLastSegment = null;

	for (const oSegment of aSegments)
	{
		if (!Number.isFinite(oSegment.v) || !(oSegment.to > oSegment.from))
		{
			continue;
		}
		if (oLastSegment && oSegment.from > oLastSegment.to)
		{
			aOutput.push({
				from: oLastSegment.to,
				to: oSegment.from,
				v: oLastSegment.v,
				min: null,
				max: null,
				held: true
			});
		}
		aOutput.push({ ...oSegment });
		oLastSegment = oSegment;
	}
	if (oLastSegment && iEnd > oLastSegment.to)
	{
		aOutput.push({
			from: oLastSegment.to,
			to: iEnd,
			v: oLastSegment.v,
			min: null,
			max: null,
			held: true
		});
	}
	return aOutput;
}
// Preserve observed limits, and carry only missing limits forward, independently.
// The result is a visual reference, not a measured daily minimum or maximum.

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     carryRangeGaps
// Date:         2026-12-22
// Return Value: array
// Comments:     Carry missing visual daily limits forward independently.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function carryRangeGaps(aRanges)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	let dMin = null;
	let dMax = null;

	return aRanges.map(oRange =>
	{
		const oPlotRange = { ...oRange };
		if (Number.isFinite(oRange.min))
		{
			dMin = oRange.min;
		}
		else if (Number.isFinite(dMin))
		{
			oPlotRange.min = dMin;
			oPlotRange.heldMin = true;
		}
		if (Number.isFinite(oRange.max))
		{
			dMax = oRange.max;
		}
		else if (Number.isFinite(dMax))
		{
			oPlotRange.max = dMax;
			oPlotRange.heldMax = true;
		}
		return oPlotRange;
	});
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     summarize
// Date:         2026-12-22
// Return Value: object
// Comments:     Calculate actual observed extrema, excluding carried display values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function summarize(aSegments)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	let dMin = null;
	let dMax = null;

	for (const oSegment of aSegments)
	{
		if (oSegment.min !== null)
		{
			dMin = dMin === null ? oSegment.min : Math.min(dMin, oSegment.min);
		}
		if (oSegment.max !== null)
		{
			dMax = dMax === null ? oSegment.max : Math.max(dMax, oSegment.max);
		}
	}
	return { min: dMin, max: dMax };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     trimSegments
// Date:         2026-12-22
// Return Value: array
// Comments:     Reduce dense plot data while preserving extrema and gaps.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function trimSegments(aSegments, iMaxSegments = 5000)
{
	// Keep exact history by default. Very dense input is reduced to min/max pairs per contiguous chunk.
	if (aSegments.length <= iMaxSegments)
	{
		return aSegments;
	}
	const iChunkSize = Math.ceil(aSegments.length / (iMaxSegments / 2));
	const aOutput = [];
	for (let iIndex = 0; iIndex < aSegments.length;)
	{
		let iSubIndex = iIndex + 1;
		while (iSubIndex < aSegments.length && iSubIndex - iIndex < iChunkSize && aSegments[iSubIndex].from === aSegments[iSubIndex - 1].to)
		{
			iSubIndex++;
		}
		const aGroup = aSegments.slice(iIndex, iSubIndex);
		if (aGroup.length === 1)
		{
			aOutput.push(aGroup[0]);
			iIndex = iSubIndex;
			continue;
		}
		const oLow = aGroup.reduce((oFirstSegment, oSecondSegment) => oFirstSegment.v <= oSecondSegment.v ? oFirstSegment : oSecondSegment);
		const oHigh = aGroup.reduce((oFirstSegment, oSecondSegment) => oFirstSegment.v >= oSecondSegment.v ? oFirstSegment : oSecondSegment);
		const aOrdered = oLow.from <= oHigh.from ? [oLow, oHigh] : [oHigh, oLow];
		const iMiddle = aGroup[0].from + (aGroup[aGroup.length - 1].to - aGroup[0].from) / 2;
		aOutput.push({ ...aOrdered[0], from: aGroup[0].from, to: iMiddle }, { ...aOrdered[1], from: iMiddle, to: aGroup[aGroup.length - 1].to });
		iIndex = iSubIndex;
	}
	return aOutput;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     convertRawResponse
// Date:         2026-12-22
// Return Value: object
// Comments:     Normalize supported raw recorder response structures by entity ID.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function convertRawResponse(vResult, aIds)
{
	if (vResult && typeof vResult === 'object' && !Array.isArray(vResult))
	{
		return vResult;
	}
	const oByEntity = {};
	if (!Array.isArray(vResult))
	{
		return oByEntity;
	}
	for (const aSeries of vResult)
	{
		if (!Array.isArray(aSeries) || !aSeries.length)
		{
			continue;
		}
		const sId = aSeries.find(oState => oState.entity_id)?.entity_id;
		if (sId && aIds.includes(sId))
		{
			oByEntity[sId] = aSeries;
		}
	}
	return oByEntity;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     requestRaw
// Date:         2026-12-22
// Return Value: Promise<object>
// Comments:     Read HA recorder history, using the REST fallback if needed.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
async function requestRaw(oHass, aIds, iStart, iEnd)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const sStartIso = new Date(iStart).toISOString();
	const sEndIso = new Date(iEnd).toISOString();

	try
	{
		return convertRawResponse(await oHass.callWS({
			type: 'history/history_during_period',
			start_time: sStartIso,
			end_time: sEndIso,
			entity_ids: aIds,
			minimal_response: true,
			no_attributes: true,
			significant_changes_only: false
		}), aIds);
	}
	catch (oError)
	{
		if (typeof oHass.callApi !== 'function')
		{
			throw oError;
		}
		const oParams = new URLSearchParams({ filter_entity_id: aIds.join(','), end_time: sEndIso, minimal_response: '1', no_attributes: '1' });
		return convertRawResponse(await oHass.callApi('GET', `history/period/${sStartIso}?${oParams}`), aIds);
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     requestStats
// Date:         2026-12-22
// Return Value: Promise<object>
// Comments:     Read recorder means and observed extrema at the requested resolution.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
async function requestStats(oHass, aIds, iStart, iEnd, sPeriod = 'hour')
{
	return await oHass.callWS({
		type: 'recorder/statistics_during_period',
		start_time: new Date(iStart).toISOString(),
		end_time: new Date(iEnd).toISOString(),
		statistic_ids: aIds,
		period: sPeriod,
		types: ['mean', 'min', 'max']
	});
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     requestLongStats
// Date:         2026-12-22
// Return Value: Promise<object>
// Comments:     Use daily buckets for old data and hourly buckets for yesterday and today.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
async function requestLongStats(oHass, aIds, iStart, iEnd, iRecentStart)
{
	const iCutoff = Math.max(iStart, iRecentStart);
	const aRequests = [];
	if (iCutoff > iStart)
	{
		aRequests.push({ start: iStart, end: iCutoff, period: 'day' });
	}
	if (iEnd > iCutoff)
	{
		aRequests.push({ start: iCutoff, end: iEnd, period: 'hour' });
	}
	const aResults = await Promise.allSettled(aRequests.map(oRequest => requestStats(oHass, aIds, oRequest.start, oRequest.end, oRequest.period)));
	const oStatistics = Object.fromEntries(aIds.map(sId => [sId, []]));
	const oDailyIds = new Set();
	for (let iIndex = 0; iIndex < aResults.length; iIndex++)
	{
		const oResult = aResults[iIndex];
		const oRequest = aRequests[iIndex];
		if (oResult.status !== 'fulfilled')
		{
			continue;
		}
		for (const sId of aIds)
		{
			const aSegments = statsSegments(oResult.value?.[sId], oRequest.start, oRequest.end);
			if (oRequest.period === 'day' && aSegments.length)
			{
				oDailyIds.add(sId);
			}
			for (const oSegment of aSegments)
			{
				oStatistics[sId].push({ start: new Date(oSegment.from).toISOString(), end: new Date(oSegment.to).toISOString(), mean: oSegment.v, min: oSegment.min, max: oSegment.max });
			}
		}
	}
	return { statistics: oStatistics, dailyIds: oDailyIds, error: aResults.some(oResult => oResult.status === 'rejected') };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     loadHistory
// Date:         2026-12-22
// Return Value: Promise<object>
// Comments:     Load configured history, select available sources and prepare plot data.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
async function loadHistory(oHass, aIds, oConfig, iNow = Date.now())
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const iEnd = iNow;
	const bMax = oConfig.history_days === 'max';
	const bLong = bMax || oConfig.history_days >= 182;
	// HA has no earliest-state guarantee; the epoch is a query bound, never a plot bound.
	let iStart = bMax ? 0 : iEnd - oConfig.history_days * DAY;
	const sTimeZone = oHass?.config?.time_zone;
	const { yesterday: oYesterday } = referenceDays(iEnd, sTimeZone);
	const iFetchStart = Math.min(iStart, oYesterday?.from ?? iStart);
	const oByEntity = {};
	let oRaw = {};
	let oStatistics = {};
	let bRawError = false;
	let bStatsError = false;
	let oDailyIds = new Set();
	const bWantStats = oConfig.history_source === 'statistics' || (oConfig.history_source === 'auto' && (bMax || oConfig.history_days > 10));

	if (bWantStats)
	{
		try
		{
			if (bLong)
			{
				const oResult = await requestLongStats(oHass, aIds, iFetchStart, iEnd, oYesterday?.from ?? iEnd - 2 * DAY);
				oStatistics = oResult.statistics;
				oDailyIds = oResult.dailyIds;
				bStatsError = oResult.error;
			}
			else
			{
				oStatistics = await requestStats(oHass, aIds, iFetchStart, iEnd) || {};
			}
		}
		catch
		{
			bStatsError = true;
		}
	}
	const aRawIds = oConfig.history_source === 'statistics' ? [] : aIds.filter(sId => !bWantStats || statsSegments(oStatistics[sId], iStart, iEnd).length === 0);
	if (aRawIds.length)
	{
		try
		{
			oRaw = await requestRaw(oHass, aRawIds, iFetchStart, iEnd) || {};
		}
		catch
		{
			bRawError = true;
		}
	}
	// If the raw recorder returns no data, auto may still find long-term statistics.
	if (oConfig.history_source === 'auto' && !bWantStats)
	{
		const aMissingIds = aIds.filter(sId => rawSegments(oRaw[sId], iStart, iEnd).length === 0);
		if (aMissingIds.length)
		{
			try
			{
				oStatistics = await requestStats(oHass, aMissingIds, iFetchStart, iEnd) || {};
			}
			catch
			{
				bStatsError = true;
			}
		}
	}
	// Long ranges can have retained raw states before the first available statistic.
	// Read that prefix separately, without duplicating statistics or filling absent data.
	const oPrefixes = {};
	if (oConfig.history_source === 'auto' && bLong)
	{
		const oGroups = new Map();
		for (const sId of aIds)
		{
			const aStatistics = statsSegments(oStatistics[sId], iFetchStart, iEnd);
			const iFirst = aStatistics[0]?.from;
			if (iFirst !== undefined && iFirst > iFetchStart)
			{
				if (!oGroups.has(iFirst))
				{
					oGroups.set(iFirst, []);
				}
				oGroups.get(iFirst).push(sId);
			}
		}
		for (const [iFirst, aGroupIds] of oGroups)
		{
			try
			{
				const oResult = await requestRaw(oHass, aGroupIds, iFetchStart, iFirst);
				for (const sId of aGroupIds)
				{
					oPrefixes[sId] = rawSegments(oResult?.[sId], iFetchStart, iFirst);
				}
			}
			catch
			{ /* Keep the available statistics if the older raw history is unavailable. */
			}
		}
	}
	// In auto mode, bridge the unrecorded statistical tail with actual recorder states, if available.
	// Explicit statistics mode stays statistics-only. Do not invent prices when the raw tail is missing.
	let oTail = {};
	const oTailStarts = {};
	if (oConfig.history_source === 'auto' && bWantStats)
	{
		for (const sId of aIds)
		{
			const aStatistics = statsSegments(oStatistics[sId], iStart, iEnd);
			if (aStatistics.length && aStatistics[aStatistics.length - 1].to < iEnd)
			{
				oTailStarts[sId] = aStatistics[aStatistics.length - 1].to;
			}
		}
		if (Object.keys(oTailStarts).length)
		{
			try
			{
				oTail = await requestRaw(oHass, Object.keys(oTailStarts), Math.min(...Object.values(oTailStarts)), iEnd) || {};
			}
			catch
			{ /* keep available statistics */
			}
		}
	}
	const oFullData = {};
	for (const sId of aIds)
	{
		const aRawSegments = rawSegments(oRaw[sId], iFetchStart, iEnd);
		const aStatSegments = statsSegments(oStatistics[sId], iFetchStart, iEnd);
		const fnVisible = aSegments => aSegments.some(oSegment => oSegment.to > iStart && oSegment.from < iEnd);
		const bUseStats = fnVisible(aStatSegments) && (!fnVisible(aRawSegments) || bWantStats);
		const aRecentSegments = bUseStats && oTailStarts[sId] !== undefined ? rawSegments(oTail[sId], oTailStarts[sId], iEnd) : [];
		const aFullSegments = bUseStats ? [...(oPrefixes[sId] || []), ...aStatSegments, ...aRecentSegments] : aRawSegments;
		oFullData[sId] = { segments: aFullSegments, useStats: bUseStats, rawTail: aRecentSegments.length > 0 };
	}
	if (bMax)
	{
		const aStarts = Object.values(oFullData).map(oItem => oItem.segments[0]?.from).filter(Number.isFinite);
		iStart = aStarts.length ? Math.min(...aStarts) : iEnd - 7 * DAY;
	}
	for (const sId of aIds)
	{
		const oFull = oFullData[sId];
		const aFullSegments = oFull.segments;
		const aVisibleSegments = aFullSegments.filter(oSegment => oSegment.to > iStart && oSegment.from < iEnd).map(oSegment => ({ ...oSegment, from: Math.max(iStart, oSegment.from), to: Math.min(iEnd, oSegment.to) }));
		const aRanges = dailyRanges(aVisibleSegments, iStart, iEnd, sTimeZone);
		const oPreviousRange = oYesterday ? dailyRanges(aFullSegments, oYesterday.from, oYesterday.to, sTimeZone)[0] : undefined;
		const aReferenceRanges = displayRanges(aRanges, iEnd, sTimeZone, oPreviousRange);
		oByEntity[sId] = {
			segments: aVisibleSegments,
			plotSegments: carryPriceGaps(aVisibleSegments, iEnd),
			source: oFull.useStats ? 'statistics' : 'history',
			dailyStatistics: oFull.useStats && oDailyIds.has(sId),
			rawTail: oFull.rawTail,
			ranges: aRanges,
			displayRanges: aReferenceRanges,
			plotRanges: carryRangeGaps(aReferenceRanges),
			...summarize(aVisibleSegments),
			partial: aVisibleSegments.length > 0 && (aVisibleSegments[0].from > iStart + HOUR || aVisibleSegments[aVisibleSegments.length - 1].to < iEnd - HOUR),
			error: aVisibleSegments.length === 0 && (oConfig.history_source === 'statistics' ? bStatsError : oConfig.history_source === 'history' ? bRawError : bRawError || bStatsError)
		};
	}
	return { start: iStart, end: iEnd, byEntity: oByEntity };
}
