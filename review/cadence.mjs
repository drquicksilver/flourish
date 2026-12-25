import { chromium } from 'playwright';
import { serve } from '../tools/serve.js';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.addInitScript(() => localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'i', show: 'flat' })));
  await page.goto(site.url);
  console.log(
    await page.evaluate(async () => {
      const [{ Sheet }, { perform }, { defaults }] = await Promise.all(
        ['sheet', 'performance', 'settings'].map((k) => import('/src/' + k + '.js')),
      );
      const sheet = new Sheet(document.createElement('canvas'), 24000),
        g = sheet.g;
      const out = [];
      for (const hz of [30, 60, 30]) {
        const dry = 1;
        const p = { ...defaults(), dry, soak: 0.25, wet: 1, tempo: 90, flourish: 0, drift: 0 },
          m = perform(p, 'i', 1.6);
        sheet.set(m, p);
        for (const t of [m.dur + 3.9]) {
          for (let j = 1; j / hz < t; j++) sheet.advance(j / hz, 2000);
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
          out.push({ hz, t, W, H, wet, mass, total, bad, error: g.getError() });
        }
      }
      return out;
    }),
  );
} finally {
  await browser.close();
  site.close();
}
