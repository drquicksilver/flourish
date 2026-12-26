import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';
import { writeFileSync } from 'node:fs';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.addInitScript(() => localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'i', show: 'flat' })));
  await page.goto(site.url);
  await page.exposeFunction('savePNG', (name, url) =>
    writeFileSync('review/finish/' + name + '.png', Buffer.from(url.split(',')[1], 'base64')),
  );
  page.on('console', (m) => {
    if (m.text().startsWith('{')) console.log(m.text());
  });
  for (const name of process.argv.slice(2))
    await page.evaluate(async (name) => {
      const [{ Sheet }, { perform }, { defaults }, { schedule, advanceTo, evaporate }] = await Promise.all(
        ['/src/sheet.js', '/src/performance.js', '/src/settings.js', '/review/finish/policy.js'].map((k) => import(k)),
      );
      const complex = name.includes('jo'),
        extreme = name.includes('wet'),
        repeat = name.includes('repeat');
      const cv = document.createElement('canvas');
      cv.style.cssText = 'position:absolute;left:-4000px;width:900px;height:600px;max-width:none';
      document.body.append(cv);
      const p = {
        ...defaults(),
        lines: 0,
        tempo: 90,
        pause: 0.02,
        air: 3,
        ink: 'navy',
        ...(complex ? { hand: 'script', ornament: 'composed', plan: 'sprout', lavish: 0.3 } : { flourish: 0 }),
        ...(extreme ? { dry: 12, wet: 2, soak: 0 } : {}),
      };
      const m = perform(p, complex ? 'Jo' : 'Hi', 1.5),
        s = new Sheet(cv, complex ? 90000 : 38000),
        g = s.g;
      s.set(m, p);
      const { end, stop } = schedule(m, p);
      let passes = 0,
        area = 0,
        scissor = g.scissor.bind(g);
      g.scissor = (x, y, w, h) => {
        passes++;
        area += w * h;
        scissor(x, y, w, h);
      };
      const check = (v) => {
        if (!v || g.getError() || g.isContextLost()) throw Error('Invalid render ' + name);
      };
      function read(i = 0) {
        g.bindFramebuffer(g.FRAMEBUFFER, s.T[s.k].f);
        g.readBuffer(g.COLOR_ATTACHMENT0 + i);
        const a = new Float32Array(s.W * s.H * 4);
        g.readPixels(0, 0, s.W, s.H, g.RGBA, g.FLOAT, a);
        check(a.every((v) => Number.isFinite(v) && v >= 0));
        return a;
      }
      function stats(a) {
        let water = 0,
          pigment = 0,
          peak = 0;
        for (let i = 0; i < a.length; i += 4) {
          water += a[i] + a[i + 2];
          pigment += a[i + 1] + a[i + 3];
          peak = Math.max(peak, a[i] + a[i + 2]);
        }
        return { water, pigment, peak };
      }
      function log(row) {
        console.log(JSON.stringify({ name, ...row }));
      }
      async function advance(t, label) {
        const start = performance.now();
        while (!advanceTo(s, t, repeat ? 7 : 24)) await new Promise((r) => setTimeout(r, 0));
        const a = read();
        log({ label, t, passes, area, ms: Math.round(performance.now() - start), ...stats(a) });
        return a;
      }
      async function capture(label, t) {
        const start = performance.now();
        check(!s.draw(t / 30, 'ink', 'whole', false));
        const url = cv.toDataURL();
        log({ label, w: cv.width, h: cv.height, ms: Math.round(performance.now() - start) });
        await window.savePNG(name + '-' + label, url);
      }
      await advance(end, 'written');
      log({ grid: [s.W, s.H], steps: m.times.length });
      const a = await advance(stop, 'hold'),
        slots = read(2);
      await capture('play', stop);
      evaporate(s);
      const b = read(),
        inks = read(2);
      check(b.every((v, i) => v === (i % 2 ? a[i] : 0)) && inks.every((v, i) => v === slots[i]));
      log({ label: 'projection', ...stats(b) });
      await capture('dry', stop);
      if (!repeat) {
        cv.style.width = '1800px';
        cv.style.height = '1200px';
        await capture('print', stop);
        if (extreme) {
          g.bindFramebuffer(g.FRAMEBUFFER, null);
          g.bindTexture(g.TEXTURE_2D, s.T[s.k].t);
          g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, s.W, s.H, g.RGBA, g.FLOAT, a);
          check(read().every((v, i) => v === a[i]));
          cv.style.width = '900px';
          cv.style.height = '600px';
          const later = end + Math.ceil(30 * (2.4 * p.dry + 1));
          await advance(later, 'aged');
          await capture('aged', later);
        }
      }
      cv.remove();
      g.getExtension('WEBGL_lose_context')?.loseContext();
    }, name);
} finally {
  await browser.close();
  site.close();
}
