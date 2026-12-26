"""Run with npm start active. The test extracts the preview for comparison only."""
from pathlib import Path
from time import monotonic
import json
import struct
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:8000/review/product/finish.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
                                 args=['--enable-unsafe-swiftshader'])
    errors, evidence = [], []
    page = browser.new_page(viewport=dict(width=390, height=844),
                            device_scale_factor=2, reduced_motion='reduce')
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: evidence.append(json.loads(m.text))
            if m.type == 'info' and m.text.startswith('{') else None)
    page.goto(url)
    page.fill('#words', 'Happy 30th, Zoë!')
    page.wait_for_selector('#warning:visible')
    assert 'ë' in page.inner_text('#warning')
    assert all(page.is_disabled('#' + i) for i in ['save', 'finish', 'printCard'])
    page.screenshot(path='unsupported.png')
    page.fill('#words', 'For\nJune')
    for design in ['stillness', 'graceful', 'mix', 'back', 'harvesting']:
        page.click('#' + design)
        assert page.input_value('#words') == 'For\nJune'
        assert page.get_attribute('#proof','aria-label').endswith('For · June')
        assert page.is_disabled('#save')
    page.click('#finish')
    page.wait_for_selector('#progress:visible')
    page.click('#finish')
    assert page.is_disabled('#save')
    assert 'Instant layout proof' in page.inner_text('#status')
    assert page.evaluate('document.documentElement.scrollWidth<=390')
    with page.expect_download() as before:
        page.locator('#proof').evaluate("""c=>{
            const a=document.createElement('a');
            a.href=c.toDataURL();a.download='layout.png';a.click()
        }""")
    before.value.save_as('layout.png')
    page.click('#finish')
    start = monotonic()
    while page.is_disabled('#save'):
        elapsed = monotonic() - start
        print(round(elapsed), page.inner_text('#status'),
              round(page.locator('#progress').evaluate('e=>100*e.value')))
        assert elapsed < 1200 and not errors and not page.is_disabled('#finish'), (errors,evidence)
        page.wait_for_timeout(5000)
    assert evidence[0]['water'] == 0 and evidence[0]['pigment'] > 0
    assert abs(evidence[1]['end']-evidence[1]['time']) < .002
    print(evidence)
    with page.expect_download() as dl:
        page.click('#save')
    dl.value.save_as('June.png')
    after = Path('June.png').read_bytes()
    assert struct.unpack('>II', after[16:24]) == (2100,1500)
    assert after != Path('layout.png').read_bytes()
    page.screenshot(path='ready.png')
    page.set_viewport_size(dict(width=1366,height=768))
    assert page.locator('#proof').evaluate('c=>c.width===2100 && c.height===1500')
    page.screenshot(path='desktop.png')
    page.emulate_media(media='print')
    page.pdf(path='/tmp/june.pdf')
    page.emulate_media(media='screen')
    page.fill('#words','For\nMay')
    assert page.is_disabled('#save') and page.is_disabled('#printCard')
    assert not errors, errors
    print('PASS')
