// Writes a word on each paper with the real ink simulation and saves pictures, for judging papers by eye.
//   node tools/paper-sheet.js out/                          every paper
//   node tools/paper-sheet.js out/ '{"wet":1.4}' kozo xuan   some of them, with other settings
// Settings can also hold "text", and "close" to add a closer view that many nib widths across, centred on "x" and "y".
// "inks" is a list of inks to show it in, each as a picture of its own.
// Needs a browser: see test/browser/page.test.js.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { PAPERS } from '../src/settings.js';
import { serve } from './serve.js';

const [out = 'papers', changes = '{}', ...only] = process.argv.slice(2),
  {
    text = 'ink',
    inks = [],
    close = 0,
    x = 0,
    y = 0,
    width = 900,
    height = 520,
    budget = 5e5,
    ...settings
  } = JSON.parse(changes);
mkdirSync(out, { recursive: true });
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }),
  page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
page.on('pageerror', (e) => console.error(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
// an empty page on the same site, so nothing else is drawing
await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><div></div>' }));
await page.goto(new URL('/blank', site.url).href);
for (const paper of only.length ? only : Object.keys(PAPERS)) {
  const views = await page.evaluate(
    async ({ paper, text, inks, close, x, y, width, height, budget, settings }) => {
      const [{ Sheet }, { perform }, { defaults, PAPERS }] = await Promise.all(
        ['sheet', 'performance', 'settings'].map((name) => import(`/src/${name}.js`)),
      );
      const p = { ...defaults(), lines: 0, flourish: 0, paper, ...PAPERS[paper].feel, ...settings },
        m = perform(p, text, width / height),
        canvas = document.createElement('canvas');
      canvas.style.cssText = `display:block;width:${width}px;height:${height}px`;
      document.querySelector('div').replaceChildren(canvas);
      const sheet = new Sheet(canvas, budget),
        t = m.dur + p.dry * 2.4 + 1;
      sheet.set(m, p);
      while (sheet.advance(t, 60) > 0.002);
      const look = () => {
        sheet.draw(sheet.simT, 'ink', 'whole', false);
        return canvas.toDataURL();
      };
      // the colour of the ink makes no difference to how it runs, so one drying will do for them all
      const views = {},
        all = (view) => {
          for (const ink of inks.length ? inks : [p.ink]) {
            p.ink = ink;
            views[[inks.length && ink, view].filter(Boolean).join('-')] = look();
          }
        };
      all('');
      if (close) {
        // look closer by narrowing what the camera is told is there
        const h = (close * height) / width;
        Object.assign(m, { x0: x - close / 2, x1: x + close / 2, y0: y - h / 2, y1: y + h / 2 });
        all('close');
      }
      return views;
    },
    { paper, text, inks, close, x, y, width, height, budget, settings },
  );
  for (const [view, url] of Object.entries(views)) {
    const file = `${out}/${paper}${view && `-${view}`}.png`;
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file);
  }
}
await browser.close();
site.close();
