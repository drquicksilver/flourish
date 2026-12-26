import { serve } from '../tools/serve.js';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { CARDS } from '../src/state.js';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  const page = await browser.newPage({ viewport: { width: +process.env.WIDTH || 1150, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/fonts\.google/, (r) => r.fulfill({ body: '' }));
  await page.addInitScript(() => {
    // Exercise Flourish's own flat colour fallback while checking the three buttons.
    const get = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name.startsWith('EXT_color_buffer_') ? null : get.call(this, name);
    };
    localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'Hi' }));
  });
  await page.goto(site.url);
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['orchard', 'marquee', 'fizz']) {
    await page.locator('#cards').getByRole('button', { name: CARDS[name].label, exact: true }).click();
    await page.click('#skip');
    await page.waitForSelector('#sheets[aria-busy=false]');
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
    assert.equal(s.A.ornament, name);
    assert.equal(s.A.join, false);
    assert.equal(await page.inputValue('#scrub'), '1000');
    await page
      .locator('#c0')
      .screenshot({ path: 'design-review/' + name + (process.env.WIDTH ? '-phone.png' : '-fallback.png') });
    console.log(name, 'OK');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  site.close();
}
