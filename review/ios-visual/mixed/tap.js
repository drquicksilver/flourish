import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
try {
  const p = await browser.newPage({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  await p.goto('http://127.0.0.1:8125/');
  async function test(keys, proof) {
    for (const k of keys.split(' ')) await p.tap('#' + k);
    const src = await p.locator('#proof').evaluate(async (el) => {
      await el.decode();
      return el.getAttribute('src');
    });
    assert.equal(src, proof + '.png');
  }
  await test('target fern cancel', 'A');
  await test('open fern', 'B');
  await p.screenshot({ path: '/tmp/control.png' });
  await test('apply', 'B');
  await test('undo', 'A');
  console.log('Direct hit, named control, cancel, change and undo passed');
} finally {
  await browser.close();
}
