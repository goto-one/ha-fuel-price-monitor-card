const HOUR=3600000, DAY=24*HOUR;
const timeMs=v=>typeof v==='number'?(v<1e12?v*1000:v):typeof v==='string'?( /^\d+(?:\.\d+)?$/.test(v)?timeMs(Number(v)):Date.parse(v)):NaN;
function historyPoints(items){
 const m=new Map();for(const x of Array.isArray(items)?items:[]){const tm=timeMs(x?.lu??x?.last_updated??x?.lc??x?.last_changed);if(Number.isFinite(tm))m.set(tm,{t:tm,v:priceValue(x.s??x.state)});}return [...m.values()].sort((a,b)=>a.t-b.t);
}
function rawSegments(items,start,end){
 const pts=historyPoints(items);const segments=[];for(let i=0;i<pts.length;i++){const a=pts[i],from=Math.max(start,a.t),to=Math.min(end,pts[i+1]?.t??end);if(to>from&&a.v!==null)segments.push({from,to,v:a.v,min:a.v,max:a.v});}return segments;
}
function statsSegments(items,start,end){
 return (Array.isArray(items)?items:[]).map(x=>{const from=timeMs(x.start),to=timeMs(x.end);return {from:Math.max(from,start),to:Math.min(Number.isFinite(to)?to:from+HOUR,end),v:priceValue(x.mean),min:priceValue(x.min),max:priceValue(x.max)};}).filter(x=>Number.isFinite(x.from)&&x.to>x.from&&x.v!==null).sort((a,b)=>a.from-b.from);
}
function dayBins(start,end,timezone){
 let fmt;try{fmt=new Intl.DateTimeFormat('en-CA',{timeZone:timezone||undefined,year:'numeric',month:'2-digit',day:'2-digit'});}catch{fmt=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'});}
 const bins=[];let a=start;
 while(a<end&&bins.length<100){const key=fmt.format(a);let hi=Math.min(end,a+30*HOUR);if(hi===end&&fmt.format(Math.max(a,end-1))===key){bins.push({from:a,to:end,min:null,max:null});break;}
  if(fmt.format(hi)===key){bins.push({from:a,to:hi,min:null,max:null});a=hi;continue;}let lo=a;while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(fmt.format(mid)===key)lo=mid;else hi=mid;}bins.push({from:a,to:hi,min:null,max:null});a=hi;
 }
 return bins;
}
function dailyRanges(segments,start,end,timezone){
 const bins=dayBins(start,end,timezone);let cursor=0;for(const b of bins){while(cursor<segments.length&&segments[cursor].to<=b.from)cursor++;for(let j=cursor;j<segments.length&&segments[j].from<b.to;j++){const s=segments[j];if(s.to<=b.from)continue;if(s.min!==null&&Number.isFinite(s.min))b.min=b.min===null?s.min:Math.min(b.min,s.min);if(s.max!==null&&Number.isFinite(s.max))b.max=b.max===null?s.max:Math.max(b.max,s.max);}}return bins;
}
// Only the unfinished local calendar day uses yesterday's extrema as a provisional reference.
// Never mutate the recorded daily ranges or the historical summary.
function referenceDays(end,timezone){
 const bins=dayBins(end-3*DAY,end+1,timezone);
 return {today:bins[bins.length-1],yesterday:bins[bins.length-2]};
}
function displayRanges(ranges,end,timezone,yesterdayRange){
 const {today}=referenceDays(end,timezone);
 const out=ranges.map(r=>({...r}));const last=out[out.length-1];
 if(!last||!today||last.from<today.from||last.to!==end)return out;
 const prev=yesterdayRange||out[out.length-2];
 if(!prev||prev.to!==today.from)return out;
 if(Number.isFinite(last.min)&&Number.isFinite(prev.min))last.min=Math.min(last.min,prev.min);
 if(Number.isFinite(last.max)&&Number.isFinite(prev.max))last.max=Math.max(last.max,prev.max);
 return out;
}
// Display only: extend the last known price across missing observations.
// Never backfill before the first known price; never add held prices to statistics.
function carryPriceGaps(segments,end){
 const out=[];let last=null;
 for(const s of segments){
  if(!Number.isFinite(s.v)||!(s.to>s.from))continue;
  if(last&&s.from>last.to)out.push({from:last.to,to:s.from,v:last.v,min:null,max:null,held:true});
  out.push({...s});last=s;
 }
 if(last&&end>last.to)out.push({from:last.to,to:end,v:last.v,min:null,max:null,held:true});
 return out;
}
// Preserve observed limits, and carry only missing limits forward, independently.
// The result is a visual reference, not a measured daily minimum or maximum.
function carryRangeGaps(ranges){
 let min=null,max=null;
 return ranges.map(r=>{
  const p={...r};
  if(Number.isFinite(r.min))min=r.min;else if(Number.isFinite(min)){p.min=min;p.heldMin=true;}
  if(Number.isFinite(r.max))max=r.max;else if(Number.isFinite(max)){p.max=max;p.heldMax=true;}
  return p;
 });
}
function summarize(segments){let min=null,max=null;for(const s of segments){if(s.min!==null)min=min===null?s.min:Math.min(min,s.min);if(s.max!==null)max=max===null?s.max:Math.max(max,s.max);}return {min,max};}
function trimSegments(segments,max=5000){
 // Keep exact history by default. Very dense input is reduced to min/max pairs per contiguous chunk.
 if(segments.length<=max)return segments;
 const step=Math.ceil(segments.length/(max/2));const out=[];for(let i=0;i<segments.length;){let j=i+1;while(j<segments.length&&j-i<step&&segments[j].from===segments[j-1].to)j++;const group=segments.slice(i,j);if(group.length===1){out.push(group[0]);i=j;continue;}const low=group.reduce((a,b)=>a.v<=b.v?a:b),high=group.reduce((a,b)=>a.v>=b.v?a:b);const ordered=low.from<=high.from?[low,high]:[high,low];const mid=group[0].from+(group[group.length-1].to-group[0].from)/2;out.push({...ordered[0],from:group[0].from,to:mid},{...ordered[1],from:mid,to:group[group.length-1].to});i=j;}return out;
}
function convertRawResponse(result,ids){
 if(result&&typeof result==='object'&&!Array.isArray(result))return result;
 const out={};if(!Array.isArray(result))return out;
 for(const series of result){if(!Array.isArray(series)||!series.length)continue;const id=series.find(s=>s.entity_id)?.entity_id;if(id&&ids.includes(id))out[id]=series;}return out;
}
async function requestRaw(hass,ids,start,end){
 const a=new Date(start).toISOString(),b=new Date(end).toISOString();
 try{return convertRawResponse(await hass.callWS({type:'history/history_during_period',start_time:a,end_time:b,entity_ids:ids,minimal_response:true,no_attributes:true,significant_changes_only:false}),ids);}
 catch(err){if(typeof hass.callApi!=='function')throw err;const params=new URLSearchParams({filter_entity_id:ids.join(','),end_time:b,minimal_response:'1',no_attributes:'1'});return convertRawResponse(await hass.callApi('GET',`history/period/${a}?${params}`),ids);}
}
async function requestStats(hass,ids,start,end){return await hass.callWS({type:'recorder/statistics_during_period',start_time:new Date(start).toISOString(),end_time:new Date(end).toISOString(),statistic_ids:ids,period:'hour',types:['mean','min','max']});}
async function loadHistory(hass,ids,c,now=Date.now()){
 const end=now,start=end-c.history_days*DAY,tz=hass?.config?.time_zone;const {yesterday}=referenceDays(end,tz);const fetchStart=Math.min(start,yesterday?.from??start);const byEntity={};let raw={},stats={},rawError=false,statsError=false;
 const wantStats=c.history_source==='statistics'||(c.history_source==='auto'&&c.history_days>10);
 if(wantStats){try{stats=await requestStats(hass,ids,fetchStart,end)||{};}catch{statsError=true;}}
 const rawIds=c.history_source==='statistics'?[]:ids.filter(id=>!wantStats||statsSegments(stats[id],start,end).length===0);
 if(rawIds.length){try{raw=await requestRaw(hass,rawIds,fetchStart,end)||{};}catch{rawError=true;}}
 // If the raw recorder returns no data, auto may still find long-term statistics.
 if(c.history_source==='auto'&&!wantStats){const missing=ids.filter(id=>rawSegments(raw[id],start,end).length===0);if(missing.length){try{stats=await requestStats(hass,missing,fetchStart,end)||{};}catch{statsError=true;}}}
 // In auto mode, bridge the unrecorded statistical tail with actual recorder states, if available.
 // Explicit statistics mode stays statistics-only. Do not invent prices when the raw tail is missing.
 let tail={};const tailStarts={};
 if(c.history_source==='auto'&&wantStats){for(const id of ids){const a=statsSegments(stats[id],start,end);if(a.length&&a[a.length-1].to<end)tailStarts[id]=a[a.length-1].to;}
  if(Object.keys(tailStarts).length){try{tail=await requestRaw(hass,Object.keys(tailStarts),Math.min(...Object.values(tailStarts)),end)||{};}catch{/* keep available statistics */}}}
 for(const id of ids){const r=rawSegments(raw[id],fetchStart,end),s=statsSegments(stats[id],fetchStart,end);const visible=a=>a.some(x=>x.to>start&&x.from<end);const useStats=visible(s)&&(!visible(r)||wantStats);const recent=useStats&&tailStarts[id]!==undefined?rawSegments(tail[id],tailStarts[id],end):[];const full=useStats?[...s,...recent]:r;
  const segments=full.filter(x=>x.to>start&&x.from<end).map(x=>({...x,from:Math.max(start,x.from),to:Math.min(end,x.to)}));
  const ranges=dailyRanges(segments,start,end,tz);const prev=yesterday?dailyRanges(full,yesterday.from,yesterday.to,tz)[0]:undefined;
  const referenceRanges=displayRanges(ranges,end,tz,prev);
  byEntity[id]={segments,plotSegments:carryPriceGaps(segments,end),source:useStats?'statistics':'history',rawTail:recent.length>0,ranges,displayRanges:referenceRanges,plotRanges:carryRangeGaps(referenceRanges),...summarize(segments),partial:segments.length>0&&(segments[0].from>start+HOUR||segments[segments.length-1].to<end-HOUR),error:segments.length===0&&(c.history_source==='statistics'?statsError:rawError)};
 }
 return {start,end,byEntity};
}
