"""Exercise the full small portrait download on a narrow Chromium viewport."""
from playwright.sync_api import sync_playwright
import json
from pathlib import Path
from struct import unpack

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--enable-unsafe-swiftshader'])
    p = b.new_page(viewport=dict(width=320,height=740), reduced_motion='reduce')
    p.set_default_timeout(120000)
    evidence,errors=[],[]
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: evidence.append(json.loads(m.text)) if m.type=='info' and m.text.startswith('{') else None)
    p.goto('http://127.0.0.1:8000/review/product/finish.html')
    p.select_option('#format','small')
    p.select_option('#frame','tall')
    p.fill('#words','For\nJune')
    p.click('#harvesting')
    assert p.evaluate('document.documentElement.scrollWidth<=320')
    p.screenshot(path='portrait-layout.png',full_page=True)
    p.click('#finish')
    p.wait_for_selector('#progress:visible')
    assert p.locator('#finish').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight')
    p.screenshot(path='progress.png',full_page=True)
    p.wait_for_selector('#save:enabled',timeout=300000)
    print(evidence)
    assert evidence[0]['water']==0 and evidence[0]['pigment']>0
    assert p.is_disabled('#printCard')
    assert p.locator('#save').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight')
    with p.expect_download() as d:
        p.click('#save')
    d.value.save_as('portrait.png')
    assert unpack('>II',Path('portrait.png').read_bytes()[16:24])==(350,490)
    p.screenshot(path='portrait-ready.png',full_page=True)
    p.select_option('#frame','wide')
    assert p.is_disabled('#save') and p.input_value('#words')=='For\nJune'
    assert not errors,errors
    print('PASS')
