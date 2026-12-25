import { chromium } from 'playwright';
import { serve } from '../tools/serve.js';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  for (const complex of [true, false]) {
    const page = await browser.newPage({
      viewport: complex ? { width: 1600, height: 1000 } : { width: 390, height: 780 },
      deviceScaleFactor: complex ? 2 : 1,
    });
    await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await page.addInitScript(
      (s) => {
        localStorage.setItem('rhythm-bench-1', JSON.stringify(s));
        window.stats = { passes: 0, area: 0 };
        const gl = WebGL2RenderingContext.prototype,
          old = gl.scissor;
        gl.scissor = function (...args) {
          stats.passes++;
          stats.area += args[2] * args[3];
          return old.apply(this, args);
        };
      },
      complex
        ? {
            text: 'Happy / Birthday',
            show: 'flat',
            cam: 'whole',
            A: { hand: 'script', ornament: 'composed', flourish: 0.8, lines: 0 },
          }
        : { text: 'Hi', show: 'ink', cam: 'whole', A: { tempo: 90, dry: 1, bleed: 1, flourish: 0 } },
    );
    page.on('pageerror', console.error);
    await page.goto(site.url);
    await page.locator('#skip').evaluate((b) => b.click());
    await page.waitForSelector('#sheets[aria-busy=false]', { timeout: 300000 });
    await page.locator('#c0').screenshot({ path: complex ? 'large.png' : 'mobile.png' });
    console.log(
      await page.evaluate(() => [
        c0.width,
        c0.height,
        stats,
        c0.getContext('webgl2').getError(),
        JSON.parse(localStorage.getItem('rhythm-bench-1')).show,
      ]),
    );
    if (!complex)
      console.log(
        await page.evaluate(async () => {
          const [{ Sheet }, { perform }, { defaults }] = await Promise.all(
            ['sheet', 'performance', 'settings'].map((k) => import('/src/' + k + '.js')),
          );
          const sheet = new Sheet(document.createElement('canvas'), 24000),
            g = sheet.g;
          const out = [];
          for (const dry of [1, 12]) {
            const p = { ...defaults(), dry, soak: 0, wet: 2, tempo: 90, flourish: 0, drift: 0 },
              m = perform(p, 'i', 1.6);
            sheet.set(m, p);
            for (const t of [m.dur, m.dur + Math.min(9, 2.5 + 1.4 * dry)]) {
              sheet.advance(t, 2000);
              const { W, H } = sheet,
                data = new Float32Array(W * H * 4);
              g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
              let wet = 0,
                mass = 0,
                bad = 0,
                total = 0;
              for (const buf of [g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT2]) {
                g.readBuffer(buf);
                g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, data);
                for (let i = 0; i < data.length; i += 4) {
                  for (let j = i; j < i + 4; j++) if (!Number.isFinite(data[j]) || data[j] < 0) bad++;
                  if (buf === g.COLOR_ATTACHMENT0) {
                    wet += data[i] + data[i + 2];
                    mass += data[i + 1] + data[i + 3];
                  } else total += data[i] + data[i + 1] + data[i + 2] + data[i + 3];
                }
              }
              out.push({ dry, t, W, H, wet, mass, total, bad, error: g.getError() });
            }
          }
          return out;
        }),
      );
    await page.close();
  }
} finally {
  await browser.close();
  site.close();
}
