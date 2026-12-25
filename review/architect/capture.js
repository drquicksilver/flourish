import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';
const site = await serve();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 730 } });
  page.on('pageerror', console.error);
  page.on('console', (m) => {
    if (m.text().includes('INVALID')) console.log(m.text());
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(() =>
    localStorage.setItem(
      'rhythm-bench-1',
      JSON.stringify({
        text: 'wwwwwwwwwwwwww',
        cam: 'whole',
        A: { dry: 1, tempo: 90, pause: 0, curve: 0, ease: 0.1, dip: 300, air: 5, join: false, flourish: 0 },
      }),
    ),
  );
  if (process.argv.includes('--baseline')) {
    const body = execFileSync('git', ['show', 'ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50:src/sheet.js']);
    await page.route('**/src/sheet.js', (r) => r.fulfill({ contentType: 'text/javascript', body }));
  }
  await page.goto(site.url);
  await page.locator('#skip').click();
  await page.waitForSelector('#sheets[aria-busy=false]', { timeout: 900000 });
  await page.locator('#c0').screenshot({ path: process.argv[2], timeout: 120000 });
} finally {
  await browser.close();
  site.close();
}
