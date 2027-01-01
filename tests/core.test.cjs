const {test}=require('node:test');const assert=require('node:assert/strict');const F=require('../fuel-price-monitor-card.js');
const base=()=>F.normalizeConfig({stations:[{id:'jet',name:'JET',prices:[{fuel:'E10',entity:'sensor.jet'},{fuel:'Diesel',entity:'sensor.jet_diesel'}]},{id:'hem',name:'HEM',status_entity:'binary_sensor.hem',prices:[{fuel:'E10',entity:'sensor.hem'}]},{id:'esso',name:'Esso',prices:[{fuel:'E10',entity:'sensor.esso'}]}]});
const entity=(state,unit='EUR',attrs={})=>({state:String(state),attributes:{unit_of_measurement:unit,...attrs}});
const hass=()=>({states:{'sensor.jet':entity(1.759),'sensor.hem':entity(1.729),'sensor.esso':entity(1.729),'sensor.jet_diesel':entity(2.079),'binary_sensor.hem':entity('off','')},config:{time_zone:'Europe/Berlin'}});
test('safe default config, preserves type and HA layout',()=>{let c=F.normalizeConfig({columns:50,history_days:0,show_graph:false,highlight_color:'red;bad',grid_options:{columns:6}});assert.equal(c.type,'custom:fuel-price-monitor-card');assert.equal(c.columns,4);assert.equal(c.history_days,1);assert.equal(c.show_graph,false);assert.equal(c.highlight_color,F.DEFAULTS.highlight_color);assert.deepEqual(c.grid_options,{columns:6});});
test('rejects invalid and missing prices instead of treating them as zero',()=>{for(const x of ['unknown','unavailable','','0',0,-1,'1.7 EUR','NaN',null,'Infinity'])assert.equal(F.priceValue(x),null);assert.equal(F.priceValue('1,759'),1.759);assert.equal(F.priceValue('1.759'),1.759);});
test('keeps order; excludes closed and highlights equal valid best prices',()=>{let c=base(),h=hass();let rows=F.comparePrices(c,h,'e10');assert.deepEqual(rows.map(x=>x.s.id),['jet','hem','esso']);assert.deepEqual(rows.map(x=>x.best),[false,false,true]);h.states['binary_sensor.hem'].state='on';assert.deepEqual(F.comparePrices(c,h,'e10').map(x=>x.best),[false,true,true]);});
test('exclusion is optional and unknown status is distinct',()=>{let c=base(),h=hass();c.exclude_closed=false;assert.equal(F.comparePrices(c,h,'e10')[1].best,true);h.states['binary_sensor.hem'].state='unavailable';assert.equal(F.statusValue(h,c.stations[1]),'unknown');});
test('status translation and custom raw state mapping',()=>{const c=base(),h=hass(),s=c.stations[1];h.states['binary_sensor.hem'].state='Geöffnet';assert.equal(F.statusValue(h,s),'open');h.states['binary_sensor.hem'].state='Geschlossen';assert.equal(F.statusValue(h,s),'closed');s.open_values='available';s.closed_values='not available';h.states['binary_sensor.hem'].state='available';assert.equal(F.statusValue(h,s),'open');h.states['binary_sensor.hem'].state='off';assert.equal(F.statusValue(h,s),'unknown');assert.equal(F.statusValue(h,c.stations[0]),'unconfigured');});
test('best price compares compatible currency units independently',()=>{let c=base(),h=hass();h.states['sensor.jet'].attributes.unit_of_measurement='USD';let rows=F.comparePrices(c,h,'e10');assert.deepEqual(rows.map(x=>x.best),[true,false,true]);assert.equal(rows[2].unit,'€');});
test('free configured fuel labels only',()=>{let c=base();c.stations[2].prices.push({fuel:'HVO100',entity:'sensor.hvo'});assert.deepEqual(F.allFuels(c).map(x=>x.label),['E10','Diesel','HVO100']);});
test('all registered brand assets are embedded; aliases match without substrings',()=>{const aRegistry=require('../src/brands.json');assert.deepEqual(F.BRANDS.map(b=>b.id),aRegistry.map(b=>b.id));assert.ok(F.BRANDS.every(b=>/^data:image\/(?:webp|png|jpeg|svg\+xml);base64,/.test(b.data))); assert.equal(F.detectBrand(['sensor.benzin_e10_jet']),'jet');assert.equal(F.detectBrand(['Agip/Eni Heerstraße']),'agip');assert.equal(F.detectBrand(['Bavaria Petrol']),'bavaria-petrol');assert.equal(F.detectBrand(['Jettingen']),'');assert.equal(F.detectBrand(['benin']),'');});
test('local logo policy rejects remote, data and image proxy paths',()=>{const o='https://ha.example';assert.equal(F.localLogo('/local/logo.webp',o),'/local/logo.webp');assert.equal(F.localLogo('https://ha.example/local/a.png',o),'/local/a.png');for(const p of ['https://outside.example/local/a.png','//outside.example/a.png','data:image/png;base64,abc','/api/image_proxy/camera.test','javascript:alert(1)','/\\outside.example/a.png'])assert.equal(F.localLogo(p,o),'');});
test('related device suggestions never select another station',()=>{const c=base(),h=hass();const registry=[{entity_id:'sensor.jet',device_id:'x'},{entity_id:'sensor.jet_diesel',device_id:'x'},{entity_id:'sensor.hem',device_id:'y'},{entity_id:'binary_sensor.jet_status',device_id:'x'}];h.states['binary_sensor.jet_status']=entity('on');const res=F.suggestRelated(c.stations[0],h,registry);assert.equal(res.status,'binary_sensor.jet_status');assert.ok(res.prices.some(p=>p.entity==='sensor.jet_diesel'));assert.ok(!res.prices.some(p=>p.entity==='sensor.hem'));});
const ts=s=>Date.parse(s),start=ts('2026-12-19T23:00:00Z'),end=ts('2026-12-21T23:00:00Z');
test('raw history supports compact and full states, gaps and no fabricated start',()=>{const items=[{lu:(start+3600000)/1000,s:'1.759'},{last_updated:new Date(start+3*3600000).toISOString(),state:'unavailable'},{lu:(start+4*3600000)/1000,s:'1.699'}];const seg=F.rawSegments(items,start,end);assert.equal(seg.length,2);assert.equal(seg[0].from,start+3600000);assert.equal(seg[0].to,start+3*3600000);assert.equal(seg[1].from,start+4*3600000);assert.equal(seg[1].to,end);assert.equal(F.stepPath(seg,x=>x,y=>y).match(/M/g).length,2);});
test('daily ranges account for carried-over price and HA timezone',()=>{const seg=F.rawSegments([{lu:(start-3600000)/1000,s:'1.799'},{lu:(start+5*3600000)/1000,s:'1.699'},{lu:(start+25*3600000)/1000,s:'1.749'}],start,end);const bins=F.dailyRanges(seg,start,end,'Europe/Berlin');assert.equal(bins.length,2);assert.deepEqual(bins.map(b=>[b.min,b.max]),[[1.699,1.799],[1.699,1.749]]);assert.deepEqual(F.summarize(seg),{min:1.699,max:1.799});});
test('day bins handle 23-hour DST day',()=>{const a=ts('2026-03-28T23:00:00Z'),b=ts('2026-03-30T22:00:00Z');assert.deepEqual(F.dayBins(a,b,'Europe/Berlin').map(x=>(x.to-x.from)/3600000),[23,24]);});
test('statistics min/max are real extrema and missing fields remain null',()=>{const s=F.statsSegments([{start,end:start+3600000,mean:1.75,min:1.69,max:1.81},{start:start+7200000,end:start+10800000,mean:1.72}],start,end);assert.deepEqual(F.summarize(s),{min:1.69,max:1.81});assert.equal(s[1].min,null);assert.equal(s[1].max,null);});
test('history request only uses HA WebSocket and supports stats fallback',async()=>{const calls=[];const h={config:{time_zone:'UTC'},callWS:async x=>{calls.push(x.type);if(x.type==='history/history_during_period')return {'sensor.jet':[]};return {'sensor.jet':[{start:end-3600000,end,mean:1.7,min:1.6,max:1.8}]};}};const res=await F.loadHistory(h,['sensor.jet'],F.normalizeConfig({history_days:2}),end);assert.deepEqual(calls,['history/history_during_period','recorder/statistics_during_period']);assert.equal(res.byEntity['sensor.jet'].source,'statistics');assert.equal(res.byEntity['sensor.jet'].min,1.6);});
test('REST fallback on unsupported history WebSocket',async()=>{const h={callWS:async()=>{throw Error('not supported')},callApi:async(method,url)=>{assert.equal(method,'GET');assert.ok(url.startsWith('history/period/'));return [[{entity_id:'sensor.jet',state:'1.7',last_changed:new Date(start).toISOString()}]];}};const result=await F.requestRaw(h,['sensor.jet'],start,end);assert.equal(result['sensor.jet'][0].state,'1.7');});
test('all translations cover the ten registered languages',()=>{const languages=Object.keys(F.LANGUAGES);assert.equal(languages.length,10);assert.ok(Object.values(F.TRANSLATIONS).every(v=>Object.keys(v).sort().join()===languages.slice().sort().join()&&languages.every(l=>typeof v[l]==='string'&&v[l].trim().length)));});
test('chart toggles truly remove range band and min/max lines',()=>{const c=F.normalizeConfig({show_limits:false});const segments=F.rawSegments([{lu:start/1000,s:'1.75'}],start,end);const data={start,end,byEntity:{'sensor.jet':{segments,ranges:F.dailyRanges(segments,start,end,'UTC')}}};const html=F.chartMarkup(data,[{entity:'sensor.jet',name:'JET',id:'jet',unit:'€'}],'jet',c,'de','UTC','clip');assert.ok(!html.includes('stroke-dasharray="4 3"'));assert.ok(!html.includes(`stroke="${c.min_color}"`));assert.ok(!html.includes(`stroke="${c.max_color}"`));assert.ok(html.includes(`stroke="${c.line_color}"`));});

