from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844))
 p.route('https://fonts.googleapis.com/**',lambda r:r.abort())
 p.set_default_timeout(120000)
 p.goto('http://127.0.0.1:8000/')
 p.click('#pause')
 print(p.inner_text('#pause'),p.inner_text('#nogl'))
 p.screenshot(path='paused.png')
 p.locator('#cards button').first.click()
 print(p.evaluate("JSON.parse(localStorage['rhythm-bench-1']).text"))
 p.click('#pause')
 p.screenshot(path='christmas.png')
