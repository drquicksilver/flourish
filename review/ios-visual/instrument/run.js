import { chromium } from 'playwright';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const { serve } = await import(pathToFileURL(process.argv[2] + '/tools/serve.js'));
const site = await serve(),
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
try {
  const page = await browser.newPage({ viewport: { width: 402, height: 874 } });
  await page.route('**/instrument/*', (r) => r.fulfill({ path: r.request().url().split('/').at(-1) }));
  page.on('pageerror', console.error);
  await page.goto(site.url + 'instrument/index.html');
  await page.waitForFunction(() => window.make);
  let report = {};
  for (let [i, recipe] of Object.entries(JSON.parse(fs.readFileSync('recipes.json')))) {
    const { url, ...data } = await page.evaluate((recipe) => window.make(recipe), recipe);
    fs.writeFileSync('proofs/' + i + '.png', Buffer.from(url.split(',')[1], 'base64'));
    report[i] = data;
  }
  fs.writeFileSync('bounds.json', JSON.stringify(report, null, 1));
} finally {
  await browser.close();
  site.close();
}
