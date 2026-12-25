from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 for w,h in [(1366,768),(390,844)]:
  p=b.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
  p.on('pageerror',lambda e:print(e))
  p.add_init_script("""const ext=WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension=function(k){return k.includes('color_buffer')?null:ext.call(this,k)}""")
  p.route('https://fonts.googleapis.com/**',lambda r:r.abort())

  p.goto('http://127.0.0.1:8000/review/product/index.html')
  p.wait_for_selector('#save:enabled',timeout=90000)
  def snap(name):p.screenshot(path=f'{name}{w}.png')
  snap('gift')
  p.fill('#words','For\nJune')
  p.click('#stillness')
  snap('koi')
  p.click('#mix')
  p.click('#back')
  assert p.input_value('#words')=='For\nJune'
  assert p.get_attribute('#stillness','aria-pressed')=='true'
  p.fill('#words','Happy 30th, Zoë!')
  p.wait_for_selector('#warning:visible')
  assert p.is_disabled('#save')
  snap('guard')
  p.fill('#words','With love')
  p.click('#harvesting')
  p.click('#vary')
  with p.expect_download() as dl:p.click('#save')
  dl.value.save_as(f'card{w}.png')
  p.emulate_media(media='print')
  assert not p.is_visible('section')
  p.pdf(path=f'/tmp/proof{w}.pdf')
  print(w,'OK')
  p.close()
