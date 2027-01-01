#!/usr/bin/env python3
"""Offline Chromium checks for independent manual/automatic appearance selection."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
output = root / 'docs' / 'screenshots'
output.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':1060,'height':750}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http://**/*',lambda route:route.abort())
    page.route('https://**/*',lambda route:route.abort())
    page.set_content('''
    <style>body{margin:28px;display:flex;gap:40px;align-items:flex-start;background:#251139;color:#eee;font:14px Arial,sans-serif;--primary-text-color:#eee;--secondary-text-color:#bbb;--primary-color:#a6d8ff;--divider-color:#ffffff30;--secondary-background-color:#292334;--card-background-color:#22172c;}#panel{width:430px}#config{width:490px}</style>
    <div id="panel"></div><div id="config"></div>''')
    page.add_script_tag(path=str(root / 'fuel-price-monitor-card.js'))
    page.evaluate('''() => {
      window.hass={language:'de',locale:{language:'de'},themes:{darkMode:true},config:{time_zone:'Europe/Berlin'},states:{'sensor.jet':{state:'1.759',attributes:{friendly_name:'JET E10',unit_of_measurement:'EUR'}}}};
      window.config={type:'custom:fuel-price-monitor-card',title:'Kraftstoffpreise',show_graph:false,show_status:false,background_opacity:0,show_border:true,border_width:1,show_shadow:true,stations:[{id:'jet',name:'JET',prices:[{fuel:'E10',entity:'sensor.jet'}]}]};
      window.card=document.createElement('fuel-price-monitor-card');card.setConfig(config);card.hass=hass;document.querySelector('#panel').append(card);
      window.editor=document.createElement('fuel-price-monitor-card-editor');editor.setConfig(config);editor.hass=hass;editor.addEventListener('config-changed',e=>{window.updated=e.detail.config});document.querySelector('#config').append(editor);
    }''')
    # The default must keep existing custom dashboard variables exactly.
    assert page.evaluate('card.shadowRoot.querySelector("ha-card").className') == ''
    assert page.evaluate('card._config.theme_mode') == 'auto'
    card = page.locator('fuel-price-monitor-card ha-card')
    baseline = card.evaluate('x=>({bg:getComputedStyle(x).backgroundColor,border:getComputedStyle(x).borderWidth,shadow:getComputedStyle(x).boxShadow})')
    assert baseline['bg'] == 'rgba(0, 0, 0, 0)', baseline
    page.locator('fuel-price-monitor-card-editor details[data-section="design"] > summary').click()
    field=page.locator('fuel-price-monitor-card-editor label.field').filter(has_text='Darstellungsmodus').locator('select')
    assert field.count()==1
    assert field.locator('option').all_text_contents()==['Automatisch','Hell','Dunkel']
    field.select_option('light')
    assert page.evaluate('updated.theme_mode') == 'light'
    page.evaluate('card.setConfig(updated)')
    assert card.get_attribute('class') == 'fuel-light'
    light_color=card.evaluate('x=>getComputedStyle(x).color')
    assert light_color=='rgb(35, 49, 59)',light_color
    assert card.evaluate('x=>getComputedStyle(x).backgroundColor')==baseline['bg']
    assert card.evaluate('x=>getComputedStyle(x).borderWidth')==baseline['border']
    assert card.evaluate('x=>getComputedStyle(x).boxShadow')==baseline['shadow']
    page.evaluate("""() => {let s=document.body.style;s.background='#f1f3f5';s.color='#23313b';s.setProperty('--primary-text-color','#23313b');s.setProperty('--secondary-text-color','#64727e');s.setProperty('--divider-color','#30435433');s.setProperty('--primary-color','#2079b7');s.setProperty('--secondary-background-color','#e5ebf1');s.setProperty('--card-background-color','#ffffff');}""")
    page.locator('fuel-price-monitor-card').screenshot(path=str(output/'v0.2.5-light.png'))
    page.locator('fuel-price-monitor-card-editor details[data-section=\"design\"]').screenshot(path=str(output/'v0.2.5-theme-dropdown.png'))
    field=page.locator('fuel-price-monitor-card-editor label.field').filter(has_text='Darstellungsmodus').locator('select')
    field.select_option('dark')
    assert page.evaluate('updated.theme_mode') == 'dark'
    page.evaluate('card.setConfig(updated)')
    assert card.get_attribute('class') == 'fuel-dark'
    dark_color=card.evaluate('x=>getComputedStyle(x).color')
    assert dark_color=='rgb(240, 242, 244)',dark_color
    assert card.evaluate('x=>getComputedStyle(x).backgroundColor')==baseline['bg']
    assert card.evaluate('x=>getComputedStyle(x).borderWidth')==baseline['border']
    assert card.evaluate('x=>getComputedStyle(x).boxShadow')==baseline['shadow']
    page.evaluate("""() => {let s=document.body.style;s.background='#251139';s.color='#eee';s.setProperty('--primary-text-color','#eee');s.setProperty('--secondary-text-color','#bbb');s.setProperty('--divider-color','#ffffff30');s.setProperty('--primary-color','#a6d8ff');s.setProperty('--secondary-background-color','#292334');s.setProperty('--card-background-color','#22172c');}""")
    page.locator('fuel-price-monitor-card').screenshot(path=str(output/'v0.2.5-dark.png'))
    field=page.locator('fuel-price-monitor-card-editor label.field').filter(has_text='Darstellungsmodus').locator('select')
    field.select_option('auto')
    page.evaluate('card.setConfig(updated)')
    assert card.get_attribute('class') == ''
    assert page.evaluate('card._makeFingerprint()') != ''
    previous=page.evaluate('card._fingerprint')
    page.evaluate('hass.themes.darkMode=false;card.hass=hass')
    assert page.evaluate('card._fingerprint') != previous
    assert page.evaluate('card._config.stations[0].prices[0].entity')=='sensor.jet'
    assert page.evaluate('editor.shadowRoot.querySelector(".editor-title .version").textContent').strip()=='v0.2.5'
    assert not errors,errors
    print('Theme browser checks passed: Auto/Light/Dark editor dropdown, runtime switch, unchanged transparency/border/shadow, HA darkMode fingerprint, preserved station config; no JavaScript errors.')
    browser.close()
