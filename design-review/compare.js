import { serve } from '../tools/serve.js';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { cards } from './cases.js';
import { CARDS } from '../src/state.js';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  const page = await browser.newPage({ viewport: { width: 380, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/fonts\.google/, (r) => r.fulfill({ body: '' }));
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name.startsWith('EXT_color_buffer_') ? null : get.call(this, name);
    };
    if (!localStorage.length) localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'Hi', cam: 'whole' }));
  });
  await page.goto(site.url);
  for (const [id, text, h, base] of [
    ['short', 'Thank you / Jo', 165, cards.pair],
    ['long', 'Thank you / Alexandria', 165, cards.pair],
    ['tall', 'Happy / Birthday / Leo', 532, cards.crest],
    ['name', 'With love / Alexandra', 532, CARDS.folio],
    ['rose', 'Alice', 220, CARDS.jewel],
  ]) {
    await page.evaluate((s) => localStorage.setItem('rhythm-bench-1', JSON.stringify(s)), {
      A: base.set,
      text,
      cam: 'whole',
    });
    await page.reload();
    await page.addStyleTag({ content: '.sheet{height:' + h + 'px!important}' });
    for (const q of base.set.ornament === 'composed' ? [0, 1] : [0]) {
      if (q) await page.locator('#k-quiet').press('End');
      await page.evaluate(() => document.querySelector('#skip').click());
      await page.waitForSelector('#sheets[aria-busy=false]');
      const s = await page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
      assert.equal(s.A.quiet, q);
      assert.equal(s.A.join, false);
      await page.locator('#c0').screenshot({ path: 'design-review/' + id + q + '-compare.png' });
      console.log(id, text, q);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  site.close();
}
