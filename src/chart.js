//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// File:         chart.js
// Date:         2026-12-22
// Comments:     SVG price chart rendering and interaction.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

const COMPARE_COLORS = ['#039be5', '#8e24aa', '#00897b', '#d81b60', '#c0a000', '#3949ab', '#795548', '#689f38', '#d500f9'];

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     niceScale
// Date:         2026-12-22
// Return Value: array
// Comments:     Calculate a readable automatic price-axis range and tick step.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function niceScale(dLow, dHigh)
{
	if (!Number.isFinite(dLow) || !Number.isFinite(dHigh))
	{
		return [1, 2, 0.25];
	}
	const dSpan = Math.max(dHigh - dLow, Math.max(Math.abs(dHigh) * .015, .02));
	const dInitialStep = dSpan / 4;
	const dPower = 10 ** Math.floor(Math.log10(dInitialStep));
	const dStep = [1, 2, 2.5, 5, 10].map(dValue => dValue * dPower).find(dValue => dValue >= dInitialStep) || 10 * dPower;
	let dAxisMin = Math.floor((dLow - dSpan * .07) / dStep) * dStep;
	let dAxisMax = Math.ceil((dHigh + dSpan * .07) / dStep) * dStep;
	if (dAxisMin === dAxisMax)
	{
		dAxisMax = dAxisMin + dStep;
	}
	return [dAxisMin, dAxisMax, dStep];
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stepPath
// Date:         2026-12-22
// Return Value: string
// Comments:     Generate an SVG step path for contiguous finite price intervals.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stepPath(aSegments, fnX, fnY, sProperty = 'v')
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	let sPath = '';
	let oPreviousSegment = null;

	for (const oSegment of aSegments)
	{
		const dValue = oSegment[sProperty];
		if (!Number.isFinite(dValue))
		{
			oPreviousSegment = null;
			continue;
		}
		const sX = fnX(oSegment.from).toFixed(2);
		const sY = fnY(dValue).toFixed(2);
		const sEndX = fnX(oSegment.to).toFixed(2);
		sPath += oPreviousSegment && Math.abs(oPreviousSegment.to - oSegment.from) < 2 ? `V${sY}H${sEndX}` : `M${sX} ${sY}H${sEndX}`;
		oPreviousSegment = oSegment;
	}
	return sPath;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartMarkup
// Date:         2026-12-29
// Return Value: string
// Comments:     Render the price graph, axes, daily limits and accessible notes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartMarkup(oData, aSeries, sSelectedId, oConfig, sLanguage, sTimeZone, sClipId, iWidth = 520)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const aActiveSeries = aSeries.map((oSeries, iIndex) => ({ ...oSeries, color: aSeries.length === 1 || oSeries.id === sSelectedId ? oConfig.line_color : COMPARE_COLORS[iIndex % COMPARE_COLORS.length], data: oData.byEntity[oSeries.entity] })).filter(oSeries => oSeries.data?.segments?.length);

	if (!aActiveSeries.length)
	{
		return `<div class="notice">${esc(aSeries.some(oSeries => oData.byEntity[oSeries.entity]?.error) ? t(sLanguage, 'history_error') : t(sLanguage, 'no_history'))}</div>`;
	}
	const oSelectedSeries = aActiveSeries.find(oSeries => oSeries.id === sSelectedId) || aActiveSeries[0];
	const oMainData = oSelectedSeries.data;
	const aReferenceRanges = oMainData.displayRanges || displayRanges(oMainData.ranges || [], oData.end, sTimeZone);
	const aRanges = oMainData.plotRanges || carryRangeGaps(aReferenceRanges);
	const fnPlot = oSeries => oSeries.data.plotSegments || carryPriceGaps(oSeries.data.segments, oData.end);
	const aValues = aActiveSeries.flatMap(oSeries => fnPlot(oSeries).map(oPoint => oPoint.v));
	if (oConfig.show_limits)
	{
		for (const oSeries of aRanges)
		{
			if (Number.isFinite(oSeries.min))
			{
				aValues.push(oSeries.min);
			}
			if (Number.isFinite(oSeries.max))
			{
				aValues.push(oSeries.max);
			}
		}
	}
	let dLow = Infinity;
	let dHigh = -Infinity;
	for (const dValue of aValues)
	{
		dLow = Math.min(dLow, dValue);
		dHigh = Math.max(dHigh, dValue);
	}
	let [dAxisMin, dAxisMax, dStep] = niceScale(dLow, dHigh);
	if (oConfig.axis_mode === 'manual' && oConfig.axis_max > oConfig.axis_min)
	{
		dAxisMin = oConfig.axis_min;
		dAxisMax = oConfig.axis_max;
		dStep = (dAxisMax - dAxisMin) / 4;
	}
	const iSvgWidth = Math.max(230, Math.round(iWidth));
	const iHeight = oConfig.graph_height;
	const iLeft = Math.max(44, Math.min(70, 24 + oConfig.decimals * 7));
	const iRight = 10;
	const iTop = 10;
	const iBottom = 29;
	const fnX = iTimestamp => iLeft + Math.max(0, Math.min(1, (iTimestamp - oData.start) / (oData.end - oData.start))) * (iSvgWidth - iLeft - iRight);
	const fnY = dValue => iTop + (dAxisMax - dValue) / (dAxisMax - dAxisMin) * (iHeight - iTop - iBottom);
	const iPlotHeight = iHeight - iTop - iBottom;
	const iTickCount = Math.max(1, Math.min(8, Math.round((dAxisMax - dAxisMin) / dStep)));
	const dTickStep = (dAxisMax - dAxisMin) / iTickCount;
	const iAxisDigits = Math.max(2, Math.min(6, Number(dTickStep.toPrecision(10)).toString().split('.')[1]?.length || 0));
	let sMarkup = `<svg class="price-chart" viewBox="0 0 ${iSvgWidth} ${iHeight}" preserveAspectRatio="none" style="height:${iHeight}px" role="img" aria-label="${esc(t(sLanguage, 'graph'))}" aria-describedby="${sClipId}-description"><defs><clipPath id="${sClipId}"><rect x="${iLeft}" y="${iTop}" width="${iSvgWidth - iLeft - iRight}" height="${iPlotHeight}"/></clipPath></defs>`;
	for (let iIndex = 0; iIndex <= iTickCount; iIndex++)
	{
		const dValue = dAxisMin + (dAxisMax - dAxisMin) * iIndex / iTickCount;
		const dY = fnY(dValue);
		sMarkup += `<line class="gridline" x1="${iLeft}" y1="${dY}" x2="${iSvgWidth - iRight}" y2="${dY}"/><text class="axis-label" text-anchor="end" x="${iLeft - 5}" y="${dY + 4}">${esc(numberFormat(dValue, sLanguage, iAxisDigits))}</text>`;
	}
	const iSpan = oData.end - oData.start;
	const oFormatOptions = iSpan <= DAY ? { hour: '2-digit', minute: '2-digit' } : iSpan > 90 * DAY ? { month: '2-digit', year: '2-digit' } : { day: '2-digit', month: '2-digit' };
	let oFormatter;
	try
	{
		oFormatter = new Intl.DateTimeFormat(sLanguage, { ...oFormatOptions, timeZone: sTimeZone || undefined });
	}
	catch
	{
		oFormatter = new Intl.DateTimeFormat(sLanguage, oFormatOptions);
	}
	for (let iIndex = 0; iIndex <= 4; iIndex++)
	{
		const iTimestamp = oData.start + (oData.end - oData.start) * iIndex / 4;
		const dX = fnX(iTimestamp);
		sMarkup += `<text class="axis-label" text-anchor="${iIndex === 0 ? 'start' : iIndex === 4 ? 'end' : 'middle'}" x="${dX}" y="${iHeight - 7}">${esc(oFormatter.format(iTimestamp))}</text>`;
	}
	sMarkup += `<g clip-path="url(#${sClipId})">`;
	if (oConfig.show_limits)
	{
		sMarkup += `<path d="${stepPath(aRanges, fnX, fnY, 'min')}" fill="none" stroke="${oConfig.min_color}" stroke-dasharray="4 3" stroke-width="1.1" vector-effect="non-scaling-stroke"/>`;
	}
	if (oConfig.show_limits)
	{
		sMarkup += `<path d="${stepPath(aRanges, fnX, fnY, 'max')}" fill="none" stroke="${oConfig.max_color}" stroke-dasharray="4 3" stroke-width="1.1" vector-effect="non-scaling-stroke"/>`;
	}
	for (const oSeries of aActiveSeries)
	{
		sMarkup += `<path d="${stepPath(trimSegments(fnPlot(oSeries)), fnX, fnY)}" fill="none" stroke="${oSeries.color}" stroke-width="${oConfig.line_width}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
	}
	sMarkup += `<line class="cursor" x1="${iLeft}" y1="${iTop}" x2="${iLeft}" y2="${iHeight - iBottom}" visibility="hidden"/></g><rect class="hit" fill="transparent" x="${iLeft}" y="${iTop}" width="${iSvgWidth - iLeft - iRight}" height="${iPlotHeight}"/></svg><div class="chart-tooltip" hidden></div>`;
	if (oConfig.show_legend)
	{
		sMarkup += '<div class="legend">' + aActiveSeries.map(oSeries => `<span><i style="background:${oSeries.color}"></i>${esc(oSeries.name)}</span>`).join('');
		if (oConfig.show_limits)
		{
			sMarkup += `<span><i style="background:${oConfig.min_color}"></i>${esc(t(sLanguage, 'minimum'))}</span>`;
		}
		if (oConfig.show_limits)
		{
			sMarkup += `<span><i style="background:${oConfig.max_color}"></i>${esc(t(sLanguage, 'maximum'))}</span>`;
		}
		sMarkup += '</div>';
	}
	const aNotes = [];
	if (aActiveSeries.some(oSeries => oSeries.data.source === 'statistics'))
	{
		aNotes.push(aActiveSeries.some(oSeries => oSeries.data.dailyStatistics) ? t(sLanguage, 'daily_stats_note') : t(sLanguage, 'stats_note'));
	}
	if (aActiveSeries.some(oSeries => oSeries.data.partial))
	{
		aNotes.push(t(sLanguage, 'partial_note'));
	}
	if (aActiveSeries.some(oSeries => oSeries.data.rawTail))
	{
		aNotes.push(t(sLanguage, 'raw_tail_note'));
	}
	if (oConfig.show_limits && aReferenceRanges.some((oRange, iIndex) => oRange.min !== oMainData.ranges?.[iIndex]?.min || oRange.max !== oMainData.ranges?.[iIndex]?.max))
	{
		aNotes.push(t(sLanguage, 'provisional_note'));
	}
	if (aActiveSeries.some(oSeries => fnPlot(oSeries).some(oPoint => oPoint.held)) || (oConfig.show_limits && aRanges.some(oRange => oRange.heldMin || oRange.heldMax)))
	{
		aNotes.push(t(sLanguage, 'held_note'));
	}
	if (aActiveSeries.length > 1 && oConfig.show_limits)
	{
		aNotes.push(t(sLanguage, 'limits_note') + ': ' + oSelectedSeries.name);
	}
	if (aActiveSeries.length < aSeries.length)
	{
		aNotes.push(t(sLanguage, 'some_missing'));
	}
	sMarkup = sMarkup.replace('</svg>', `<desc id="${sClipId}-description">${esc(aNotes.join(' · ') || t(sLanguage, 'graph'))}</desc></svg>`);
	return sMarkup;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     attachChartTooltip
// Date:         2026-12-22
// Return Value: none
// Comments:     Attach pointer interaction and display values for the selected time.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function attachChartTooltip(oRoot, oData, aSeries, oConfig, sLanguage, sTimeZone)
{
	//+++++++++++++++++++++++
	// Local variables
	//+++++++++++++++++++++++
	const oSvg = oRoot.querySelector('.price-chart');
	const oTooltip = oRoot.querySelector('.chart-tooltip');

	if (!oSvg || !oTooltip)
	{
		return;
	}
	const oCursor = oSvg.querySelector('.cursor');
	const oHitArea = oSvg.querySelector('.hit');
	let oFormatter;
	try
	{
		oFormatter = new Intl.DateTimeFormat(sLanguage, { dateStyle: 'short', timeStyle: 'short', timeZone: sTimeZone || undefined });
	}
	catch
	{
		oFormatter = new Intl.DateTimeFormat(sLanguage, { dateStyle: 'short', timeStyle: 'short' });
	}
	const fnFindSegment = (aSegments, iTimestamp) =>
	{
		let iLow = 0;
		let iHigh = aSegments.length - 1;
		while (iLow <= iHigh)
		{
			const iMiddle = (iLow + iHigh) >> 1;
			if (iTimestamp < aSegments[iMiddle].from)
			{
				iHigh = iMiddle - 1;
			}
			else if (iTimestamp >= aSegments[iMiddle].to)
			{
				iLow = iMiddle + 1;
			}
			else
			{
				return aSegments[iMiddle];
			}
		}
		return null;
	};
	const fnMove = oEvent =>
	{
		const oRect = oSvg.getBoundingClientRect();
		const dWidth = oSvg.viewBox.baseVal.width;
		const iLeft = Number(oHitArea.getAttribute('x'));
		const dPlotWidth = Number(oHitArea.getAttribute('width'));
		const dPosition = (oEvent.clientX - oRect.left) / oRect.width * dWidth;
		const dX = Math.max(iLeft, Math.min(iLeft + dPlotWidth, dPosition));
		const iTimestamp = oData.start + (oData.end - oData.start) * (dX - iLeft) / dPlotWidth;
		oCursor.setAttribute('x1', dX);
		oCursor.setAttribute('x2', dX);
		oCursor.setAttribute('visibility', 'visible');
		oTooltip.hidden = false;
		oTooltip.innerHTML = `<strong>${esc(oFormatter.format(iTimestamp))}</strong>` + aSeries.map(oSeries =>
		{
			const oItem = oData.byEntity[oSeries.entity];
			const oPoint = fnFindSegment(oItem?.plotSegments || carryPriceGaps(oItem?.segments || [], oData.end), Math.min(iTimestamp, oData.end - 1));
			return `<div>${esc(oSeries.name)}: ${oPoint ? esc(numberFormat(oPoint.v, sLanguage, oConfig.decimals) + ' ' + oSeries.unit) + (oPoint.held ? ` <small>(${esc(t(sLanguage, 'held_value'))})</small>` : '') : '—'}</div>`;
		}).join('');
	};
	oHitArea.addEventListener('pointermove', fnMove);
	oHitArea.addEventListener('pointerdown', fnMove);
	oSvg.addEventListener('pointerleave', () =>
	{
		oTooltip.hidden = true;
		oCursor.setAttribute('visibility', 'hidden');
	});
}
