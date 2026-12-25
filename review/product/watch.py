from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844))
 p.on('pageerror',lambda e:print(e))
 p.goto('http://127.0.0.1:8000/review/product/index.html',timeout=120000)
 print(p.inner_text('#status'))
 p.click('#watch')
 p.wait_for_timeout(3500)
 print(p.inner_text('#status'))
 p.screenshot(path='watch.png',timeout=120000)
 p.click('#watch',timeout=120000)
 print(p.inner_text('#status'))
