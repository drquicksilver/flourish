// Exercise Sheet with actual and deliberately lower caps. No renderer stubs.
import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';
import assert from 'node:assert/strict';
const site = await serve();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(() => localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'To', show: 'flat' })));
  await page.goto(site.url);
  console.log(
    await page.evaluate(async () => {
      const { Sheet } = await import('/src/sheet.js');
      const s = (window.study = new Sheet(document.createElement('canvas')));
      const g = s.g;
      if (!s.canSim) throw Error('No simulation');
      window.limit = s.gridLimit;
      return JSON.stringify({
        texture: g.getParameter(g.MAX_TEXTURE_SIZE),
        renderbuffer: g.getParameter(g.MAX_RENDERBUFFER_SIZE),
        viewport: [...g.getParameter(g.MAX_VIEWPORT_DIMS)],
        samples: g.getParameter(g.MAX_SAMPLES),
        limit: s.gridLimit,
      });
    }),
  );
  const long = process.argv.includes('--long');
  for (const [name, text, hand] of long
    ? [
        ['maxTall', Array(30).fill('i').join('/'), 'italic'],
        ['longWide', 'w'.repeat(30), 'italic'],
      ]
    : [
        ['wide', 'wwwmwwwmwwwwww', 'italic'],
        ['tall', Array(14).fill('i').join('/'), 'italic'],
        ['name', "O'Neil / Jules", 'script'],
        ['book', 'With love', 'book'],
      ]) {
    for (const [budget, cap] of long
      ? [[600000, 4096]]
      : [
          [80000, 256],
          [80000, 1024],
          [220000, 1024],
          [220000, 4096],
        ]) {
      const row = await page.evaluate(
        async ({ name, text, hand, budget, cap }) => {
          const { perform } = await import('/src/performance.js');
          const { defaults } = await import('/src/settings.js');
          const p = {
            ...defaults(),
            hand,
            tempo: 90,
            pause: 0,
            air: 5,
            ease: 0.1,
            curve: 0,
            dry: 1,
            dip: 300,
            join: false,
            flourish: 0,
          };
          const m = perform(p, text, 1.4),
            s = window.study;
          s.budget = budget;
          s.gridLimit = Math.min(cap, window.limit);
          s.set(m, p);
          while (s.advance(m.dur + 3, 120) > 0.002);
          const { g, W, H, org, ext } = s;
          const pixels = new Uint8Array(W * H * 4);
          g.bindFramebuffer(g.FRAMEBUFFER, s.T[s.k].f);
          g.readBuffer(g.COLOR_ATTACHMENT1);
          g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, pixels);
          g.readBuffer(g.COLOR_ATTACHMENT0);
          let area = 0,
            hits = 0,
            run = 0,
            worst = 0;
          for (let i = 1; i < pixels.length; i += 4) area += pixels[i] / 255;
          // Probe each deposition triangle fan at its vertex mean. Allow a one-cell fringe.
          for (let i = 0; i < m.verts.length; i += 48) {
            let x = 0,
              y = 0;
            for (let j = i; j < i + 48; j += 4) {
              x += m.verts[j];
              y += m.verts[j + 1];
            }
            const X = Math.floor(((x / 12 - org[0]) * W) / ext[0]),
              Y = Math.floor(((y / 12 - org[1]) * H) / ext[1]);
            let hit = false;
            for (let a = Math.max(0, X - 1); a <= Math.min(W - 1, X + 1); a++)
              for (let b = Math.max(0, Y - 1); b <= Math.min(H - 1, Y + 1); b++)
                if (pixels[(b * W + a) * 4 + 1]) hit = true;
            if (hit) {
              hits++;
              run = 0;
            } else worst = Math.max(worst, ++run);
          }
          return {
            name,
            budget,
            cap,
            W,
            H,
            steps: m.times.length,
            miss: m.times.length - hits,
            worst,
            area: +((area * ext[0] * ext[1]) / W / H).toFixed(2),
            gl: g.getError(),
          };
        },
        { name, text, hand, budget, cap },
      );
      console.log(JSON.stringify(row));
      assert.equal(row.gl, 0);
      assert.ok(row.area > 0 && row.W <= cap && row.H <= cap);
    }
  }
} finally {
  await browser.close();
  site.close();
}