test('version matches package and legacy graph migration preserves explicit colors and layout',()=>{assert.equal(F.VERSION,require('../package.json').version);const c=F.normalizeConfig({show_graph_logo:false,line_color:'#123456',border_opacity:999});assert.equal(c.show_graph_logo,undefined);assert.equal(c.line_color,'#123456');assert.equal(c.border_opacity,100);assert.equal(F.DEFAULTS.highlight_color,'#00b83f');assert.equal(F.DEFAULTS.show_shadow,true);});
test('reset appearance does not change entities, order or graph switches',()=>{const c=base();c.show_graph=false;c.show_limits=false;c.line_color='#e99553';c.sort='manual';const old=JSON.stringify(c.stations);F.resetAppearance(c);assert.equal(c.line_color,'#ff9800');assert.equal(c.highlight_color,'#00b83f');assert.equal(JSON.stringify(c.stations),old);assert.equal(c.show_graph,false);assert.equal(c.show_limits,false);assert.equal(c.sort,'manual');});
test('automatic name uses recognized brand and keeps explicitly supplied name',()=>{const h={states:{'sensor.benzin_e10_hem':{state:'1.759',attributes:{friendly_name:'Benzin E10 Hem'}}}};const s=F.normalizeConfig({stations:[{prices:[{fuel:'E10',entity:'sensor.benzin_e10_hem'}]}]}).stations[0];assert.equal(F.stationName(s,h),'HEM');s.name='HEM Straubing Ost';assert.equal(F.stationName(s,h),'HEM Straubing Ost');});

test('related frontend registry map supports entity IDs as keys',()=>{const c=base(),h=hass();const registry={'sensor.jet':{device_id:'x'},'binary_sensor.jet_status':{device_id:'x'},'sensor.hem':{device_id:'y'}};h.states['binary_sensor.jet_status']=entity('on');assert.equal(F.suggestRelated(c.stations[0],h,registry).status,'binary_sensor.jet_status');});

