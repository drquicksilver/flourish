import { serve } from '../tools/serve.js';
import { chromium } from 'playwright';
import { CARDS } from '../src/state.js';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
import { cards } from './cases.js';
cards.leo = { text: 'Happy / Birthday / Leo', set: { ...cards.crest.set, quiet: 1, dip: 300 } };
const [show, ...names] = process.argv.slice(2);
try {
  for (const name of names) {
    const { text, set } = cards[name] || CARDS[name];
    if (process.env.TEMPO) set.tempo = Number(process.env.TEMPO);
    const page = await browser.newPage({
      viewport: { width: +process.env.WIDTH || 1150, height: 900 },
      deviceScaleFactor: +process.env.DPR || 1,
    });
    page.on('pageerror', console.error);
    await page.route(/fonts\.google/, (r) => r.fulfill({ body: '' }));
    await page.addInitScript((s) => localStorage.setItem('rhythm-bench-1', JSON.stringify(s)), {
      show,
      cam: 'whole',
      text,
      A: { ...set, ...(process.env.FAST ? { tempo: 90, dry: 1, air: 5, pause: 0 } : {}) },
    });
    if (process.env.GRID)
      await page.route('**/src/app.js', async (r) => {
        const response = await r.fetch();
        await r.fulfill({
          response,
          body: (await response.text()).replace('let quality = 1;', 'let quality = ' + Number(process.env.GRID) + ';'),
        });
      });
    // Local diagnostic only. Keep app source and normal live playback unchanged.
    if (process.env.NO_OVERLAP)
      await page.route('**/src/sheet.js', async (r) => {
        const response = await r.fetch(),
          source = await response.text();
        if (!source.includes('n0 - nb < 3')) throw new Error('overlap expression changed');
        await r.fulfill({ response, body: source.replace('n0 - nb < 3', 'n0 - nb < 0') });
      });
    await page.goto(site.url);
    if (process.env.HEIGHT)
      await page.addStyleTag({ content: '.sheet{height:' + Number(process.env.HEIGHT) + 'px!important}' });
    await page.click('#skip');
    await page.waitForSelector('#sheets[aria-busy=false]', { timeout: 900000 });
    console.log(name, await page.locator('#nogl').innerText(), await page.locator('#c0').boundingBox(), new Date());
    await page
      .locator('#c0')
      .screenshot({
        path:
          'design-review/' +
          name +
          (process.env.NO_OVERLAP ? '-single' : process.env.TEMPO ? '-slow' : '') +
          '-' +
          show +
          '.png',
      });
    await page.close();
  }
} finally {
  await browser.close();
  site.close();
}
