"""Offline Chromium integration smoke test with simulated Home Assistant states and recorder.
Requires Python playwright and a local Chromium browser. Never connects to a real HA server.
"""
from pathlib import Path
import os, tempfile, time, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
fixture=r'''
window.wsCalls=[];
window.closedCalls=[];
window.isClosingQuery=q=>(q.entity_ids||[]).some(id=>id.startsWith('binary_sensor.'));
window.closingFixture=q=>{
  closedCalls.push(q);
  const end=Date.parse(q.end_time),start=Date.parse(q.start_time),out={};
  for(const id of q.entity_ids||[]){
    out[id]=id.startsWith('binary_sensor.')?[{lu:start/1000,s:'on'},{lu:(end-3600000)/1000,s:'off'}]:[{lu:(end-7200000)/1000,s:'1.719'}];
  }
  return out;
};
const state=(s,attrs={})=>({state:String(s),attributes:attrs});
window.hass={language:'de',locale:{language:'de'},config:{time_zone:'Europe/Berlin'},states:{
 'sensor.benzin_e10_jet':state(1.759,{unit_of_measurement:'EUR',friendly_name:'JET Super E10',entity_picture:'https://example.invalid/jet.png'}),
 'sensor.benzin_e10_hem':state(1.739,{unit_of_measurement:'€',friendly_name:'HEM Super E10'}),
 'sensor.benzin_e10_schwaiger':state(1.719,{unit_of_measurement:'€',friendly_name:'Schwaiger Super E10'}),
 'sensor.benzin_e10_esso':state(1.799,{unit_of_measurement:'€',friendly_name:'Esso Super E10'}),
 'binary_sensor.hem_status':state('on'), 'binary_sensor.schwaiger_status':state('off'),
 'sensor.hem_super':state(1.799,{unit_of_measurement:'€',friendly_name:'HEM Super E5'}),
 'sensor.hem_diesel':state(2.079,{unit_of_measurement:'€',friendly_name:'HEM Diesel'}),
 'sensor.jet_diesel':state(2.069,{unit_of_measurement:'€',friendly_name:'JET Diesel'})
},callWS:async q=>{if(isClosingQuery(q))return closingFixture(q);window.wsCalls.push(q);if(q.type==='config/entity_registry/list')return [{entity_id:'sensor.benzin_e10_hem',device_id:'hem'},{entity_id:'sensor.hem_diesel',device_id:'hem'},{entity_id:'sensor.hem_super',device_id:'hem'},{entity_id:'binary_sensor.hem_status',device_id:'hem'}];const out={};const start=Date.parse(q.start_time),end=Date.parse(q.end_time);for(const id of q.entity_ids||[]){const points=[];for(let i=0;i<Math.floor((end-start)/3600000);i++){const offset=(id.includes('hem')?.02:0);points.push({lu:(start+i*3600000)/1000,s:String((1.69+offset+[.03,.01,.00,.09,.16,.13,.05,.01][i%8]).toFixed(3))});}out[id]=points;}return out;}};
window.config={type:'custom:fuel-price-monitor-card',title:'⛽ Benzinpreise Straubing',stations:[
{id:'jet',name:'JET',prices:[{fuel:'E10',entity:'sensor.benzin_e10_jet'},{fuel:'Diesel',entity:'sensor.jet_diesel'}]},
{id:'hem',name:'HEM',status_entity:'binary_sensor.hem_status',prices:[{fuel:'E10',entity:'sensor.benzin_e10_hem'},{fuel:'Diesel',entity:'sensor.hem_diesel'}]},
{id:'schwaiger',name:'Schwaiger',status_entity:'binary_sensor.schwaiger_status',prices:[{fuel:'E10',entity:'sensor.benzin_e10_schwaiger'}]},
{id:'esso',name:'Esso',prices:[{fuel:'E10',entity:'sensor.benzin_e10_esso'}]}],show_graph:false};
window.card=document.createElement('fuel-price-monitor-card');card.setConfig(config);card.hass=hass;document.querySelector('#card').append(card);
'''
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1020,'height':980})
    errors=[]; external=[]; page.on('pageerror',lambda error: errors.append(str(error)))
    page.route('http://**/*',lambda route: (external.append(route.request.url),route.abort()))
    page.route('https://**/*',lambda route: (external.append(route.request.url),route.abort()))
    page.set_content('''<style>body{background:#121212;color:#e8e8e8;font-family:Arial,sans-serif;--primary-text-color:#eee;--secondary-text-color:#aaa;--primary-color:#46b9e8;--divider-color:#ffffff20;--card-background-color:#202020;--secondary-background-color:#292929;margin:20px}ha-card{display:block}#card{width:470px}#editor{width:475px;max-height:900px;overflow:auto;padding-right:10px}main{display:flex;gap:22px;align-items:flex-start}</style><main><div id="card"></div><div id="editor"></div></main>''')
    page.add_script_tag(path=str(root/'fuel-price-monitor-card.js'));page.evaluate(fixture)
    # Capture the event exactly as a parent Home Assistant view would receive it.
    page.evaluate("window.moreInfoEvents=[];document.addEventListener('hass-more-info',e=>moreInfoEvents.push({entityId:e.detail.entityId,bubbles:e.bubbles,composed:e.composed}))")
    def assert_more_info(entity, keyboard=False):
        btn=page.locator('fuel-price-monitor-card [data-metric="current"] button')
        assert btn.get_attribute('data-more-info')==entity
        assert btn.get_attribute('title')=='Verlauf in Home Assistant öffnen'
        before=page.evaluate('moreInfoEvents.length')
        requests=page.evaluate('wsCalls.length')
        if keyboard: btn.press('Enter')
        else: btn.click()
        assert page.evaluate('moreInfoEvents.length')==before+1
        assert page.evaluate('moreInfoEvents.at(-1)')=={'entityId':entity,'bubbles':True,'composed':True}
        assert page.evaluate('wsCalls.length')==requests
    page.wait_for_timeout(100)
    assert page.evaluate('wsCalls.length')==0,'graph disabled issued chart history request'
    assert page.evaluate('closedCalls.length')==1,'closed tile should request a separate bounded history batch'
    assert page.locator('fuel-price-monitor-card .station').count()==4
    assert page.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='hem'
    assert page.locator('fuel-price-monitor-card .station.dim').get_attribute('data-station')=='schwaiger'
    assert page.locator('fuel-price-monitor-card .station.selected').count()==0
    assert page.locator('fuel-price-monitor-card .selection-check').count()==0
    assert page.locator('fuel-price-monitor-card .graph-logo').count()==0
    assert page.locator('fuel-price-monitor-card .logo img').count()==4
    assert page.evaluate('Array.from(card.shadowRoot.querySelectorAll(".logo img")).every(i=>i.complete&&i.naturalWidth>0)')
    # Same station order when a new price becomes cheapest; no external entity_picture load.
    page.evaluate("hass.states['sensor.benzin_e10_jet'].state='1.699';card.hass=hass")
    assert page.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='jet'
    assert page.locator('fuel-price-monitor-card .station').evaluate_all('(xs)=>xs.map(x=>x.dataset.station)')==['jet','hem','schwaiger','esso']
    # Enable history and verify chart, caching and switching station/fuel.
    page.evaluate('config.show_graph=true;card.setConfig(config)')
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    assert page.evaluate('wsCalls.length')==1
    page.locator('fuel-price-monitor-card [data-station="hem"]').click()
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    assert page.evaluate('wsCalls.length')==2
    assert page.locator('fuel-price-monitor-card .station.selected').get_attribute('data-station')=='hem'
    assert page.locator('fuel-price-monitor-card .selection-check').count()==1
    assert page.locator('fuel-price-monitor-card [data-station="hem"] .selection-check').count()==1
    assert page.locator('fuel-price-monitor-card .selection-check').evaluate('(x)=>getComputedStyle(x).color')=='rgb(52, 183, 241)'
    assert page.locator('fuel-price-monitor-card .station.selected').evaluate('(x)=>getComputedStyle(x).backgroundColor')=='rgba(0, 0, 0, 0)'
    assert page.locator('fuel-price-monitor-card .station.selected').evaluate('(x)=>getComputedStyle(x,"::after").content')=='none'
    assert page.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='jet'
    assert page.locator('fuel-price-monitor-card .graph-title').inner_text()=='HEM · E10'
    assert page.locator('fuel-price-monitor-card .graph-subtitle').count()==0
    assert page.locator('fuel-price-monitor-card .note').count()==0
    assert page.locator('fuel-price-monitor-card .summary').bounding_box()['y'] > page.locator('fuel-price-monitor-card .price-chart').bounding_box()['y']+page.locator('fuel-price-monitor-card .price-chart').bounding_box()['height']
    metrics=page.locator('fuel-price-monitor-card .summary > div')
    assert metrics.evaluate_all('(xs)=>xs.map(x=>getComputedStyle(x).textAlign)')==['left','center','right']
    assert metrics.evaluate_all('(xs)=>Math.max(...xs.map(x=>x.offsetWidth))-Math.min(...xs.map(x=>x.offsetWidth))')<=1
    assert page.locator('fuel-price-monitor-card [data-metric="current"] .summary-value').evaluate('(x)=>getComputedStyle(x).color')=='rgb(255, 152, 0)'
    assert_more_info('sensor.benzin_e10_hem')
    assert page.locator('fuel-price-monitor-card [data-metric="minimum"] button, fuel-price-monitor-card [data-metric="maximum"] button').count()==0
    page.evaluate('config.line_color="#123456";card.setConfig(config)')
    assert page.locator('fuel-price-monitor-card [data-metric="current"] .summary-value').evaluate('(x)=>getComputedStyle(x).color')=='rgb(18, 52, 86)'
    assert page.locator('fuel-price-monitor-card .price-chart path[stroke="#123456"]').count()==1
    page.evaluate('config.show_summary=false;card.setConfig(config)')
    assert page.locator('fuel-price-monitor-card .summary').count()==0
    page.evaluate('config.show_summary=true;delete config.line_color;card.setConfig(config)')
    assert page.locator('fuel-price-monitor-card .summary').count()==1
    assert page.locator('fuel-price-monitor-card .graph-logo img').get_attribute('src')==page.locator('fuel-price-monitor-card [data-station="hem"] .logo img').get_attribute('src')
    page.locator('fuel-price-monitor-card [data-station="jet"]').click()
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    assert page.evaluate('wsCalls.length')==2,'cached series reloaded'
    page.locator('fuel-price-monitor-card [data-fuel="diesel"]').click()
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    assert page.evaluate('wsCalls.length')==3
    assert_more_info('sensor.jet_diesel', keyboard=True)
    assert page.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='jet'
    page.locator('fuel-price-monitor-card [data-fuel="e10"]').click()
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    # Check the combined line toggle; legacy band settings cannot re-enable a fill.
    page.evaluate('config.show_limits=false;card.setConfig(config)')
    assert page.locator('fuel-price-monitor-card .price-chart path[fill="#039be5"]').count()==0
    assert page.locator('fuel-price-monitor-card .price-chart path[stroke="#00b83f"]').count()==0
    assert page.locator('fuel-price-monitor-card .price-chart path[stroke="#e53935"]').count()==0
    page.evaluate('config.show_limits=true;config.show_band=true;card.setConfig(config)')
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    assert page.locator('fuel-price-monitor-card .price-chart path[stroke="#00b83f"]').count()==1
    assert page.locator('fuel-price-monitor-card .price-chart path[stroke="#e53935"]').count()==1
    assert page.locator('fuel-price-monitor-card .price-chart path:not([fill="none"])').count()==0
    page.evaluate('window.ed=document.createElement("fuel-price-monitor-card-editor");ed.setConfig(config);ed.hass=hass;ed.addEventListener("config-changed",e=>{window.edConfig=e.detail.config;});document.querySelector("#editor").append(ed)')
    assert page.locator('fuel-price-monitor-card-editor .station-body').count()==0
    assert page.locator('fuel-price-monitor-card-editor .station-heading').count()==4
    assert page.locator('fuel-price-monitor-card-editor details[data-section="display"]').get_attribute('open') is None
    page.locator('fuel-price-monitor-card-editor [data-action="add-station"]').click()
    assert page.locator('fuel-price-monitor-card-editor .station-body').count()==1
    assert page.evaluate('edConfig.stations.length')==5 and page.evaluate('edConfig.type')=='custom:fuel-price-monitor-card'
    page.locator('fuel-price-monitor-card-editor [data-action="down"][data-id="jet"]').click()
    assert page.evaluate('edConfig.stations[0].id')=='hem'
    page.locator('fuel-price-monitor-card-editor [data-action="toggle-station"][data-id="hem"]').click()
    assert page.locator('fuel-price-monitor-card-editor .station-body').count()==1
    assert page.locator('fuel-price-monitor-card-editor [data-action="toggle-station"][data-id="hem"]').get_attribute('aria-expanded')=='true'
    assert not page.locator('fuel-price-monitor-card-editor details[data-section="station-hem-advanced"] .body').is_visible()
    page.locator('fuel-price-monitor-card-editor [data-action="detect"][data-id="hem"]').click()
    page.wait_for_function("wsCalls.some(x=>x.type==='config/entity_registry/list')")
    # Suggestions remain optional: no price or status is added without an explicit action.
    assert page.evaluate('edConfig.stations[0].prices.length')==2
    assert page.evaluate('edConfig.stations[0].status_entity')=='binary_sensor.hem_status'
    page.locator('fuel-price-monitor-card-editor [data-action="use-price"][data-id="hem"]').click()
    assert page.evaluate('edConfig.stations[0].prices.length')==3
    assert page.evaluate('edConfig.stations[0].prices[2].entity')=='sensor.hem_super'
    page.locator('fuel-price-monitor-card-editor [data-action="toggle-station"][data-id="hem"]').click()
    assert page.locator('fuel-price-monitor-card-editor .station-body').count()==0
    # Check real editor checkbox changes and emitted config.
    page.locator('fuel-price-monitor-card-editor details[data-section="graph"] > summary').click()
    toggle=page.locator('fuel-price-monitor-card-editor label.switch').filter(has_text='Preisgraph anzeigen').locator('input')
    toggle.uncheck()
    assert page.evaluate('edConfig.show_graph') is False
    assert page.locator('fuel-price-monitor-card-editor label.switch').filter(has_text='Tagesminimum und -maximum anzeigen').count()==0
    toggle=page.locator('fuel-price-monitor-card-editor label.switch').filter(has_text='Preisgraph anzeigen').locator('input');toggle.check()
    assert page.evaluate('edConfig.show_graph') is True
    assert page.locator('fuel-price-monitor-card-editor details[data-section="graph"] label.switch').count()==4
    assert page.locator('fuel-price-monitor-card-editor label.switch').filter(has_text='Tages-Min-/Max-Preisband anzeigen').count()==0
    page.locator('fuel-price-monitor-card-editor label.switch').filter(has_text='Tagesminimum und -maximum anzeigen').locator('input').uncheck()
    assert page.evaluate('edConfig.show_limits') is False
    # Reset old saved appearance values, retaining station configuration and functional switches.
    page.evaluate('ed.setConfig({...edConfig,line_color:"#e99553",highlight_color:"#35ad68"})')
    page.locator('fuel-price-monitor-card-editor details[data-section="design"] > summary').first.click()
    page.locator('fuel-price-monitor-card-editor [data-action="reset-appearance"]').click()
    assert page.evaluate('edConfig.line_color')=='#ff9800'
    assert page.evaluate('edConfig.highlight_color')=='#00b83f'
    assert page.evaluate('edConfig.stations.length')==5 and page.evaluate('edConfig.show_limits') is False
    page.locator('fuel-price-monitor-card-editor details[data-section="design"] > summary').first.click()
    page.locator('fuel-price-monitor-card-editor details[data-section="graph"] > summary').first.click()
    # Legacy logo setting and overview logo visibility must not hide the graph logo.
    page.evaluate('config.show_graph_logo=false;config.show_logos=false;card.setConfig(config)')
    assert page.locator('fuel-price-monitor-card .graph-logo img').count()==1
    assert page.locator('fuel-price-monitor-card .station .logo').count()==0
    page.evaluate('config.show_logos=true;card.setConfig(config)')
    assert page.locator('fuel-price-monitor-card .graph-logo').count()==1
    # Force one more state update while disabled: no extra recorder requests.
    page.evaluate('config.show_graph=false;card.setConfig(config);window.before=wsCalls.length;hass.states["sensor.benzin_e10_jet"].state="1.779";card.hass=hass')
    assert page.evaluate('wsCalls.length===before')
    assert page.locator('fuel-price-monitor-card .price-chart').count()==0
    assert page.locator('fuel-price-monitor-card .selection-check').count()==0
    # Re-enable graph and capture representative dark preview for local visual inspection.
    page.evaluate('config.show_graph=true;card.setConfig(config)')
    page.locator('fuel-price-monitor-card .price-chart').wait_for()
    page.locator('fuel-price-monitor-card').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-preview.png'))
    # Show clean list with only configured stations in the documentation.
    page.evaluate('ed._messages={};ed._suggestions={};ed.setConfig(config)')
    page.locator('#editor').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-editor-preview.png'))
    page.locator('fuel-price-monitor-card-editor [data-action="toggle-station"][data-id="hem"]').click()
    page.locator('#editor').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-editor-expanded.png'))
    # Native HA entity picker event contract (stubbed local custom element).
    page.evaluate('customElements.define("ha-entity-picker",class extends HTMLElement{});ed.setConfig({...config,title:"Native picker test",stations:[{id:"new",prices:[{fuel:"E10",entity:""}]}]});hass.entities={"sensor.hem_diesel":{entity_id:"sensor.hem_diesel",device_id:"hem"},"binary_sensor.hem_status":{entity_id:"binary_sensor.hem_status",device_id:"hem"}}')
    page.locator('fuel-price-monitor-card-editor [data-action="toggle-station"][data-id="new"]').click()
    page.evaluate('ed.shadowRoot.querySelector("ha-entity-picker").dispatchEvent(new CustomEvent("value-changed",{detail:{value:"sensor.hem_diesel"},bubbles:true,composed:true}))')
    assert page.evaluate('edConfig.stations[0].prices[0].fuel')=='Diesel'
    assert page.evaluate('edConfig.stations[0].prices[0].entity')=='sensor.hem_diesel'
    assert page.evaluate('edConfig.stations[0].status_entity')=='binary_sensor.hem_status'
    assert page.locator('fuel-price-monitor-card-editor .station-title strong').inner_text()=='1. HEM'
    # Test compact card width and show-all mode.
    page.evaluate("document.querySelector('#card').style.width='320px';config.fuel_display='all';card.setConfig(config)")
    assert page.locator('fuel-price-monitor-card .price-row').count()==6
    assert page.locator('fuel-price-monitor-card .summary > div').evaluate_all('(xs)=>xs.every(x=>x.scrollWidth<=x.clientWidth+1)')
    page.locator('fuel-price-monitor-card').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-compact.png'))
    # Long-range statistics fixture: yesterday had a higher maximum than today so far.
    page.evaluate(r"""() => {
      Date.now=()=>Date.parse('2026-12-21T11:30:00Z');
      hass.callWS=async q=>{
        if(isClosingQuery(q))return closingFixture(q); wsCalls.push(q); const result={};const end=Date.parse(q.end_time);
        if(q.type==='recorder/statistics_during_period'){
          for(const id of q.statistic_ids){const data=[];const first=Date.parse(q.start_time);const last=Math.floor(end/3600000)*3600000;
            for(let a=Math.floor(first/3600000)*3600000;a<last;a+=3600000){const date=new Date(a+3600000),day=date.getUTCDate(),hr=date.getUTCHours();const high=day===21?1.879:2.049+(day%4)*.01;
              const v=hr===6?high-.08:hr===7?high-.17:1.739+(day%3)*.01; data.push({start:a,end:a+3600000,mean:v,min:v-.01,max:hr===6?high:v+.01});}
            result[id]=data;
          } return result;
        }
        if(q.type==='history/history_during_period'){for(const id of q.entity_ids)result[id]=[{lu:Date.parse(q.start_time)/1000,s:'1.759'}];return result;}
        return [];
      };
      document.querySelector('#card').style.width='470px';config.fuel_display='single';config.history_days=20;config.show_limits=true;card.setConfig(config);
    }""")
    page.wait_for_function("card._data?.byEntity?.['sensor.benzin_e10_jet']?.source==='statistics'")
    assert page.evaluate("card._data.byEntity['sensor.benzin_e10_jet'].rawTail")
    assert page.evaluate("card._data.byEntity['sensor.benzin_e10_jet'].displayRanges.at(-1).max > card._data.byEntity['sensor.benzin_e10_jet'].ranges.at(-1).max")
    assert page.evaluate("card._data.byEntity['sensor.benzin_e10_jet'].displayRanges.at(-1).max === card._data.byEntity['sensor.benzin_e10_jet'].ranges.at(-2).max")
    assert page.locator('fuel-price-monitor-card .note').count()==0
    assert 'Vortag' in page.locator('fuel-price-monitor-card .price-chart desc').text_content()
    assert page.locator('fuel-price-monitor-card .summary').bounding_box()['y'] > page.locator('fuel-price-monitor-card .price-chart').bounding_box()['y']+page.locator('fuel-price-monitor-card .price-chart').bounding_box()['height']
    page.locator('fuel-price-monitor-card').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-long.png'))
    page.evaluate('ed.setConfig(config);ed._openStation="";ed._expanded=new Set(["graph"]);ed._render()')
    page.locator('#editor').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-editor-graph.png'))
    # Closed station history: whole missing day plus missing last few hours.
    page.evaluate(r"""() => {
      Date.now=()=>Date.parse('2026-12-21T11:30:00Z');
      hass.callWS=async q=>{
        if(isClosingQuery(q))return closingFixture(q); wsCalls.push(q); const result={};const start=Date.parse(q.start_time),end=Date.parse(q.end_time);
        for(const id of q.entity_ids||[]){
          result[id]=[{lu:start/1000,s:'1.759'},{lu:(start+3600000)/1000,s:'1.959'},
           {lu:Date.parse('2026-12-19T23:00:00Z')/1000,s:'unavailable'},
           {lu:Date.parse('2026-12-20T23:00:00Z')/1000,s:'1.799'},
           {lu:(end-3*3600000)/1000,s:'unavailable'}];
        } return result;
      };
      card._cache.clear();config.history_days=7;config.show_limits=true;card.setConfig(config);
    }""")
    page.wait_for_function("card._data?.byEntity?.['sensor.benzin_e10_jet']?.plotSegments?.some(p=>p.held)")
    assert page.evaluate("card._data.byEntity['sensor.benzin_e10_jet'].max===1.959")
    assert page.evaluate("card._data.byEntity['sensor.benzin_e10_jet'].ranges.some(r=>r.min===null&&r.max===null)")
    assert page.evaluate("card._data.byEntity['sensor.benzin_e10_jet'].plotRanges.some(r=>r.heldMin&&r.heldMax)")
    for color in ['#ff9800','#00b83f','#e53935']:
        assert page.locator(f'fuel-price-monitor-card .price-chart path[stroke="{color}"]').get_attribute('d').count('M')==1
    assert page.locator('fuel-price-monitor-card .summary').evaluate('(x)=>Math.abs(x.offsetWidth/x.parentElement.clientWidth-.86)<.06')
    hit=page.locator('fuel-price-monitor-card .price-chart .hit')
    bb=hit.bounding_box();page.mouse.move(bb['x']+bb['width']*.85,bb['y']+bb['height']*.5)
    assert 'zuletzt bekannt' in page.locator('fuel-price-monitor-card .chart-tooltip').inner_text()
    page.mouse.move(0,0)
    page.locator('fuel-price-monitor-card').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-gaps.png'))
    print("Existing browser regressions passed",flush=True)
    # Dashboard range selection does not persist config, and uses the existing cache per range.
    page.evaluate(r"""() => {
      window.rangeCalls=[];window.rangeConfigEvents=0;
      window.rangeConfig={...config,history_days:20,show_graph:true,fuel_display:'single'};
      const rh={...hass,callWS:async q=>{
        if(isClosingQuery(q))return closingFixture(q);rangeCalls.push(q);const result={};const start=Date.parse(q.start_time),end=Date.parse(q.end_time);
        if(q.type==='recorder/statistics_during_period'){
          for(const id of q.statistic_ids){result[id]=[{start:Math.max(start,end-600*86400000),end,mean:1.829,min:1.759,max:2.049}];}return result;
        }
        for(const id of q.entity_ids||[]){result[id]=start===0?[]:[{lu:start/1000,s:'1.759'},{lu:(end-1800000)/1000,s:'1.899'}];}return result;
      }};
      window.rc=document.createElement('fuel-price-monitor-card');rc.addEventListener('config-changed',()=>rangeConfigEvents++);
      window.rh=rh;rc.setConfig(rangeConfig);rc.hass=rh;card.replaceWith(rc);
    }""")
    rng=page.locator('fuel-price-monitor-card .range-select')
    page.wait_for_function("rc._data?.end-rc._data?.start===20*86400000")
    assert rng.input_value()=='20'
    assert rng.locator('option').evaluate_all('(xs)=>xs.map(x=>x.value)')==['1','7','14','20','30','182','365','max']
    rng.select_option('1')
    page.wait_for_function("rc._data?.end-rc._data?.start===86400000")
    assert rng.input_value()=='1'
    assert page.locator('fuel-price-monitor-card .price-chart .axis-label').last.text_content().find(':')>=0
    assert page.evaluate('rc._config.history_days')==20
    assert page.evaluate('rangeConfigEvents')==0
    page.locator('fuel-price-monitor-card [data-station="hem"]').click()
    page.wait_for_function("rc._data?.byEntity?.['sensor.benzin_e10_hem']?.segments?.length>0")
    assert rng.input_value()=='1'
    page.locator('fuel-price-monitor-card [data-fuel="diesel"]').click()
    page.wait_for_function("rc._data?.byEntity?.['sensor.hem_diesel']?.segments?.length>0")
    assert rng.input_value()=='1'
    assert_more_info('sensor.hem_diesel')
    for days in (182,365):
        rng.select_option(str(days))
        page.wait_for_function(f"rc._data?.end-rc._data?.start==={days}*86400000")
        assert page.evaluate("rc._data.byEntity['sensor.hem_diesel'].ranges.length")>=days
        assert page.evaluate("rangeCalls.some(q=>q.period==='day')")
    rng.select_option('max')
    page.wait_for_function("rc._data?.end-rc._data?.start>365*86400000")
    assert rng.input_value()=='max'
    assert page.evaluate('rc._data.start>0')
    assert page.evaluate('rc._config.history_days')==20
    assert page.evaluate("rc._data.byEntity['sensor.hem_diesel'].ranges.length")>365
    page.locator('fuel-price-monitor-card').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-max-v020.png'))
    before=page.evaluate('rangeCalls.length')
    rng.select_option('1')
    page.wait_for_function("rc._data?.end-rc._data?.start===86400000")
    assert page.evaluate('rangeCalls.length')==before,'cached range was fetched again'
    # Editing the configured default intentionally resets the temporary range.
    page.evaluate('rangeConfig.history_days=14;rc.setConfig(rangeConfig)')
    page.wait_for_function("rc._data?.end-rc._data?.start===14*86400000")
    assert rng.input_value()=='14'
    # Two requests complete out of order: only the selected range may become visible.
    page.evaluate(r"""() => {
      rc._cache.clear();window.releases={};rh.callWS=q=>isClosingQuery(q)?Promise.resolve(closingFixture(q)):new Promise(resolve=>{rangeCalls.push(q);const end=Date.parse(q.end_time),start=Date.parse(q.start_time);const result={};for(const id of q.entity_ids||[])result[id]=[{lu:start/1000,s:'1.759'}];releases[end-start<3*86400000?1:Math.round((end-start)/86400000)]=()=>resolve(result);});
    }""")
    rng.select_option('7');page.wait_for_function('!!releases[7]')
    rng.select_option('1');page.wait_for_function('!!releases[1]')
    page.evaluate('releases[1]()');page.wait_for_function('rc._data?.end-rc._data?.start===86400000')
    page.evaluate('releases[7]()');page.wait_for_function('rc._pending.size===0')
    assert rng.input_value()=='1' and page.evaluate('rc._data.end-rc._data.start')==86400000
    assert page.evaluate('rangeConfigEvents')==0
    page.locator('fuel-price-monitor-card').screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-range.png'))
    page.evaluate('rangeConfig.show_graph=false;rc.setConfig(rangeConfig);window.before=rangeCalls.length;rc.hass=rh')
    assert rng.count()==0 and page.evaluate('rangeCalls.length===before')
    assert page.locator('fuel-price-monitor-card [data-more-info]').count()==0
    assert not errors,errors
    assert not external,external
    # Verify all languages in the real web components using mocked HA state.
    mp=browser.new_page(viewport={'width':1020,'height':980})
    locale_errors=[]; locale_requests=[]
    mp.on('pageerror',lambda error: locale_errors.append(str(error)))
    mp.route('http://**/*',lambda route:(locale_requests.append(route.request.url),route.abort()))
    mp.route('https://**/*',lambda route:(locale_requests.append(route.request.url),route.abort()))
    mp.set_content('<style>body{font-family:Arial;background:#202020;color:#eee;--primary-text-color:#eee;--secondary-text-color:#aaa;--card-background-color:#202020}main{display:flex;gap:15px}#card,#editor{width:470px}</style><main><div id="card"></div><div id="editor"></div></main>')
    mp.add_script_tag(path=str(root/'fuel-price-monitor-card.js'));mp.evaluate(fixture)
    mp.evaluate("""() => {
      config.show_graph=true;config.language='auto';card.setConfig(config);
      window.ed=document.createElement('fuel-price-monitor-card-editor');ed.setConfig(config);ed.hass=hass;
      ed.addEventListener('config-changed',e=>{window.changedConfig=e.detail.config;card.setConfig(changedConfig)});document.querySelector('#editor').append(ed);
    }""")
    mp.locator('fuel-price-monitor-card .price-chart').wait_for()
    translations=json.loads((root/'src/translations.json').read_text(encoding='utf-8'))
    languages=json.loads((root/'src/languages.json').read_text(encoding='utf-8'))
    for language in languages:
        mp.evaluate("l=>{hass.locale.language=l+'-XX';card.hass=hass;ed.hass=hass}",language)
        assert mp.locator('fuel-price-monitor-card [data-station="hem"] .status').inner_text().strip()==translations['open'][language]
        assert mp.locator('fuel-price-monitor-card .range-select option[value="182"]').text_content()==translations['half_year'][language]
        assert mp.locator('fuel-price-monitor-card-editor details[data-section="stations"] summary').inner_text().strip()==translations['stations'][language]
        assert mp.evaluate("l=>customElements.get('fuel-price-monitor-card').getStubConfig({locale:{language:l}}).title",language)==translations['default_title'][language]
        # Check the formerly indirect summary keys and editor labels/options.
        for metric in ('minimum', 'current', 'maximum'):
            assert mp.locator(f'fuel-price-monitor-card [data-metric="{metric}"] .small').inner_text()==translations[metric][language]
        assert mp.locator('fuel-price-monitor-card [data-more-info]').get_attribute('title')==translations['open_entity_history'][language]
        mp.evaluate("() => {ed._expanded.add('graph');ed._expanded.add('graph-advanced');ed._expanded.add('display');ed._expanded.add('display-advanced');ed._render()}")
        graph=mp.locator('fuel-price-monitor-card-editor details[data-section="graph-advanced"]')
        assert graph.locator('option[value="statistics"]').inner_text()==translations['statistics'][language]
        assert translations['history_source'][language] in graph.locator('label.field > span').all_inner_texts()
        display=mp.locator('fuel-price-monitor-card-editor details[data-section="display-advanced"]')
        assert translations['logo_size'][language] in display.locator('label.field > span').all_inner_texts()
    mp.locator('fuel-price-monitor-card-editor details[data-section="general-advanced"] summary').click()
    selector=mp.locator('fuel-price-monitor-card-editor details[data-section="general-advanced"] select')
    assert selector.locator('option').evaluate_all('(xs)=>xs.map(x=>x.value)')==['auto',*languages]
    selector.select_option('cs')
    assert mp.evaluate('changedConfig.language')=='cs'
    assert mp.locator('fuel-price-monitor-card [data-station="hem"] .status').inner_text().strip()=='Otevřeno'
    assert mp.locator('fuel-price-monitor-card-editor details[data-section="stations"] summary').inner_text().strip()=='Čerpací stanice'
    assert not locale_errors,locale_errors
    assert not locale_requests,locale_requests
    mp.close()
    print('Locale regression passed: 10 automatic locales, manual editor selection, localized card, summary, editor labels/options, ranges and stub titles; no external requests.')
    # Offline browser harness: inject only the HA origin into the bundle's lexical
    # scope, since the CI browser blocks even loopback navigation. Relative image
    # paths on about:blank are deliberately unresolvable and trigger image errors.
    lp=browser.new_page(viewport={'width':1020,'height':980})
    logo_requests=[];logo_errors=[]
    lp.on('pageerror',lambda error: logo_errors.append(str(error)))
    lp.route('http://**/*',lambda route:(logo_requests.append(route.request.url),route.abort()))
    lp.route('https://**/*',lambda route:(logo_requests.append(route.request.url),route.abort()))
    lp.set_content('<main><div id="card"></div><div id="editor"></div></main>')
    bundle=(root/'fuel-price-monitor-card.js').read_text(encoding='utf-8')
    lp.add_script_tag(content=bundle.replace('"use strict";','"use strict";\nconst location={origin:"https://homeassistant.local"};',1))
    lp.evaluate(fixture)
    lp.evaluate("""() => {
      for(const s of config.stations){hass.states[s.prices[0].entity].attributes.entity_picture='/local/deleted-'+s.id+'.webp';}
      card.hass=hass;
    }""")
    lp.wait_for_function('Array.from(card.shadowRoot.querySelectorAll(".logo img")).length===4&&Array.from(card.shadowRoot.querySelectorAll(".logo img")).every(i=>i.complete&&i.naturalWidth>0&&i.src.startsWith("data:image/"))')
    assert logo_requests==[],logo_requests
    lp.evaluate('config.show_graph=true;config.stations[0].logo="/local/custom-jet.webp";card.setConfig(config);window.ed=document.createElement("fuel-price-monitor-card-editor");ed.setConfig(config);ed.hass=hass;document.querySelector("#editor").append(ed)')
    lp.wait_for_function("""() => {const imgs=[card.shadowRoot.querySelector('[data-station="jet"] img'),card.shadowRoot.querySelector('.graph-logo img'),ed.shadowRoot.querySelector('img[data-logo-station="jet"]')];return imgs.every(i=>i?.complete&&i.naturalWidth>0&&i.src.startsWith('data:image/'));}""",timeout=5000)
    lp.evaluate("""() => {config.stations[0]={id:'unknown',name:'Independent station',prices:[{fuel:'E10',entity:'sensor.independent'}]};hass.states['sensor.independent']={state:'1.759',attributes:{entity_picture:'/local/unknown.webp'}};card.setConfig(config);card.hass=hass;}""")
    lp.wait_for_function("""!!card.shadowRoot.querySelector('[data-station="unknown"] .logo ha-icon')""",timeout=5000)
    assert not logo_requests,logo_requests
    assert not logo_errors,logo_errors
    lp.close()
    print('Logo regression passed: obsolete pictures, broken local custom overrides, embedded fallbacks in tile/graph/editor, unknown-brand icon, no external requests.')
    # Closed tile fallback must work after cold start, even without the optional graph.
    cp=browser.new_page(viewport={'width':760,'height':920})
    closing_errors=[];closing_external=[]
    cp.on('pageerror',lambda error: closing_errors.append(str(error)))
    cp.route('http://**/*',lambda route:(closing_external.append(route.request.url),route.abort()))
    cp.route('https://**/*',lambda route:(closing_external.append(route.request.url),route.abort()))
    cp.set_content('<style>body{width:480px;background:#121212;color:#eee;font-family:Arial;--primary-text-color:#eee;--secondary-text-color:#aaa;--divider-color:#ffffff20;--card-background-color:#202020}</style><main></main>')
    cp.add_script_tag(path=str(root/'fuel-price-monitor-card.js'))
    cp.evaluate(r'''() => {
      window.now=Date.parse('2026-12-22T21:40:00Z');Date.now=()=>now;
      window.closeAt=Date.parse('2026-12-22T20:00:00Z');
      const state=(value,at=closeAt)=>({state:String(value),last_changed:new Date(at).toISOString(),attributes:{unit_of_measurement:'EUR'}});
      window.closeCalls=[];window.graphCalls=[];
      window.closeHass={locale:{language:'de'},config:{time_zone:'Europe/Berlin'},states:{
        'sensor.jet':state(1.739),'binary_sensor.jet':state('on'),
        'sensor.hem':state('unavailable'),'sensor.hem_diesel':state('unknown'),'binary_sensor.hem':state('off'),
        'sensor.vmarkt':state(1.779),'binary_sensor.vmarkt':state('off',closeAt-3600000),
        'sensor.esso':state('unavailable'),'binary_sensor.esso':state('off'),
        'sensor.unknown':state('unavailable'),'binary_sensor.unknown':state('unknown')
      }};
      window.closeConfig={language:'de',title:'Benzinpreise',show_graph:false,stations:[
        {id:'jet',name:'JET',status_entity:'binary_sensor.jet',prices:[{fuel:'E10',entity:'sensor.jet'}]},
        {id:'hem',name:'HEM',status_entity:'binary_sensor.hem',prices:[{fuel:'E10',entity:'sensor.hem'},{fuel:'Diesel',entity:'sensor.hem_diesel'}]},
        {id:'vmarkt',name:'V-Markt',status_entity:'binary_sensor.vmarkt',prices:[{fuel:'E10',entity:'sensor.vmarkt'}]},
        {id:'esso',name:'Esso',status_entity:'binary_sensor.esso',prices:[{fuel:'E10',entity:'sensor.esso'}]},
        {id:'unknown',name:'Independent',status_entity:'binary_sensor.unknown',prices:[{fuel:'E10',entity:'sensor.unknown'}]}
      ]};
      const event=(at,s)=>({lu:at/1000,s:String(s)});
      window.closeRecorder=q=>{
        const result={},start=Date.parse(q.start_time);
        const closing=(q.entity_ids||[]).some(id=>id.startsWith('binary_sensor.'));
        (closing?closeCalls:graphCalls).push(q);
        for(const id of q.entity_ids||[]){
          const records={
            'binary_sensor.hem':[event(start,'on'),event(closeAt,'off')],
            'binary_sensor.vmarkt':[event(start,'on'),event(closeAt-3600000,'off')],
            'binary_sensor.esso':[event(start,'off')],
            'sensor.hem':[event(closeAt-7200000,1.899),event(closeAt-60000,1.699),event(closeAt,'unavailable'),...(closing?[event(closeAt+60000,1.299)]:[])],
            'sensor.hem_diesel':[event(closeAt-60000,1.799),event(closeAt,'unknown')],
            'sensor.vmarkt':[event(closeAt-7200000,1.779)],
            'sensor.jet':[event(closeAt-7200000,1.739)]
          };
          result[id]=records[id]||[];
        }
        return result;
      };
      closeHass.callWS=async q=>closeRecorder(q);
      window.cc=document.createElement('fuel-price-monitor-card');cc.setConfig(closeConfig);cc.hass=closeHass;document.querySelector('main').append(cc);
    }''')
    hem=cp.locator('fuel-price-monitor-card [data-station="hem"]')
    hem.locator('.price').filter(has_text='1,699').wait_for()
    assert hem.locator('.status').inner_text()=='Geschlossen seit 21:00 Uhr'
    assert 'dim' in hem.get_attribute('class') and 'historical' in hem.locator('.price').get_attribute('class')
    assert cp.locator('fuel-price-monitor-card [data-station="vmarkt"] .price').inner_text()=='1,779 €'
    assert cp.locator('fuel-price-monitor-card [data-station="vmarkt"] .status').inner_text()=='Geschlossen seit 20:00 Uhr'
    assert cp.locator('fuel-price-monitor-card [data-station="esso"] .price').inner_text()=='—'
    assert cp.locator('fuel-price-monitor-card [data-station="esso"] .status').inner_text()=='Geschlossen'
    assert cp.locator('fuel-price-monitor-card [data-station="unknown"] .price').inner_text()=='—'
    assert cp.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='jet'
    assert cp.evaluate('closeCalls.length===1 && graphCalls.length===0')
    assert cp.evaluate('!closeCalls[0].entity_ids.includes("sensor.unknown") && !closeCalls[0].entity_ids.includes("sensor.jet")')
    cp.evaluate('closeConfig.exclude_closed=false;closeConfig.dim_closed=false;cc.setConfig(closeConfig)')
    assert cp.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='jet'
    assert hem.locator('.price').evaluate('(x)=>getComputedStyle(x).opacity')=='0.48'
    cp.evaluate('closeConfig.exclude_closed=true;closeConfig.dim_closed=true;closeConfig.fuel_display="all";cc.setConfig(closeConfig)')
    assert hem.locator('.price').all_inner_texts()==['1,699 €','1,799 €']
    assert cp.evaluate('closeCalls.length')==1
    cp.evaluate('closeConfig.fuel_display="single";closeConfig.show_graph=true;cc.setConfig(closeConfig)')
    hem.click()
    cp.locator('fuel-price-monitor-card .price-chart').wait_for()
    assert cp.locator('fuel-price-monitor-card [data-metric="current"] .summary-value').inner_text()=='1,699 €'
    assert cp.locator('fuel-price-monitor-card [data-metric="current"]').get_attribute('class')=='dim'
    assert cp.evaluate("cc._data.byEntity['sensor.hem'].min===1.699 && cc._data.byEntity['sensor.hem'].max===1.899")
    assert cp.evaluate('closeCalls.length')==1
    cp.screenshot(path=str(Path(tempfile.gettempdir())/'fuel-card-v023-closed.png'))
    cp.evaluate('now=Date.parse("2026-12-22T23:10:00Z");cc._ensureClosedHistory()')
    hem.locator('.status').filter(has_text='Geschlossen seit gestern, 21:00 Uhr').wait_for()
    # Reopening must immediately remove stale prices and then accept the new live price.
    cp.evaluate('closeHass.states["binary_sensor.hem"]={...closeHass.states["binary_sensor.hem"],state:"on",last_changed:new Date(now).toISOString()};cc.hass=closeHass')
    assert hem.locator('.price').inner_text()=='—' and hem.locator('.status').inner_text()=='Geöffnet'
    assert cp.locator('fuel-price-monitor-card [data-metric="current"] .summary-value').inner_text()=='—'
    cp.evaluate('closeHass.states["sensor.hem"]={...closeHass.states["sensor.hem"],state:"1.689",last_changed:new Date(now).toISOString()};cc.hass=closeHass')
    assert hem.locator('.price').inner_text()=='1,689 €'
    assert cp.locator('fuel-price-monitor-card .station.is-best').get_attribute('data-station')=='hem'
    # A late response from a previous closure must not revive old data after reopening.
    cp.evaluate(r'''() => {
      closeHass.callWS=q=>q.entity_ids?.includes('binary_sensor.hem')?new Promise(resolve=>{window.finishClosing=()=>resolve(closeRecorder(q));}):Promise.resolve(closeRecorder(q));
      closeHass.states['binary_sensor.hem']={...closeHass.states['binary_sensor.hem'],state:'off',last_changed:new Date(now+1000).toISOString()};
      closeHass.states['sensor.hem']={...closeHass.states['sensor.hem'],state:'unavailable'};cc.hass=closeHass;
    }''')
    cp.wait_for_function('!!window.finishClosing')
    cp.evaluate(r'''() => {
      closeHass.states['binary_sensor.hem']={...closeHass.states['binary_sensor.hem'],state:'on',last_changed:new Date(now+2000).toISOString()};
      closeHass.states['sensor.hem']={...closeHass.states['sensor.hem'],state:'1.679'};cc.hass=closeHass;finishClosing();
    }''')
    cp.wait_for_function('cc._closedPending===null')
    assert hem.locator('.price').inner_text()=='1,679 €' and hem.locator('.status').inner_text()=='Geöffnet'
    # If raw history is unavailable, show the live numeric price or dash, never an invented timestamp.
    cp.evaluate(r'''() => {
      closeConfig.show_graph=false;closeHass.callWS=async()=>{throw Error('recorder unavailable');};
      cc.remove();window.cc=document.createElement('fuel-price-monitor-card');cc.setConfig(closeConfig);cc.hass=closeHass;document.querySelector('main').append(cc);
    }''')
    cp.wait_for_function('cc._closedPending===null')
    assert cp.locator('fuel-price-monitor-card [data-station="vmarkt"] .price').inner_text()=='1,779 €'
    assert cp.locator('fuel-price-monitor-card [data-station="vmarkt"] .status').inner_text()=='Geschlossen'
    assert cp.locator('fuel-price-monitor-card [data-station="esso"] .price').inner_text()=='—'
    assert not closing_errors,closing_errors
    assert not closing_external,closing_external
    cp.close()
    print('Closed-station regression passed: cold start, all fuels, bounded batch without chart, known and unknown closing time, previous day, dimmed history and summary, unaffected extrema and best-price comparison, reopening, stale response, recorder failure, no external requests.')
    browser.close()
    print('Browser smoke test passed: local logos, closed status, stable ordering, best price, graph disabled/no chart queries, history switching/cache, editor accordion/add/reorder/detect/optional suggestions/native picker/reset, combined limit switch, permanent graph logo, blue double check, all-fuel view, compact chart heading, aligned summary below graph, custom current-price line color, no visible technical notes, held price and daily limits across missing days, held-value tooltip, centered inset summary, runtime range switching, custom default, range-specific cache, stale response rejection, native more-info event routing and keyboard activation, zero external HTTP requests.')