const yesterdayStart=ts('2026-12-19T23:00:00Z'),todayStart=ts('2026-12-20T23:00:00Z'),midday=ts('2026-12-21T11:00:00Z');
const ranges=(todayMin,todayMax)=>[{from:yesterdayStart,to:todayStart,min:1.689,max:2.049},{from:todayStart,to:midday,min:todayMin,max:todayMax}];
test('legacy graph switch migration retains visible limits as a pair, including implicit defaults',()=>{
 for(const c of [{show_min:true,show_max:false,show_band:false},{show_min:false,show_max:false,show_band:true},{show_min:false}])assert.equal(F.normalizeConfig(c).show_limits,true);
 assert.equal(F.normalizeConfig({show_min:false,show_max:false,show_band:false}).show_limits,false);
 assert.equal(F.normalizeConfig({show_limits:false,show_min:true,show_band:true}).show_limits,false);
 const normalized=F.normalizeConfig({show_band:true,show_min:false,show_max:true,show_graph_logo:false,selection_color:'#123456',band_color:'#654321',band_opacity:50});
 for(const k of ['show_band','show_min','show_max','show_graph_logo','selection_color','band_color','band_opacity'])assert.ok(!(k in normalized));assert.deepEqual(F.normalizeConfig(normalized),normalized);
});
test('today inherits the more extreme bounds of yesterday without changing recorded ranges',()=>{
 const raw=ranges(1.759,1.899);const rendered=F.displayRanges(raw,midday,'Europe/Berlin');assert.deepEqual(rendered.map(x=>[x.min,x.max]),[[1.689,2.049],[1.689,2.049]]);assert.deepEqual(raw[1],{from:todayStart,to:midday,min:1.759,max:1.899});
});
test('today supersedes yesterday independently when it reaches a new low or high',()=>{
 let r=F.displayRanges(ranges(1.649,2.099),midday,'Europe/Berlin');assert.equal(r[1].min,1.649);assert.equal(r[1].max,2.099);
 r=F.displayRanges(ranges(1.739,2.099),midday,'Europe/Berlin');assert.equal(r[1].min,1.689);assert.equal(r[1].max,2.099);
});
test('no borrowed bounds for completed days, missing observations, or missing yesterday',()=>{
 const r=ranges(null,null);assert.deepEqual(F.displayRanges(r,midday,'Europe/Berlin'),r);
 const completed=[{from:yesterdayStart,to:todayStart,min:1.689,max:2.049}];assert.deepEqual(F.displayRanges(completed,todayStart,'Europe/Berlin'),completed);
 const only=[{from:todayStart,to:midday,min:1.729,max:1.899}];assert.deepEqual(F.displayRanges(only,midday,'Europe/Berlin'),only);
 const emptyPrev=ranges(1.729,1.899);emptyPrev[0].min=emptyPrev[0].max=null;assert.deepEqual(F.displayRanges(emptyPrev,midday,'Europe/Berlin'),emptyPrev);
});
test('provisional day selection respects local midnight and DST',()=>{
 const a=ts('2026-03-29T10:00:00Z');const d=F.referenceDays(a,'Europe/Berlin');assert.equal(d.today.from,ts('2026-03-28T23:00:00Z'));assert.equal(d.yesterday.from,ts('2026-03-27T23:00:00Z'));
 const b=F.referenceDays(ts('2026-03-30T10:00:00Z'),'Europe/Berlin');assert.equal((b.yesterday.to-b.yesterday.from)/3600000,23);
});
test('short chart fetches complete yesterday for reference but summary remains within selected time range',async()=>{
 const h={config:{time_zone:'Europe/Berlin'},callWS:async q=>{assert.equal(Date.parse(q.start_time),yesterdayStart);return {'sensor.jet':[{lu:yesterdayStart/1000,s:'2.049'},{lu:(yesterdayStart+2*3600000)/1000,s:'1.759'},{lu:(todayStart+2*3600000)/1000,s:'1.789'}]};}};
 const d=(await F.loadHistory(h,['sensor.jet'],F.normalizeConfig({history_days:1}),midday)).byEntity['sensor.jet'];assert.equal(d.max,1.789);assert.equal(d.ranges[1].max,1.789);assert.equal(d.displayRanges[1].max,2.049);assert.equal(d.segments[0].from,midday-24*3600000);
});
test('auto long range merges raw tail after last hourly statistic, keeps mean and true maximum distinct',async()=>{
 const statEnd=midday-3600000,calls=[];const h={config:{time_zone:'Europe/Berlin'},callWS:async q=>{calls.push(q);if(q.type==='recorder/statistics_during_period')return {'sensor.jet':[{start:yesterdayStart,end:todayStart,mean:1.799,min:1.689,max:2.049},{start:todayStart,end:statEnd,mean:1.829,min:1.759,max:1.899}]};assert.equal(Date.parse(q.start_time),statEnd);return {'sensor.jet':[{lu:statEnd/1000,s:'1.799'},{lu:(statEnd+1800000)/1000,s:'2.099'}]};}};
 const d=(await F.loadHistory(h,['sensor.jet'],F.normalizeConfig({history_days:20}),midday)).byEntity['sensor.jet'];assert.equal(calls.length,2);assert.equal(d.source,'statistics');assert.equal(d.rawTail,true);assert.equal(d.segments[0].v,1.799);assert.equal(d.max,2.099);assert.equal(d.displayRanges.at(-1).max,2.099);assert.equal(d.segments.at(-1).to,midday);
});
test('explicit statistics mode does not request raw tail',async()=>{
 let calls=[];const h={config:{time_zone:'Europe/Berlin'},callWS:async q=>{calls.push(q.type);return {'sensor.jet':[{start:todayStart,end:midday-3600000,mean:1.79,min:1.75,max:1.85}]};}};const d=(await F.loadHistory(h,['sensor.jet'],F.normalizeConfig({history_days:20,history_source:'statistics'}),midday)).byEntity['sensor.jet'];assert.deepEqual(calls,['recorder/statistics_during_period']);assert.equal(d.rawTail,false);
});
test('chart draws both provisional limits without a visible technical footer',()=>{
 const r=ranges(1.759,1.899);const segments=[{from:yesterdayStart,to:todayStart,v:1.759,min:1.689,max:2.049},{from:todayStart,to:midday,v:1.799,min:1.759,max:1.899}];const c=F.normalizeConfig();const data={start:yesterdayStart,end:midday,byEntity:{'sensor.jet':{segments,ranges:r,displayRanges:F.displayRanges(r,midday,'Europe/Berlin')}}};const series=[{entity:'sensor.jet',name:'JET',id:'jet',unit:'€'}];const html=F.chartMarkup(data,series,'jet',c,'de','Europe/Berlin','clip');assert.equal((html.match(/stroke-dasharray="4 3"/g)||[]).length,2);assert.ok(/<desc[^>]*>[^<]*Vortag/.test(html));assert.ok(!html.includes('class="small note"'));assert.ok(!/<path[^>]+fill="(?!none)/.test(html));const maxPath=html.match(/<path d="([^"]+)" fill="none" stroke="#e53935"/)[1];const ys=maxPath.match(/(?:M\d+\.\d+ |V)(\d+\.\d+)/g).map(a=>a.match(/\d+\.\d+$/)[0]);assert.equal(ys.length,2);assert.equal(ys[0],ys[1]);
});

test('visual price hold bridges interior and trailing gaps but never the leading gap',()=>{
 const raw=[{from:10,to:20,v:1.75,min:1.75,max:1.75},{from:40,to:50,v:1.89,min:1.89,max:1.89}];const before=JSON.stringify(raw);
 const plot=F.carryPriceGaps(raw,70);
 assert.deepEqual(plot.map(x=>[x.from,x.to,x.v,!!x.held]),[[10,20,1.75,false],[20,40,1.75,true],[40,50,1.89,false],[50,70,1.89,true]]);
 assert.equal(plot[1].min,null);assert.equal(plot[1].max,null);assert.equal(JSON.stringify(raw),before);
 assert.equal(F.stepPath(plot,x=>x,y=>y).match(/M/g).length,1);assert.deepEqual(F.summarize(plot),F.summarize(raw));
 assert.deepEqual(F.carryPriceGaps([],70),[]);
});
test('missing daily extrema are visually held independently without changing actual daily ranges',()=>{
 const raw=[{from:0,to:10,min:null,max:null},{from:10,to:20,min:1.70,max:1.95},{from:20,to:30,min:null,max:null},{from:30,to:40,min:1.8,max:null},{from:40,to:50,min:1.75,max:2.01}];const before=JSON.stringify(raw);
 const plot=F.carryRangeGaps(raw);
 assert.deepEqual(plot.map(x=>[x.min,x.max]),[[null,null],[1.70,1.95],[1.70,1.95],[1.8,1.95],[1.75,2.01]]);
 assert.equal(plot[2].heldMin,true);assert.equal(plot[2].heldMax,true);assert.equal(plot[3].heldMin,undefined);assert.equal(plot[3].heldMax,true);assert.equal(JSON.stringify(raw),before);
 assert.equal(F.stepPath(plot,x=>x,y=>y,'max').match(/M/g).length,1);assert.equal(F.stepPath(plot,x=>x,y=>y,'min').match(/M/g).length,1);
});
test('closed station with a complete missing day has continuous plot but unmodified real recorder summary',async()=>{
 const e=ts('2026-12-22T11:00:00Z'),a=ts('2026-12-19T23:00:00Z'),b=ts('2026-12-20T23:00:00Z'),d=ts('2026-12-21T23:00:00Z');
 const h={config:{time_zone:'Europe/Berlin'},callWS:async()=>({'sensor.jet':[{lu:a/1000,s:'1.759'},{lu:(a+3600000)/1000,s:'1.959'},{lu:b/1000,s:'unavailable'},{lu:d/1000,s:'1.799'},{lu:(d+3600000)/1000,s:'unavailable'}]})};
 const c=F.normalizeConfig({history_days:3});const data=await F.loadHistory(h,['sensor.jet'],c,e);const r=data.byEntity['sensor.jet'];
 assert.equal(r.min,1.759);assert.equal(r.max,1.959);assert.ok(r.ranges.some(x=>x.from===b&&x.min===null&&x.max===null));
 const held=r.plotSegments.find(x=>x.from===b);assert.equal(held.v,1.959);assert.equal(held.to,d);assert.equal(held.held,true);assert.equal(r.plotSegments.at(-1).to,e);
 const range=r.plotRanges.find(x=>x.from===b);assert.equal(range.min,1.759);assert.equal(range.max,1.959);assert.ok(range.heldMin&&range.heldMax);
 const html=F.chartMarkup(data,[{entity:'sensor.jet',name:'JET',id:'jet',unit:'€'}],'jet',c,'de','Europe/Berlin','clip');
 for(const color of [c.line_color,c.min_color,c.max_color]){const path=html.match(new RegExp(`<path d="([^"]+)" fill="none" stroke="${color}"`))[1];assert.equal((path.match(/M/g)||[]).length,1);}
 assert.ok(html.includes('Datenlücken'));assert.ok(!html.includes('class="small note"'));
});
test('hourly statistics gaps are held without changing the historical observations or extrema',async()=>{
 const e=midday, h={config:{time_zone:'Europe/Berlin'},callWS:async()=>({'sensor.jet':[{start:e-5*3600000,end:e-4*3600000,mean:1.8,min:1.7,max:1.99},{start:e-2*3600000,end:e-3600000,mean:1.75,min:1.71,max:1.82}]})};
 const r=(await F.loadHistory(h,['sensor.jet'],F.normalizeConfig({history_days:20,history_source:'statistics'}),e)).byEntity['sensor.jet'];
 assert.equal(r.segments.length,2);assert.equal(r.plotSegments.length,4);assert.deepEqual(r.plotSegments.filter(x=>x.held).map(x=>[x.v,x.to-x.from]),[[1.8,2*3600000],[1.75,3600000]]);assert.equal(r.min,1.7);assert.equal(r.max,1.99);
});


test('range presets preserve arbitrary configured defaults without duplicates',()=>{
 assert.deepEqual(F.historyOptions(7),[1,7,14,30,182,365,'max']);
 assert.deepEqual(F.historyOptions(20),[1,7,14,20,30,182,365,'max']);
 assert.deepEqual(F.historyOptions(0),[1,7,14,30,182,365,'max']);
 assert.deepEqual(F.historyOptions(999),[1,7,14,30,182,365,'max']);
});
test('runtime range labels are localized in all supported languages',()=>{
 const expected={de:'24 Stunden',en:'24 hours',fr:'24 heures',es:'24 horas',it:'24 ore',pt:'24 horas',tr:'24 saat',cs:'24 hodin',nl:'24 uur',pl:'24 godziny'};
 for(const [language,label] of Object.entries(expected))assert.equal(F.historyLabel(1,language),label);
 assert.equal(F.historyLabel(7,'de'),'7 Tage');assert.equal(F.historyLabel(90,'en'),'90 days');
});

// Regression: deleting old HA entity pictures must not hide embedded brand logos.
test('automatic brand logo takes precedence over obsolete entity_picture',()=>{const c=base(),h=hass(),s=c.stations[0];h.states['sensor.jet'].attributes.entity_picture='/local/deleted-jet.webp';const embedded=F.BRANDS.find(b=>b.id==='jet').data;assert.equal(F.resolveLogo(s,h),embedded);assert.deepEqual(F.logoCandidates(s,h),[embedded]);delete h.states['sensor.jet'].attributes.entity_picture;assert.equal(F.resolveLogo(s,h),embedded);});
test('explicit local logo has a bundled fallback for automatic or manual brand',()=>{const s=base().stations[0],h=hass();s.logo='/local/deleted.webp';assert.deepEqual(F.logoCandidates(s,h),[s.logo,F.BRANDS.find(b=>b.id==='jet').data]);s.brand='hem';assert.deepEqual(F.logoCandidates(s,h),[s.logo,F.BRANDS.find(b=>b.id==='hem').data]);s.brand='generic';assert.deepEqual(F.logoCandidates(s,h),[s.logo]);});
test('unknown brand still supports local entity pictures and generic fallback',()=>{const h={states:{'sensor.unknown_station':entity(1.7,'EUR',{entity_picture:'/local/unknown.webp'})}};const s=F.normalizeConfig({stations:[{name:'Unknown Station',prices:[{fuel:'E10',entity:'sensor.unknown_station'}]}]}).stations[0];assert.deepEqual(F.logoCandidates(s,h),['/local/unknown.webp']);h.states['sensor.unknown_station'].attributes.entity_picture='https://outside.example/icon.png';assert.deepEqual(F.logoCandidates(s,h),[]);});

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Long-range and Max regressions (v0.2.0)
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const TEST_DAY = 86400000;
const TEST_HOUR = 3600000;
const TEST_END = Date.parse('2026-12-22T12:00:00Z');
const TEST_RECENT = Date.parse('2026-12-21T00:00:00Z');
const TEST_ID = 'sensor.jet';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     longRangeFixture
// Date:         2026-12-22
// Return Value: object
// Comments:     Model daily statistics, recent hourly observations and the raw tail.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function longRangeFixture(iOldest = TEST_END - 730 * TEST_DAY)
{
	const aCalls = [];
	const oHass = {
		config: { time_zone: 'UTC' },
		async callWS(oRequest)
		{
			aCalls.push(oRequest);
			const iStart = Date.parse(oRequest.start_time);
			const iEnd = Date.parse(oRequest.end_time);
			if (oRequest.period === 'day')
			{
				const iFirst = Math.max(iStart, iOldest);
				const aRows = [];
				for (let iFrom = iFirst; iFrom < iEnd; iFrom += TEST_DAY)
				{
					aRows.push({ start: iFrom, end: Math.min(iEnd, iFrom + TEST_DAY), mean: 1.8, min: 1.55, max: 2.19 });
				}
				return { [TEST_ID]: aRows };
			}
			if (oRequest.period === 'hour')
			{
				return { [TEST_ID]: [{ start: TEST_RECENT, end: TEST_END - TEST_HOUR, mean: 1.79, min: 1.7, max: 1.99 }] };
			}
			return { [TEST_ID]: iStart === TEST_END - TEST_HOUR ? [{ lu: iStart / 1000, s: '2.299' }] : [] };
		}
	};
	return { hass: oHass, calls: aCalls };
}

test('range migration, Max configuration and all localized new labels', () =>
{
	assert.equal(F.normalizeConfig({ history_days: 3 }).history_days, 7);
	assert.equal(F.normalizeConfig({ history_days: 90 }).history_days, 182);
	assert.equal(F.normalizeConfig({ history_days: '365' }).history_days, 365);
	assert.equal(F.normalizeConfig({ history_days: 'max' }).history_days, 'max');
	assert.deepEqual(F.historyOptions('max'), [1, 7, 14, 30, 182, 365, 'max']);
	assert.deepEqual(F.historyOptions(3), F.historyOptions(7));
	assert.deepEqual(F.historyOptions(90), F.historyOptions(182));
	for (const sLanguage of ['de', 'en', 'fr', 'es', 'it'])
	{
		for (const vRange of [182, 365, 'max'])
		{
			assert.ok(F.historyLabel(vRange, sLanguage));
			assert.notEqual(F.historyLabel(vRange, sLanguage), String(vRange));
		}
	}
});

test('daily ranges cover a full year and multiple years without truncation; DST remains correct', () =>
{
	const iStart = Date.parse('2024-01-01T00:00:00Z');
	const iEnd = Date.parse('2026-01-01T00:00:00Z');
	const aBins = F.dayBins(iStart, iEnd, 'UTC');
	assert.equal(aBins.length, 731);
	assert.equal(aBins[0].from, iStart);
	assert.equal(aBins.at(-1).to, iEnd);
	assert.ok(aBins.every((oBin, iIndex) => iIndex === 0 || oBin.from === aBins[iIndex - 1].to));
	const aBerlin = F.dayBins(iStart, iEnd, 'Europe/Berlin');
	assert.equal(aBerlin.slice(1, -1).filter(oBin => oBin.to - oBin.from === 23 * TEST_HOUR).length, 2);
	assert.equal(aBerlin.slice(1, -1).filter(oBin => oBin.to - oBin.from === 25 * TEST_HOUR).length, 2);
});

test('half-year and year use daily statistics plus recent hourly and raw tail; keep all limits and actual extrema', async () =>
{
	for (const iDays of [182, 365])
	{
		const { hass: oHass, calls: aCalls } = longRangeFixture();
		const oData = await F.loadHistory(oHass, [TEST_ID], F.normalizeConfig({ history_days: iDays }), TEST_END);
		const oSeries = oData.byEntity[TEST_ID];
		assert.equal(oData.end - oData.start, iDays * TEST_DAY);
		assert.deepEqual(aCalls.filter(oCall => oCall.period).map(oCall => oCall.period), ['day', 'hour']);
		assert.equal(oSeries.dailyStatistics, true);
		assert.equal(oSeries.rawTail, true);
		assert.equal(oSeries.min, 1.55);
		assert.equal(oSeries.max, 2.299);
		assert.ok(oSeries.ranges.length >= iDays);
		assert.equal(oSeries.ranges.at(-1).to, TEST_END);
		assert.equal(oSeries.segments.at(-1).v, 2.299);
		assert.ok(oSeries.segments.every((oSegment, iIndex) => !iIndex || oSegment.from >= oSeries.segments[iIndex - 1].to));
	}
});

test('Max uses earliest real data, not the epoch, and retains over one year of daily limits', async () =>
{
	const iOldest = TEST_END - 730 * TEST_DAY;
	const { hass: oHass, calls: aCalls } = longRangeFixture(iOldest);
	const oConfig = F.normalizeConfig({ history_days: 'max' });
	const oData = await F.loadHistory(oHass, [TEST_ID], oConfig, TEST_END);
	assert.equal(oData.start, iOldest);
	assert.equal(oData.end, TEST_END);
	assert.equal(Date.parse(aCalls.find(oCall => oCall.period === 'day').start_time), 0);
	assert.ok(oData.byEntity[TEST_ID].ranges.length > 365);
	const sHtml = F.chartMarkup(oData, [{ entity: TEST_ID, name: 'JET', id: 'jet', unit: 'EUR' }], 'jet', oConfig, 'de', 'UTC', 'clip');
	assert.ok(sHtml.includes('Tagesmittelwerte'));
	assert.ok(!sHtml.includes('NaN'));
});

test('Max preserves an older raw prefix and respects statistics-only mode', async () =>
{
	const iOldest = TEST_END - 600 * TEST_DAY;
	const iRawStart = TEST_END - 800 * TEST_DAY;
	const { hass: oHass, calls: aCalls } = longRangeFixture(iOldest);
	const fnOriginal = oHass.callWS.bind(oHass);
	oHass.callWS = async oRequest =>
	{
		if (!oRequest.period && Date.parse(oRequest.end_time) === iOldest)
		{
			aCalls.push(oRequest);
			return { [TEST_ID]: [{ lu: iRawStart / 1000, s: '1.399' }] };
		}
		return fnOriginal(oRequest);
	};
	const oAuto = await F.loadHistory(oHass, [TEST_ID], F.normalizeConfig({ history_days: 'max' }), TEST_END);
	assert.equal(oAuto.start, iRawStart);
	assert.equal(oAuto.byEntity[TEST_ID].min, 1.399);
	aCalls.length = 0;
	const oStats = await F.loadHistory(oHass, [TEST_ID], F.normalizeConfig({ history_days: 'max', history_source: 'statistics' }), TEST_END);
	assert.equal(oStats.start, iOldest);
	assert.ok(aCalls.every(oCall => oCall.period));
	assert.equal(oStats.byEntity[TEST_ID].rawTail, false);
});

test('Max falls back to actual raw retention when statistics are unavailable, including empty and failed queries', async () =>
{
	const iOldest = TEST_END - 12 * TEST_DAY;
	const oHass = { config: { time_zone: 'UTC' }, callWS: async oRequest => oRequest.period ? {} : { [TEST_ID]: [{ lu: iOldest / 1000, s: '1.689' }] } };
	const oConfig = F.normalizeConfig({ history_days: 'max' });
	const oData = await F.loadHistory(oHass, [TEST_ID], oConfig, TEST_END);
	assert.equal(oData.start, iOldest);
	assert.equal(oData.byEntity[TEST_ID].source, 'history');
	assert.equal(oData.byEntity[TEST_ID].min, 1.689);
	oHass.callWS = async () => ({});
	const oEmpty = await F.loadHistory(oHass, [TEST_ID], oConfig, TEST_END);
	assert.equal(oEmpty.end - oEmpty.start, 7 * TEST_DAY);
	assert.equal(oEmpty.byEntity[TEST_ID].segments.length, 0);
	assert.equal(oEmpty.byEntity[TEST_ID].error, false);
	oHass.callWS = async () => { throw new Error('test'); };
	const oError = await F.loadHistory(oHass, [TEST_ID], oConfig, TEST_END);
	assert.equal(oError.byEntity[TEST_ID].error, true);
});

test('Max comparison shares oldest available axis without backfilling another station', async () =>
{
	const iOld = TEST_END - 400 * TEST_DAY;
	const iNew = TEST_END - 10 * TEST_DAY;
	const oHass = { config: { time_zone: 'UTC' }, callWS: async oRequest => oRequest.period ? {} : { [TEST_ID]: [{ lu: iOld / 1000, s: '1.8' }], 'sensor.hem': [{ lu: iNew / 1000, s: '1.7' }] } };
	const oData = await F.loadHistory(oHass, [TEST_ID, 'sensor.hem'], F.normalizeConfig({ history_days: 'max' }), TEST_END);
	assert.equal(oData.start, iOld);
	assert.equal(oData.byEntity['sensor.hem'].plotSegments[0].from, iNew);
	assert.equal(oData.byEntity['sensor.hem'].partial, true);
});

// European locale regressions (v0.2.1).
test('all registered locales can be selected explicitly and automatically',()=>{
 for(const language of Object.keys(F.LANGUAGES)){
  assert.equal(F.normalizeConfig({language}).language,language);
  assert.equal(F.lang(F.normalizeConfig({language}),{language:'en'}),language);
  assert.equal(F.lang({language:'auto'},{locale:{language:language+'-XX'}}),language);
 }
 assert.equal(F.lang({language:'auto'},{locale:{language:'pt-PT'}}),'pt');
 assert.equal(F.lang({language:'auto'},{locale:{language:'pt_BR'}}),'pt');
 assert.equal(F.lang({language:'auto'},{language:'tr-TR'}),'tr');
 assert.equal(F.lang({language:'auto'},{language:'CS-CZ'}),'cs');
 assert.equal(F.lang({language:'auto'},{language:'ja-JP'}),'en');
 assert.equal(F.lang({language:'auto'},{}),'en');
});
test('new locale prices use native number formatting and preserve entity units',()=>{
 for(const language of ['pt','tr','cs','nl','pl'])assert.equal(F.numberFormat(1.759,language),'1,759');
 const c=base(),h=hass();h.states['sensor.jet'].attributes.unit_of_measurement='CZK';
 assert.equal(F.comparePrices(c,h,'e10')[0].unit,'CZK');
});
test('Czech custom short range uses correct plural form',()=>{
 assert.equal(F.historyLabel(2,'cs'),'2 dny');assert.equal(F.historyLabel(7,'cs'),'7 dní');
});
test('new localized opening states and explicit overrides',()=>{
 const s=base().stations[1],h=hass();
 for(const language of ['pt','tr','cs','nl','pl'])for(const state of ['open','closed']){
  h.states[s.status_entity].state=F.TRANSLATIONS[state][language];assert.equal(F.statusValue(h,s),state);
 }
 s.open_values='custom';s.closed_values='other';h.states[s.status_entity].state='Açık';assert.equal(F.statusValue(h,s),'unknown');
});
test('European diesel aliases are recognized without guessing generic petrol grades',()=>{
 for(const text of ['Gasóleo','Motorin','Motorová nafta','Olej napędowy'])assert.equal(F.inferFuel(text),'Diesel');
 assert.equal(F.inferFuel('Benzín'),'');
});

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Closing-history regressions (v0.2.3)
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const CLOSE_NOW = Date.parse('2026-12-22T21:40:00Z');
const CLOSE_AT = Date.parse('2026-12-22T20:00:00Z');
const CLOSE_START = CLOSE_NOW - 7 * TEST_DAY;
const CLOSE_STATUS = 'binary_sensor.hem';
const CLOSE_PRICE = 'sensor.hem';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     closeFixture
// Date:         2026-12-23
// Return Value: object
// Comments:     Model a confirmed closing transition and two fuels after midnight.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function closeFixture()
{
	const oConfig = base();
	const oHass = hass();
	oConfig.stations[1].prices.push({ fuel: 'Diesel', entity: 'sensor.hem_diesel' });
	oHass.states[CLOSE_STATUS].last_changed = new Date(CLOSE_AT).toISOString();
	oHass.states[CLOSE_PRICE].state = 'unavailable';
	oHass.states['sensor.hem_diesel'] = entity('unknown');
	const aCalls = [];
	const oHistory = {
		[CLOSE_STATUS]: [{ lu: CLOSE_START / 1000, s: 'on' }, { lu: CLOSE_AT / 1000, s: 'off' }, { lu: (CLOSE_AT + TEST_HOUR) / 1000, s: 'off' }],
		[CLOSE_PRICE]: [{ lu: (CLOSE_AT - 2 * TEST_HOUR) / 1000, s: '1.659' }, { lu: (CLOSE_AT - 60000) / 1000, s: '1,699' }, { lu: CLOSE_AT / 1000, s: 'unavailable' }, { lu: (CLOSE_AT + 60000) / 1000, s: '1.299' }],
		'sensor.hem_diesel': [{ lu: (CLOSE_AT - 60000) / 1000, s: '1.799' }, { lu: CLOSE_AT / 1000, s: 'unknown' }]
	};
	oHass.callWS = async oRequest => { aCalls.push(oRequest); return oHistory; };
	return { config: oConfig, hass: oHass, calls: aCalls, history: oHistory };
}

test('closed prices are raw, cutoff at confirmed closure, batched for every fuel independent of graph', async () =>
{
	const oFixture = closeFixture();
	oFixture.config.show_graph = false;
	oFixture.config.history_days = 'max';
	const aRequests = F.closedStationRequests(oFixture.config, oFixture.hass);
	assert.equal(aRequests.length, 1);
	const oResult = (await F.loadClosedStations(oFixture.hass, aRequests, CLOSE_NOW)).get(aRequests[0].key);
	assert.equal(oFixture.calls.length, 1);
	assert.equal(oFixture.calls[0].type, 'history/history_during_period');
	assert.equal(oFixture.calls[0].start_time, new Date(CLOSE_START).toISOString());
	assert.deepEqual(oFixture.calls[0].entity_ids, [CLOSE_STATUS, CLOSE_PRICE, 'sensor.hem_diesel']);
	assert.equal(oResult.closedAt, CLOSE_AT);
	assert.equal(oResult.prices.get(CLOSE_PRICE), 1.699);
	assert.equal(oResult.prices.get('sensor.hem_diesel'), 1.799);
	assert.equal(F.displayPrice(null, 'closed', CLOSE_PRICE, oResult), 1.699);
	assert.equal(F.displayPrice(1.899, 'closed', CLOSE_PRICE, oResult), 1.899);
	assert.equal(F.displayPrice(null, 'closed', 'sensor.other', oResult), null);
});

test('closed fallback never enters best price or difference, even with exclusion disabled', async () =>
{
	const oFixture = closeFixture();
	const aRequests = F.closedStationRequests(oFixture.config, oFixture.hass);
	const oResult = (await F.loadClosedStations(oFixture.hass, aRequests, CLOSE_NOW)).get(aRequests[0].key);
	oFixture.config.exclude_closed = false;
	const aRows = F.comparePrices(oFixture.config, oFixture.hass, 'e10');
	assert.equal(aRows[1].value, null);
	assert.equal(aRows[1].best, false);
	assert.equal(aRows[1].difference, null);
	assert.equal(aRows[2].best, true);
	assert.equal(F.displayPrice(null, 'open', CLOSE_PRICE, oResult), null);
	assert.equal(F.displayPrice(null, 'unknown', CLOSE_PRICE, oResult), null);
	assert.equal(F.displayPrice(null, 'unconfigured', CLOSE_PRICE, oResult), null);
	assert.equal(F.displayPrice(1.799, 'open', CLOSE_PRICE, oResult), 1.799);
});

test('closing time is not inferred from a recorder boundary, restart or unknown state', () =>
{
	const oFixture = closeFixture();
	const oRequest = F.closedStationRequests(oFixture.config, oFixture.hass)[0];
	const fnEvent = (iTime, sState) => ({ lu: iTime / 1000, s: sState });
	assert.equal(F.closingTime(oRequest, [], CLOSE_START, CLOSE_NOW), null);
	assert.equal(F.closingTime(oRequest, [fnEvent(CLOSE_START, 'off')], CLOSE_START, CLOSE_NOW), null);
	assert.equal(F.closingTime(oRequest, [fnEvent(CLOSE_START, 'on'), fnEvent(CLOSE_AT - 60000, 'unknown'), fnEvent(CLOSE_AT, 'off')], CLOSE_START, CLOSE_NOW), null);
	assert.equal(F.closingTime(oRequest, [fnEvent(CLOSE_START, 'on'), fnEvent(CLOSE_AT - 60000, 'off'), fnEvent(CLOSE_AT, 'off')], CLOSE_START, CLOSE_NOW), CLOSE_AT - 60000);
	assert.equal(F.closingTime(oRequest, [fnEvent(CLOSE_START, 'on')], CLOSE_START, CLOSE_NOW), CLOSE_AT);
});

test('latest completed transition wins across reopened stations and custom status values', () =>
{
	const oFixture = closeFixture();
	oFixture.config.stations[1].open_values = 'service';
	oFixture.config.stations[1].closed_values = 'no service';
	oFixture.hass.states[CLOSE_STATUS].state = 'no service';
	const oRequest = F.closedStationRequests(oFixture.config, oFixture.hass)[0];
	const aHistory = [
		{ last_changed: new Date(CLOSE_AT - 3 * TEST_HOUR).toISOString(), state: 'service' },
		{ last_changed: new Date(CLOSE_AT - 2 * TEST_HOUR).toISOString(), state: 'no service' },
		{ last_changed: new Date(CLOSE_AT - TEST_HOUR).toISOString(), state: 'service' },
		{ last_changed: new Date(CLOSE_AT).toISOString(), state: 'no service' }
	];
	assert.equal(F.closingTime(oRequest, aHistory.reverse(), CLOSE_START, CLOSE_NOW), CLOSE_AT);
});

test('closure labels use HA timezone, calendar days and translations including German Uhr', () =>
{
	assert.equal(F.closedStatusLabel(CLOSE_AT, 'de', 'Europe/Berlin', CLOSE_NOW), 'Geschlossen seit 21:00 Uhr');
	assert.equal(F.closedStatusLabel(CLOSE_AT, 'de', 'Europe/Berlin', Date.parse('2026-12-22T23:10:00Z')), 'Geschlossen seit gestern, 21:00 Uhr');
	assert.match(F.closedStatusLabel(CLOSE_AT, 'de', 'Europe/Berlin', CLOSE_NOW + 2 * TEST_DAY), /^Geschlossen seit .*22\.12\.2026, 21:00 Uhr$/);
	assert.equal(F.closedStatusLabel(null, 'de', 'Europe/Berlin', CLOSE_NOW), 'Geschlossen');
	assert.equal(F.closedStatusLabel(CLOSE_NOW + 1, 'de', 'Europe/Berlin', CLOSE_NOW), 'Geschlossen');
	assert.equal(F.closedStatusLabel(Date.parse('2026-03-28T22:00:00Z'), 'de', 'Europe/Berlin', Date.parse('2026-03-29T22:30:00Z')), 'Geschlossen seit 28.03.2026, 23:00 Uhr');
	for (const sLanguage of Object.keys(F.LANGUAGES))
	{
		for (const iNow of [CLOSE_NOW, CLOSE_NOW + TEST_DAY, CLOSE_NOW + 2 * TEST_DAY])
		{
			const sLabel = F.closedStatusLabel(CLOSE_AT, sLanguage, 'Europe/Berlin', iNow);
			assert.ok(sLabel.includes('21:00') && !sLabel.includes('{'));
		}
	}
});

test('no recorder data or failed request leaves fallback and closing time missing', async () =>
{
	const oFixture = closeFixture();
	const aRequests = F.closedStationRequests(oFixture.config, oFixture.hass);
	oFixture.hass.callWS = async () => { throw Error('Recorder unavailable'); };
	const oResult = (await F.loadClosedStations(oFixture.hass, aRequests, CLOSE_NOW)).get(aRequests[0].key);
	assert.equal(oResult.closedAt, null);
	assert.equal(oResult.prices.get(CLOSE_PRICE), null);
	assert.equal(F.displayPrice(null, 'closed', CLOSE_PRICE, oResult), null);
	assert.equal(F.displayPrice(1.759, 'closed', CLOSE_PRICE, oResult), 1.759);
});

test('no extra history when no configured station is confirmed closed', async () =>
{
	const oFixture = closeFixture();
	oFixture.hass.states[CLOSE_STATUS].state = 'unknown';
	assert.deepEqual(F.closedStationRequests(oFixture.config, oFixture.hass), []);
	assert.equal((await F.loadClosedStations(oFixture.hass, [], CLOSE_NOW)).size, 0);
	assert.equal(oFixture.calls.length, 0);
});

test('closure generation changes when price sensor becomes unavailable or station reopens', () =>
{
	const oFixture = closeFixture();
	const sKey = F.closedStationRequests(oFixture.config, oFixture.hass)[0].key;
	oFixture.hass.states[CLOSE_PRICE].state = '1.799';
	assert.notEqual(F.closedStationRequests(oFixture.config, oFixture.hass)[0].key, sKey);
	oFixture.hass.states[CLOSE_STATUS].state = 'on';
	assert.deepEqual(F.closedStationRequests(oFixture.config, oFixture.hass), []);
});

test('raw REST fallback handles full states and ignores invalid or future prices', async () =>
{
	const oFixture = closeFixture();
	const aRequests = F.closedStationRequests(oFixture.config, oFixture.hass);
	oFixture.hass.callWS = async () => { throw Error('WS unsupported'); };
	oFixture.hass.callApi = async (sMethod, sPath) =>
	{
		assert.equal(sMethod, 'GET');
		assert.ok(sPath.startsWith('history/period/'));
		return Object.entries(oFixture.history).map(([sId, aItems]) => aItems.map(oItem => ({ entity_id: sId, last_updated: new Date(oItem.lu * 1000).toISOString(), state: oItem.s })));
	};
	const oResult = (await F.loadClosedStations(oFixture.hass, aRequests, CLOSE_NOW)).get(aRequests[0].key);
	assert.equal(oResult.closedAt, CLOSE_AT);
	assert.equal(oResult.prices.get(CLOSE_PRICE), 1.699);
	assert.equal(F.lastRecordedPrice([{ lu: CLOSE_NOW / 1000, s: '0' }, { lu: (CLOSE_NOW + 1000) / 1000, s: '1.5' }], CLOSE_NOW), null);
});

test('manual appearance modes are validated and do not alter price or background config',()=>{
 const raw={theme_mode:'dark',background_opacity:0,show_border:true,border_width:1,stations:[{name:'JET',prices:[{fuel:'E10',entity:'sensor.jet'}]}]};
 const c=F.normalizeConfig(raw);
 assert.equal(c.theme_mode,'dark');assert.equal(c.background_opacity,0);assert.equal(c.border_width,1);
 assert.equal(c.stations[0].prices[0].entity,'sensor.jet');
 assert.equal(F.normalizeConfig({theme_mode:'light'}).theme_mode,'light');
 assert.equal(F.normalizeConfig({theme_mode:'garbage'}).theme_mode,'auto');
 assert.equal(F.normalizeConfig().theme_mode,'auto');
});
test('Auto follows HA darkMode, explicit modes override it',()=>{
 const auto=F.normalizeConfig(),light=F.normalizeConfig({theme_mode:'light'}),dark=F.normalizeConfig({theme_mode:'dark'});
 assert.equal(F.resolveTheme(auto,{themes:{darkMode:true}}),'dark');
 assert.equal(F.resolveTheme(auto,{themes:{darkMode:false}}),'light');
 assert.equal(F.resolveTheme(auto,{}),'light');
 assert.equal(F.resolveTheme(light,{themes:{darkMode:true}}),'light');
 assert.equal(F.resolveTheme(dark,{themes:{darkMode:false}}),'dark');
});
test('reset appearance resets mode but retains stations and history settings',()=>{
 const c=F.normalizeConfig({theme_mode:'dark',background_opacity:0,history_days:91,stations:[{name:'JET',prices:[{fuel:'E10',entity:'sensor.jet'}]}]});
 F.resetAppearance(c);
 assert.equal(c.theme_mode,'auto');
 assert.equal(c.history_days,91);
 assert.equal(c.background_opacity,0);
 assert.equal(c.stations[0].prices[0].entity,'sensor.jet');
});
