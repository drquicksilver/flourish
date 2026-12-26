import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { serve } from '../../tools/serve.js';
const site = await serve(),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.route('**/src/original-shaders.js', (r) =>
    r.fulfill({ contentType: 'text/javascript', body: execFileSync('git', ['show', '6fcd3ee:src/shaders.js']) }),
  );
  await page.route('**/src/reference.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: execFileSync('git', ['show', '6fcd3ee:src/sheet.js'])
        .toString()
        .replace('./shaders.js', './original-shaders.js'),
    }),
  );
  await page.addInitScript(() => localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'i', show: 'flat' })));
  page.on('console', (msg) => {
    if (msg.text().startsWith('{')) console.log(msg.text());
  });
  // Only this isolated Playwright page receives the proposed optimization.
  const variant = execFileSync('patch', ['-s', '-o', '-', 'src/sheet.js', 'review/lifts/variant.patch']);
  await page.route('**/src/sheet.js', (r) => r.fulfill({ contentType: 'text/javascript', body: variant }));
  await page.goto(site.url);
  await page.evaluate(async (mode) => {
    const [{ Sheet: A }, { Sheet: B }, { perform }, { defaults }] = await Promise.all(
      ['reference', 'sheet', 'performance', 'settings'].map((k) => import('/src/' + k + '.js')),
    );
    const assert = (ok, m) => {
      if (!ok) throw Error(m);
    };
    const log = (o) => console.log(JSON.stringify(o));
    const pair = [A, mode === 'control' ? A : B].map((S) => {
      const c = document.createElement('canvas');
      c.style.cssText = 'position:absolute;left:-800px;width:300px;height:200px';
      document.body.append(c);
      const s = new S(c, 15000),
        g = s.g;
      assert(s.canSim, 'float support');
      if (mode !== 'bench') {
        for (const method of ['scissor', 'blitFramebuffer', 'clear', 'drawArrays']) {
          const f = g[method].bind(g);
          g[method] = (...args) => {
            if (method === 'scissor') s.rect.push(args.join(','));
            if (method === 'blitFramebuffer') s.blits++;
            if (method === 'clear') s.clears++;
            if (method === 'drawArrays' && args[2] > 3 && g.getParameter(g.DRAW_FRAMEBUFFER_BINDING) === s.ms.f)
              s.draws++;
            return f(...args);
          };
        }
      }
      return s;
    });
    const reset = (s) => Object.assign(s, { rect: [], blits: 0, clears: 0, draws: 0 });
    function snapshot(s) {
      const { g, W, H } = s;
      g.bindFramebuffer(g.FRAMEBUFFER, s.T[s.k].f);
      const out = [];
      for (const i of [0, 1, 2]) {
        g.readBuffer(g.COLOR_ATTACHMENT0 + i);
        const a = i === 1 ? new Uint8Array(W * H * 4) : new Float32Array(W * H * 4);
        g.readPixels(0, 0, W, H, g.RGBA, i === 1 ? g.UNSIGNED_BYTE : g.FLOAT, a);
        assert(!g.getError() && a.every((v) => v >= 0 && Number.isFinite(v)), 'invalid cell');
        out.push(a);
      }
      return out;
    }
    for (const [text, options] of mode !== 'bench'
      ? [
          ['Hi', {}],
          ['i i', { ink: 'green', ink2: 'gold', bleed: 0.9 }],
          ['Jo', { hand: 'script', ink: 'navy', ink2: 'claret', blend: 'loaded', dry: 1.5 }],
        ]
      : [
          ['i', {}],
          ['Hi', { dry: 1 }],
        ]) {
      const p = { ...defaults(), tempo: 90, flourish: 0, dry: 1, ...options },
        m = perform(p, text, 1.5);
      if (mode !== 'bench') {
        const times = [0.01, m.dur + 0.1, m.dur + 3.9, m.dur * 0.37, m.dur + 3.9];
        let lifts = 0,
          changes = 0,
          checks = 0;
        for (let j = 1; j < m.times.length; j++) {
          if (m.times[j] - m.times[j - 1] > 0.1) {
            lifts++;
            if (lifts <= 2 || m.slots[j] !== m.slots[j - 1])
              times.push(m.times[j - 1] + 0.06, m.times[j] - 0.001, m.times[j] + 0.04);
          }
          if (m.slots[j] !== m.slots[j - 1]) changes++;
        }
        if (text === 'i i') assert(changes > 0, 'expected second slot');
        const sequence = [
          ...new Set(mode === 'fixed' ? [Math.ceil(m.dur * 30) / 30, Math.ceil((m.dur + 3.9) * 30) / 30] : times),
        ]
          .sort((a, b) => a - b)
          .concat([m.dur * 0.23, m.dur + 3.9]);
        for (const s of pair) {
          reset(s);
          s.set(m, p);
        }
        let coverage;
        for (const time of sequence) {
          const both = pair.map((s) => {
            while (s.draw(time, 'ink', 'whole', false)) {}
            const png = s.cv.toDataURL();
            return { png, buffers: snapshot(s) };
          });
          const diff = both[0].buffers.map((a, i) => {
            let count = 0,
              peak = 0,
              total = 0;
            a.forEach((v, j) => {
              const d = Math.abs(v - both[1].buffers[i][j]);
              if (d) {
                count++;
                peak = Math.max(peak, d);
                total += d;
              }
            });
            return { count, peak, total };
          });
          if (both[0].png !== both[1].png || diff.some((d) => d.count))
            log({ text, time, pngEqual: both[0].png === both[1].png, diff });
          if (mode === 'control' || mode === 'strict')
            assert(both[0].png === both[1].png && diff.every((d) => !d.count), 'readback mismatch');
          coverage = both[0].buffers[1].reduce((n, v, i) => n + Number(i % 4 === 0 && v > 127), 0);
          checks++;
        }
        const [a, b] = pair;
        assert(
          coverage > 0 &&
            a.rect.join('|') === b.rect.join('|') &&
            a.rect.length === a.blits &&
            (mode === 'control' ? b.blits === a.blits : b.blits === b.draws && b.blits < a.blits) &&
            a.clears - b.clears === a.blits - b.blits,
          'work mismatch',
        );
        log({
          text,
          changes,
          lifts,
          checks,
          coverage,
          passes: a.rect.length,
          blits: [a.blits, b.blits],
          clears: [a.clears, b.clears],
          uniqueBounds: new Set(a.rect).size,
        });
      } else {
        for (const budget of [text === 'i' ? 12000 : 48000]) {
          const runs = [[], []];
          for (let i = 0; i < 6; i++)
            for (const k of [i % 2, 1 - (i % 2)]) {
              const s = pair[k],
                g = s.g;
              s.budget = budget;
              s.set(m, p);
              s.grid();
              const sync = () => {
                g.bindFramebuffer(g.FRAMEBUFFER, s.T[s.k].f);
                g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4));
                assert(!g.getError() && !g.isContextLost(), 'read failed');
              };
              sync();
              const start = performance.now();
              s.advance(m.dur + 3.9, 2000);
              sync();
              if (i) runs[k].push(Math.round(performance.now() - start));
            }
          log({
            text,
            budget,
            W: pair[0].W,
            H: pair[0].H,
            runs,
            medians: runs.map((a) => a.slice().sort((x, y) => x - y)[2]),
          });
        }
      }
    }
  }, process.argv[2] || 'check');
} finally {
  await browser.close();
  site.close();
}
