"""Compare first-view access and prove that gallery actions preserve the live draft."""
from playwright.sync_api import sync_playwright

url='http://127.0.0.1:8000/review/product/finish.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
    for width,height in [(390,844),(1366,768)]:
        p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        p.set_default_timeout(90000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        p.wait_for_selector('#finish:enabled')
        p.screenshot(path=f'editor{width}.png')
        print(width, p.evaluate("""()=>[words,finish].map(el=>Math.ceil(el.getBoundingClientRect().bottom))"""))
        assert not p.locator('#examples img').count()
        p.goto(url+'?gallery')
        p.wait_for_selector('dialog[open]')
        p.evaluate("Promise.all(Array.from(document.images,i=>i.decode()))")
        assert p.locator('#examples img').count()==3
        p.screenshot(path=f'gallery{width}.png')
        p.locator('#examples button').last.click()
        assert p.input_value('#words')=='For\nAlice'
        p.fill('#words','For\nJune')
        p.select_option('#frame','tall')
        p.click('#browse')
        p.locator('#examples button').nth(1).click()
        assert p.input_value('#words')=='For\nJune'
        assert p.input_value('#frame')=='tall'
        assert p.get_attribute('#stillness','aria-pressed')=='true'
        p.click('#back')
        assert p.get_attribute('#harvesting','aria-pressed')=='true'
        assert p.input_value('#words')=='For\nJune'
        assert p.evaluate('proof.width===1500 && proof.height===2100')
        p.select_option('#frame','wide')
        assert p.evaluate('proof.width===2100 && proof.height===1500')
        p.click('#browse')
        p.keyboard.press('Escape')
        assert p.is_hidden('#gallery') and not errors,errors
        p.close()
    print('PASS')
