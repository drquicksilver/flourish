import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.addInitScript(() => localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'i', show: 'flat' })));
  await page.goto(site.url);
  for (const name of process.argv.slice(2)) {
    const { url, ...result } = await page.evaluate(async (name) => {
      const [{ finish }, { perform }, { defaults }] = await Promise.all(
        ['/review/finish/final.js', '/src/performance.js', '/src/settings.js'].map((k) => import(k)),
      );
      const complex = name.includes('jo');
      const p = {
        ...defaults(),
        tempo: 90,
        pause: 0.02,
        air: 3,
        ink: 'navy',
        ...(complex
          ? { hand: 'script', ornament: 'composed', plan: 'sprout', lavish: 0.3 }
          : { flourish: 0, dry: 12, wet: 2, soak: 0 }),
      };
      const m = perform(p, complex ? 'Jo' : 'Hi', 1.5);
      const start = performance.now();
      const { png, ...data } = await finish(m, p, {
        budget: complex ? 360000 : 38000,
        batch: 17,
        ...(complex ? {} : { width: 900, height: 600 }),
      });
      const ms = Math.round(performance.now() - start);
      const img = await createImageBitmap(png);
      const url = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(png);
      });
      return { ...data, ms, w: img.width, h: img.height, url };
    }, name);
    console.log(JSON.stringify({ name, ...result }));
    assert.equal(result.w, name.includes('jo') ? 1800 : 900);
    assert.equal(result.h, name.includes('jo') ? 1200 : 600);
    writeFileSync('review/finish/' + name + '.png', Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
  site.close();
}
