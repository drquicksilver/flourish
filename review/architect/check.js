import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';
import assert from 'node:assert/strict';
const site = await serve();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(() => {
    if (!localStorage.length)
      localStorage.setItem('rhythm-bench-1', JSON.stringify({ slot: 'B', show: 'flat', text: 'To' }));
  });
  await page.goto(site.url);
  await page.locator('#arrangements button', { hasText: 'A pair of koi' }).click();
  const bench = await page.evaluate(() => localStorage.getItem('rhythm-bench-1'));
  await page.goto(site.url + 'review/architect/index.html');
  await page.fill('#words', 'For O’Neil\nWith love');
  await page.selectOption('#design', 'harvesting');
  await page.click('#vary');
  assert.equal(await page.inputValue('#words'), 'For O’Neil\nWith love');
  await page.selectOption('#design', 'B');
  await page.fill('#words', 'For Ada');
  await page.click('#save');
  const snapshot = () => page.evaluate(() => localStorage.getItem('flourish-study-piece-1'));
  const saved = await snapshot();
  assert.deepEqual(JSON.parse(saved).settings, JSON.parse(bench).B);
  await page.click('#finish');
  await page.fill('#words', 'Happy 30th, Zoë!');
  assert.ok(await page.isDisabled('#save'));
  assert.ok(await page.isDisabled('#download'));
  assert.equal(await snapshot(), saved);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.click('#load');
  assert.equal(await page.inputValue('#words'), 'For Ada');
  assert.equal(await page.evaluate(() => localStorage.getItem('rhythm-bench-1')), bench);
  await page.click('#finish');
  await page.waitForSelector('#download:enabled', { timeout: 600000 });
  console.log(await page.textContent('#status'));
  await page.screenshot({ path: 'review/architect/reopened.png', fullPage: true });
  const file = page.waitForEvent('download');
  await page.click('#download');
  await (await file).saveAs('review/architect/ink.png');
  assert.deepEqual(errors, []);
  console.log('Bench B, variation, invalidation, reopen, bounded ink and PNG passed.');
} finally {
  await browser.close();
  site.close();
}
