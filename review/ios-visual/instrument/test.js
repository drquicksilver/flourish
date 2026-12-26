import fs from 'node:fs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
try {
  const p = await b.newPage({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  p.on('pageerror', console.error);
  await p.goto('http://127.0.0.1:8042/');
  await p.waitForFunction(() => window.readState);
  const click = (sel) => p.locator(sel).tap(),
    tab = (i) => click('[data-tab="' + i + '"]'),
    shot = (path) => p.screenshot({ path: path + '.png' }),
    state = () => p.evaluate(() => readState());
  await shot('Layout');
  await click('#pin');
  await tab(1);
  await click('#pin');
  await tab(2);
  await click('[data-k=colour][data-i="1"]');
  await shot('Ink');
  await tab(3);
  await p.selectOption('#site', 'Border');
  await shot('Ornament');
  await tab(4);
  const prior = await state();
  await click('#vary');
  let after = await state();
  for (let k of ['name', 'flow', 'align', 'focus', 'lead', 'hand', 'space']) assert.equal(prior[k], after[k]);
  assert.notEqual(prior.colour, after.colour);
  assert.notEqual(prior.site, after.site);
  await shot('Vary');
  await click('#undo');
  assert.deepEqual(await state(), prior);
  await click('#reset');
  await p.selectOption('#recipient', 'Alexandria');
  assert.match(await p.innerText('#status'), /Small/);
  await p.setViewportSize({ width: 320, height: 568 });
  for (let i = 0; i < 5; i++) {
    await tab(i);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 320));
  }
  await click('summary');
  for (let j = 1; j <= 25; j++) {
    const id = String(j).padStart(2, '0');
    await p.getByRole('button', { name: id, exact: true }).tap();
    const data = await p.evaluate(() => document.querySelector('canvas').toDataURL());
    assert.equal(data.split(',')[1] === fs.readFileSync('proofs/' + id + '.png', 'base64'), true, id);
  }
  console.log('25 matching canvas PNGs via the user-facing example buttons');
  console.log('Passed pin, variation, undo, recipient warning, compact width');
} finally {
  await b.close();
}
