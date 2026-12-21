const VERSION='0.1.7';
const DEFAULTS={title:'Fuel prices',language:'auto',columns:2,sort:'manual',fuel_display:'single',default_fuel:'',show_logos:true,logo_size:42,show_status:true,dim_closed:true,exclude_closed:true,show_difference:false,highlight:true,highlight_color:'#00b83f',highlight_width:2,decimals:3,default_unit:'€',show_graph:true,graph_mode:'selected',history_days:7,history_source:'auto',graph_height:175,show_limits:true,show_legend:true,show_summary:true,line_color:'#ff9800',min_color:'#00b83f',max_color:'#e53935',line_width:2,axis_mode:'auto',axis_min:1.0,axis_max:3.0,background_color:'#ffffff',background_opacity:0,show_border:true,border_color:'#000000',border_opacity:40,border_width:1,border_radius:12,show_shadow:true,stations:[]};
const asText=(v,f='')=>typeof v==='string'?v:f;
const flag=(v,f)=>typeof v==='boolean'?v:f;
const clamp=(v,min,max,f)=>v!==''&&v!==null&&Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):f;
const hex=(v,f)=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v:f;
const enumVal=(v,a,f)=>a.includes(v)?v:f;
const esc=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=(v)=>String(v??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const fuelKey=(v)=>{const k=norm(String(v??'').replace(/\+/g,' plus ')).replace(/\s/g,'');return ({supere10:'e10',supere5:'e5'})[k]||k;};
const uniq=(v)=>[...new Set(v)];
// Runtime range choices are separate from the saved editor configuration.
const HISTORY_PRESETS=Object.freeze([1,3,7,14,30,90]);
function historyOptions(defaultDays){return uniq([...HISTORY_PRESETS,Math.round(clamp(defaultDays,1,90,7))]).sort((a,b)=>a-b);}
function historyLabel(days,l){return days===1?t(l,'last_24_hours'):`${days} ${t(l,'days')}`;}
const lang=(config,hass)=>{let l=config.language==='auto'?(hass?.locale?.language||hass?.language||'en'):config.language; return ['de','en','fr','es','it'].includes(l.split('-')[0])?l.split('-')[0]:'en';};
const t=(l,key)=>TRANSLATIONS[key]?.[l]??TRANSLATIONS[key]?.en??key;
const clone=v=>JSON.parse(JSON.stringify(v));
const numberFormat=(value,l,d=3)=>Number.isFinite(value)?new Intl.NumberFormat(l,{minimumFractionDigits:d,maximumFractionDigits:d}).format(value):'—';
function normalizeConfig(raw={}){
 const c={...raw,...DEFAULTS,type:'custom:fuel-price-monitor-card'};
 for(const [k,v] of Object.entries(DEFAULTS)) if(typeof v==='boolean')c[k]=flag(raw[k],v);
 // Migrate old switches: any previously visible limit stays visible, now as a pair.
 c.show_limits=flag(raw.show_limits, ['show_min','show_max','show_band'].some(k=>typeof raw[k]==='boolean') ? ['show_min','show_max','show_band'].some(k=>flag(raw[k],true)) : DEFAULTS.show_limits);
 for(const k of ['show_graph_logo','selection_color','show_band','show_min','show_max','band_color','band_opacity'])delete c[k];
 for(const k of ['title','default_fuel','default_unit'])c[k]=asText(raw[k],DEFAULTS[k]);
 for(const [k,allowed] of Object.entries({language:['auto','en','de','fr','es','it'],sort:['manual','price','name'],fuel_display:['single','all'],graph_mode:['selected','compare'],history_source:['auto','history','statistics'],axis_mode:['auto','manual']}))c[k]=enumVal(raw[k],allowed,DEFAULTS[k]);
 for(const [k,limits] of Object.entries({columns:[1,4],logo_size:[24,80],decimals:[0,5],history_days:[1,90],graph_height:[100,420],line_width:[0.5,5],highlight_width:[1,5],axis_min:[0,100000],axis_max:[0,100000],background_opacity:[0,100],border_opacity:[0,100],border_width:[0,5],border_radius:[0,32]}))c[k]=clamp(raw[k],...limits,DEFAULTS[k]);
 for(const k of ['columns','logo_size','decimals','history_days','graph_height','background_opacity','border_opacity','border_radius'])c[k]=Math.round(c[k]);
 for(const k of ['highlight_color','line_color','min_color','max_color','background_color','border_color'])c[k]=hex(raw[k],DEFAULTS[k]);
 const ids=new Set();
 c.stations=(Array.isArray(raw.stations)?raw.stations:[]).filter(s=>s&&typeof s==='object').map((s,i)=>{
  let id=asText(s.id,`station-${i+1}`).trim()||`station-${i+1}`; while(ids.has(id))id+='-'; ids.add(id);
  const prices=(Array.isArray(s.prices)?s.prices:[]).filter(p=>p&&typeof p==='object').map(p=>({fuel:asText(p.fuel,'E10').trim()||'E10',entity:asText(p.entity).trim()}));
  const seen=new Set(); const clean=prices.filter(p=>{const k=fuelKey(p.fuel); if(seen.has(k))return false; seen.add(k); return true;});
  return {id,name:asText(s.name),brand:asText(s.brand,'auto')||'auto',logo:asText(s.logo),status_entity:asText(s.status_entity),open_values:asText(s.open_values),closed_values:asText(s.closed_values),prices:clean};
 });
 return c;
}
function priceValue(raw){if(typeof raw!=='number'&&typeof raw!=='string')return null;const s=String(raw).trim(); if(!/^\+?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s))return null; const n=Number(s.replace(',','.'));return Number.isFinite(n)&&n>0?n:null;}
function displayUnit(unit){return ({EUR:'€',USD:'USD',GBP:'£'})[unit.trim().toUpperCase()]||unit.trim();}
function priceState(hass,entity,c){const st=hass?.states?.[entity];return {value:priceValue(st?.state),unit:displayUnit(asText(st?.attributes?.unit_of_measurement,c.default_unit)||c.default_unit),state:st};}
function statusValue(hass,station){
 if(!station.status_entity)return 'unconfigured';const st=hass?.states?.[station.status_entity];const value=norm(st?.state);
 if(!value||['unavailable','unknown','none','null'].includes(value))return 'unknown';
 const customOpen=station.open_values.split(',').map(norm).filter(Boolean),customClosed=station.closed_values.split(',').map(norm).filter(Boolean);
 if(customOpen.includes(value))return 'open'; if(customClosed.includes(value))return 'closed';
 if(customOpen.length||customClosed.length){return 'unknown';}
 if(['on','open','opened','geoffnet','offen','true','1','ouvert','ouverte','abierto','abierta','aperto','aperta'].includes(value))return 'open';
 if(['off','closed','geschlossen','false','0','ferme','fermee','cerrado','cerrada','chiuso','chiusa'].includes(value))return 'closed';
 return 'unknown';
}
function allFuels(c){const m=new Map();for(const s of c.stations)for(const p of s.prices)if(p.entity&&!m.has(fuelKey(p.fuel)))m.set(fuelKey(p.fuel),p.fuel);return [...m].map(([key,label])=>({key,label}));}
function getPrice(s,key){return s.prices.find(p=>fuelKey(p.fuel)===key&&p.entity);}
function stationBrand(s,hass){const states=s.prices.map(p=>hass?.states?.[p.entity]).filter(Boolean);return detectBrand([s.name,...states.map(x=>x.attributes?.brand),...states.map(x=>x.attributes?.friendly_name),...s.prices.map(p=>p.entity.replace(/^\w+\./,''))]);}
function stationName(s,hass){if(s.name.trim())return s.name.trim();const p=s.prices.find(p=>p.entity);const st=hass?.states?.[p?.entity];const id=stationBrand(s,hass);return BRANDS.find(b=>b.id===id)?.name||asText(st?.attributes?.friendly_name,p?.entity||'').trim()||s.id;}
const APPEARANCE_KEYS=['highlight_color','highlight_width','line_color','min_color','max_color','line_width','background_color','background_opacity','show_border','border_color','border_opacity','border_width','border_radius','show_shadow'];
function resetAppearance(c){for(const k of APPEARANCE_KEYS)c[k]=DEFAULTS[k];return c;}
function comparePrices(c,hass,key){const rows=c.stations.map(s=>({s,status:statusValue(hass,s),...priceState(hass,getPrice(s,key)?.entity,c)}));const best=new Map();for(const row of rows){if(row.value===null||(c.exclude_closed&&row.status==='closed'))continue;const prev=best.get(row.unit);if(prev===undefined||row.value<prev)best.set(row.unit,row.value);}return rows.map(row=>({...row,best:row.value!==null&&!(c.exclude_closed&&row.status==='closed')&&best.has(row.unit)&&Math.abs(row.value-best.get(row.unit))<1e-8,difference:row.value!==null&&best.has(row.unit)&&!(c.exclude_closed&&row.status==='closed')?row.value-best.get(row.unit):null}));}
// Brand detection uses complete word sequences, never substring matching (e.g. Eni inside "benin").
function detectBrand(values){let best=null;for(const value of values){const str=' '+norm(value)+' ';for(const brand of BRANDS)for(const a of brand.aliases){const k=norm(a);if(k&&str.includes(' '+k+' ')&&(!best||k.length>best.length))best={id:brand.id,length:k.length};}if(best)return best.id;}return '';}
function localLogo(value,origin=typeof location!=='undefined'?location.origin:'https://homeassistant.local'){
 if(typeof value!=='string'||!value.trim()||/[\\\x00-\x1f]/.test(value))return '';
 try{const u=new URL(value,origin);if(u.origin!==origin||!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';if(!/^\/(local\/|api\/image\/serve\/|image\/|media\/)/.test(u.pathname))return '';return u.pathname+u.search;}catch{return '';}
}
// Explicit local overrides are optional. Automatic brand logos are self-contained and
// must not depend on old entity_picture files in the HA www folder.
function logoCandidates(s,hass){
 const custom=localLogo(s.logo),brand=s.brand||'auto';
 const embedded=id=>BRANDS.find(b=>b.id===id)?.data||'';
 if(brand==='generic')return custom?[custom]:[];
 if(brand!=='auto')return uniq([custom,embedded(brand)].filter(Boolean));
 const bundled=embedded(stationBrand(s,hass));
 const pictures=s.prices.map(p=>localLogo(hass?.states?.[p.entity]?.attributes?.entity_picture));
 // A known brand uses its embedded logo, not an arbitrary entity picture. Unknown
 // brands can still use existing local pictures. Never fetch an external image.
 return uniq([custom,bundled,...(bundled?[]:pictures)].filter(Boolean));
}
function resolveLogo(s,hass){return logoCandidates(s,hass)[0]||'';}
function logoMarkup(s,hass,css=''){
 const logo=resolveLogo(s,hass);
 return logo?`<img${css?` class="${esc(css)}"`:''} data-logo-station="${esc(s.id)}" src="${esc(logo)}" alt="" decoding="async" referrerpolicy="no-referrer">`:'<ha-icon icon="mdi:gas-station"></ha-icon>';
}
function attachLogoFallbacks(root,stations,hass){
 const byId=new Map(stations.map(s=>[s.id,s]));
 root.querySelectorAll('img[data-logo-station]').forEach(img=>{
  const station=byId.get(img.dataset.logoStation);if(!station)return;
  const candidates=logoCandidates(station,hass);let index=0;
  const fallback=()=>{if(!root.contains(img))return;index++;if(index<candidates.length){img.src=candidates[index];return;}const icon=img.ownerDocument.createElement('ha-icon');icon.setAttribute('icon','mdi:gas-station');img.replaceWith(icon);};
  img.addEventListener('error',fallback);
  // Also handle errors that were already cached before the listener was attached.
  if(img.complete&&img.naturalWidth===0)fallback();
 });
}
function inferFuel(text){const n=norm(text);if(/\b(e10|super e 10)\b/.test(n))return 'E10';if(/\b(e5|super e 5)\b/.test(n))return 'E5';if(/\b(diesel|gasoil|gazole)\b/.test(n))return 'Diesel';if(/\b(hvo100|hvo 100)\b/.test(n))return 'HVO100';if(/\b(lpg|autogas|gpl)\b/.test(n))return 'LPG';if(/\b(super plus|ultimate 102|sp98)\b/.test(n))return 'Super Plus';if(/\b(super|sp95)\b/.test(n))return 'E5';return '';}
function suggestRelated(s,hass,registry){const first=s.prices.find(p=>p.entity);if(!first)return {prices:[],status:''};const records=Array.isArray(registry)?registry:Object.entries(registry||{}).map(([id,e])=>({...e,entity_id:e?.entity_id||id}));const entry=records.find(e=>e.entity_id===first.entity)||hass?.entities?.[first.entity];if(!entry?.device_id)return {prices:[],status:''};const related=records.filter(e=>e.device_id===entry.device_id&&e.entity_id&&hass?.states?.[e.entity_id]);const prices=[];let status='';for(const e of related){const st=hass.states[e.entity_id];const text=`${e.entity_id.replace(/^\w+\./,'')} ${st.attributes?.friendly_name||''} ${e.original_name||''}`;if(/\b(status|open|opening|offnungsstatus|geoffnet|closed)\b/.test(norm(text))&&(!status||e.entity_id.startsWith('binary_sensor.')))status=e.entity_id;const f=inferFuel(text);if(f&&['sensor','input_number','number'].includes(e.entity_id.split('.')[0])&&!prices.some(p=>fuelKey(p.fuel)===fuelKey(f)))prices.push({fuel:f,entity:e.entity_id});}return {prices,status};}
function rgba(color,opacity){const h=hex(color,'#ffffff');return `rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${opacity/100})`;}
function dispatchConfig(el,config){el.dispatchEvent(new CustomEvent('config-changed',{detail:{config:clone(config)},bubbles:true,composed:true}));}
