import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';
import assert from 'node:assert/strict';
const site = await serve();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(() => localStorage.setItem('rhythm-bench-1', JSON.stringify({ text: 'To', show: 'flat' })));
  await page.goto(site.url);
  const result = await page.evaluate(async () => {
    const { createFinisher } = await import('/src/finish.js');
    const { fromBench, readPiece } = await import('/src/piece.js');
    document.querySelector('#copy').click();
    await new Promise((resolve, reject) => {
      const wait = () => {
        const label = document.querySelector('#copy').textContent;
        if (label === 'Copied') resolve();
        else if (label.includes('blocked')) reject(Error(label));
        else requestAnimationFrame(wait);
      };
      wait();
    });
    const raw = await navigator.clipboard.readText();
    const bench = JSON.parse(raw);
    const canvas = document.body.appendChild(document.createElement('canvas'));
    const api = createFinisher(canvas);
    const piece = readPiece(JSON.stringify(fromBench(bench, 'A', 'To', 1.4, 'verified-dry-v1')));
    const target = { width: 350, height: 250, cells: 30000 };
    const failures = [];
    for (const phase of ['simulating', 'encoding']) {
      try {
        await api.render(piece, {
          ...target,
          onStatus: (s) => {
            if (s.phase === phase) queueMicrotask(api.cancel);
          },
        });
      } catch (e) {
        failures.push(e.name);
      }
    }
    try {
      await api.render(piece, { ...target, width: 250 });
    } catch (e) {
      failures.push(e.name);
    }
    const phases = new Set();
    const { blob, grid, pigment, time } = await api.render(piece, { ...target, onStatus: (s) => phases.add(s.phase) });
    const image = await createImageBitmap(blob);
    const wet = fromBench({ A: { ...bench.A, wet: 2, soak: 0, dry: 12 } }, 'A', 'To', 5 / 7, 'verified-dry-v1');
    const portrait = await api.render(wet, { ...target, width: 250, height: 350 });
    const extreme = {
      width: portrait.width,
      height: portrait.height,
      pigment: portrait.pigment,
      time: portrait.time,
      bytes: portrait.blob.size,
    };

    return {
      failures,
      extreme,
      phases: [...phases],
      grid,
      pigment,
      time,
      width: image.width,
      height: image.height,
      type: blob.type,
      bytes: blob.size,
    };
  });
  console.log(JSON.stringify(result));
  assert.deepEqual(result.failures, ['AbortError', 'AbortError', 'RangeError']);
  assert.deepEqual(result.phases, ['preparing', 'simulating', 'checking', 'encoding', 'ready']);
  assert.ok(result.pigment > 0 && result.extreme.pigment > 0);
  assert.deepEqual([result.width, result.height, result.type], [350, 250, 'image/png']);
} finally {
  await browser.close();
  site.close();
}
