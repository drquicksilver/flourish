from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=1366, height=768))
    page.add_init_script("""const ext=WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension=function(k){
      return k.includes('color_buffer')?null:ext.call(this,k)
    }""")
    page.goto('http://127.0.0.1:8000/review/product/finish.html')
    assert 'Layout only' in page.inner_text('#status')
    for text in ['','A'*61, 'Zoë', 'For / You', 'A\n\nB']:
        page.fill('#words',text)
        page.wait_for_timeout(500)
        assert page.get_attribute('#words','aria-invalid')=='true'
    page.fill('#words','For\nO’Neill')
    page.click('#stillness')
    assert page.input_value('#words')=='For\nO’Neill'
    assert page.get_attribute('#proof','aria-label').endswith("For · O'Neill")
    assert all(page.is_disabled('#'+k) for k in ['save','printCard','finish'])
    page.emulate_media(media='print')
    assert not page.is_visible('#proof')
    print('PASS')
