"""Reproduce invalid paste, correction, rapid edits, undo and cancellation."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=dict(width=390,height=844),permissions=['clipboard-read','clipboard-write'])
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto('http://127.0.0.1:8000/review/product/finish.html')
    p.select_option('#format','small')
    p.fill('#words','')
    p.evaluate("""navigator.clipboard.writeText('For\\nZoë')""")
    p.press('#words','Control+v')
    p.wait_for_selector('#correct:visible')
    assert p.input_value('#words')=='For\nZoë'
    assert p.is_disabled('#finish') and p.is_disabled('#save')
    assert p.locator("#screen").evaluate("c=>!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)")
    p.screenshot(path='correct.png',full_page=True)
    p.click('#correct')
    assert p.locator('#words').evaluate('e=>e.value.slice(e.selectionStart,e.selectionEnd)')=='ë'
    p.keyboard.insert_text('e')
    p.wait_for_selector('#finish:enabled')
    assert p.input_value('#words')=='For\nZoe'
    p.click('#finish')
    p.wait_for_selector('#progress:visible')
    p.evaluate("""()=>{
      const field=document.querySelector('#words');
      for (const name of ['J','Ju','Jun','June']) {
        field.value='For\\n'+name;
        field.dispatchEvent(new Event('input',{bubbles:true}));
        if(!save.disabled || !printCard.disabled || !finish.disabled)throw Error('stale action');
      }
    }""")
    p.click('#harvesting')
    def verify():
        assert p.input_value('#words')=='For\nJune'
        assert p.get_attribute('#proof','aria-label').endswith('For · June')
        assert p.is_disabled('#save') and p.is_disabled('#printCard')
        assert p.is_hidden('#progress')
    verify()
    p.click('#finish')
    p.wait_for_selector('#progress:visible')
    p.click('#finish')
    verify()
    initial=p.inner_text('#status')
    for k in ['vary','mix','back','back']:
        p.click('#'+k)
        verify()
    assert p.inner_text('#status')==initial
    for frame in ['tall','wide']:
        p.select_option('#frame',frame)
        verify()
    assert p.evaluate('document.documentElement.scrollWidth<=390')
    assert not errors,errors
    print('PASS',initial)
