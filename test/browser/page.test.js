// The parts that need a browser: the page's wiring and the ink simulation on a real WebGL context.
//   npx playwright install chromium    once
//   CHROME_PATH=/usr/bin/google-chrome to use a browser you already have
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, afterEach, before, test } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../../tools/serve.js';

let site, browser;
before(async () => {
  site = await serve();
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
});
// a page left open goes on simulating its ink, and slows down every test after it
afterEach(async () => {
  for (const context of browser.contexts()) await context.close();
});
after(async () => {
  await browser?.close();
  site?.close();
});

// opens the page and collects anything that goes wrong on it
async function open(saved, setup) {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  if (saved)
    await page.addInitScript((s) => {
      if (!localStorage.length) localStorage.setItem('rhythm-bench-1', JSON.stringify(s));
    }, saved);
  if (setup) await page.addInitScript(setup);
  await page.goto(site.url);
  return { page, errors };
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
// without a graphics card the ink can take minutes
const settled = (page) => page.waitForSelector('#sheets[aria-busy=false]', { timeout: 300_000 });

test('the page writes, skips to the end and remembers what was typed', { timeout: 180_000 }, async () => {
  const { page, errors } = await open({ text: 'minimum', show: 'flat' });
  await page.waitForFunction(() => document.getElementById('scrub').value > 5);
  await page.fill('#own', 'Kate');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('rhythm-bench-1')).text === 'Kate');
  await button(page, 'Skip to the end').click();
  assert.equal(await page.inputValue('#scrub'), '1000');
  assert.ok(await page.isDisabled('#skip'));
  await page.reload();
  assert.equal(await page.inputValue('#own'), 'Kate');
  assert.deepEqual(errors, []);
});

test('every mode, view, ink and paper can be chosen', { timeout: 300_000 }, async () => {
  const { page, errors } = await open({ text: 'To' });
  for (const row of [
    'shows',
    'arrangements',
    'geometry',
    'creatures',
    'inks',
    'inks2',
    'inks3',
    'blends',
    'knots',
    'papers',
    'swashes',
    'views',
  ]) {
    // the styles of knot are only offered once knots are chosen
    if (row === 'knots') await page.selectOption('#ornaments select', 'knots');
    const ids = await page.$$eval(`#${row} button`, (all) => all.map((b) => b.id));
    assert.ok(ids.length >= 3, row);
    for (const id of ids) {
      await page.click(`#${id}`);
      assert.equal(await page.getAttribute(`#${id}`, 'aria-pressed'), 'true', id);
    }
  }
  await page.click('#g0');
  assert.match(await page.textContent('#say'), /of 1 so far/);
  assert.deepEqual(errors, []);
});

test('changing the first ink leaves the ornaments in their own colours', { timeout: 120_000 }, async () => {
  // without float textures the page paints plain ink colours, which is quick and shows the same thing
  const { page, errors } = await open({ text: 'Poe', cam: 'whole', A: { hand: 'black', ornament: 'filigree' } }, () => {
    const real = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name.startsWith('EXT_color_buffer') ? null : real.call(this, name);
    };
  });
  const look = async () => {
    await page.waitForTimeout(100); // let the change begin
    await settled(page);
    return (await page.locator('#c0').screenshot({ timeout: 120_000 })).toString('base64');
  };
  const choose = (row, name) => page.locator(`#${row} button`).getByText(name, { exact: true }).click();
  await button(page, 'Skip to the end').click();
  // gold is one of the filigree's own inks, so it moves the others along
  for (const ink of ['Gold', 'Black']) {
    await choose('inks', ink);
    const changed = await look();
    await page.selectOption('#ornaments select', 'none');
    await page.selectOption('#ornaments select', 'filigree');
    assert.ok((await look()) === changed, `${ink}: not the same as starting afresh`);
  }
  assert.deepEqual(errors, []);
});

test(
  'Surprise me puts something new round the same words, and the plan can then be steered',
  { timeout: 120_000 },
  async () => {
    const { page, errors } = await open({ text: 'Jules', show: 'flat', A: { hand: 'script' } });
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
    assert.ok(!(await page.isVisible('#plans')));
    const seen = [];
    for (let i = 0; i < 4; i++) {
      await button(page, 'Surprise me').click();
      const { text, A } = await saved();
      assert.deepEqual([text, A.hand], ['Jules', 'script']);
      assert.ok(['composed', 'geometric'].includes(A.ornament), A.ornament);
      assert.equal(await page.isVisible('#plans'), A.ornament === 'composed');
      assert.equal(await page.isVisible('#outlines'), A.ornament === 'geometric');
      seen.push(`${A.ornament} ${A.plan} ${A.theme} ${A.shape} ${A.rule}`);
      if (i) assert.notEqual(seen[i], seen[i - 1]);
    }
    await page.selectOption('#ornaments select', 'geometric');
    await page.locator('#outlines button', { hasText: 'Sunburst' }).click();
    await page.locator('#rules button', { hasText: 'Braid' }).click();
    const { A: square } = await saved();
    assert.deepEqual([square.shape, square.rule], ['sunburst', 'braid']);
    assert.ok(await page.isVisible('#k-lavish'));
    await page.selectOption('#ornaments select', 'composed');
    await page.locator('#plans button', { hasText: 'Meadow' }).click();
    await page.locator('#themes button', { hasText: 'Water' }).click();
    const { A } = await saved();
    assert.deepEqual([A.plan, A.theme], ['meadow', 'water']);
    assert.ok(await page.isVisible('#k-lavish'));
    assert.deepEqual(errors, []);
  },
);

test('another arrangement changes the flourishes, and is remembered', { timeout: 60_000 }, async () => {
  const { page, errors } = await open({ text: 'Jules Bean', show: 'flat' });
  const arrangement = () => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')).A.arrange);
  const before = await arrangement();
  await page.click('#another');
  assert.equal(await arrangement(), before + 1);
  assert.equal(await page.inputValue('#k-arrange'), String(before + 1));
  assert.deepEqual(errors, []);
});

test('script writes whatever is typed, and gives italic back unchanged', { timeout: 120_000 }, async () => {
  const { page, errors } = await open({ text: 'Jules', show: 'flat' });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
  await button(page, 'Script').click();
  assert.equal((await saved()).text, 'Jules');
  await page.fill('#own', 'Mary B');
  assert.ok(!(await page.isVisible('#hint')));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('rhythm-bench-1')).text === 'Mary B');
  await page.fill('#own', 'Mary @');
  assert.ok(await page.isVisible('#hint'));
  await button(page, 'Italic').click();
  assert.equal((await saved()).A.hand, 'italic');
  assert.ok(await page.isVisible('#join'));
  assert.deepEqual(errors, []);
});

test('one tap on a card sets up the whole piece', { timeout: 120_000 }, async () => {
  const { page, errors } = await open({ text: 'To', show: 'flat', A: { ink: 'gall', slant: 12 } });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
  for (const [name, hand, ink] of [
    ['Mysterious Affair', 'deco', 'navy'],
    ['Winter’s Tale', 'uncial', 'slate'],
    ['Edgar Allan Poe', 'black', 'sepia'],
    ['Merry Christmas', 'script', 'green'],
    ['By Candlelight', 'book', 'slate'],
    ['Whispers in the Archive', 'chancery', 'slate'],
  ]) {
    const card = page.locator('#cards button', { hasText: name });
    await card.click();
    assert.equal(await card.getAttribute('aria-pressed'), 'true');
    const { A } = await saved();
    assert.deepEqual([A.hand, A.ink, A.slant], [hand, ink, 7]);
  }
  await page.locator('#hands button', { hasText: 'Italic' }).click();
  assert.equal(await page.locator('#cards [aria-pressed=true]').count(), 0);
  assert.deepEqual(errors, []);
});

test('every word button writes its own words, whatever the hand', { timeout: 120_000 }, async () => {
  const { page, errors } = await open({ text: 'Merry Christmas', show: 'flat', A: { hand: 'script' } });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
  for (const words of ['minimum', 'Quick brown fox', 'Capitals', 'Tricky capitals', 'Merry Christmas']) {
    await button(page, 'Script').click();
    const b = page.locator('#words button', { hasText: new RegExp(`^${words}$`) });
    await b.click();
    assert.equal(await b.getAttribute('aria-pressed'), 'true', words);
    assert.equal((await saved()).A.hand, 'script', words);
  }
  assert.deepEqual(errors, []);
});

test('nothing on the page is wider than a phone', { timeout: 60_000 }, async () => {
  const { page } = await open({ text: 'To', show: 'flat' });
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390);
});

test('without WebGL 2 the page says so and still works', { timeout: 60_000 }, async () => {
  const { page, errors } = await open({ text: 'To' }, () => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  assert.match(await page.textContent('#nogl'), /WebGL 2/);
  await button(page, 'Skip to the end').click();
  assert.deepEqual(errors, []);
});

test('the finished ink reaches the screen', { timeout: 480_000 }, async (t) => {
  const { page } = await open({ text: 'To', cam: 'whole', A: { dry: 1 } });
  const start = performance.now();
  await button(page, 'Skip to the end').click();
  await settled(page);
  const finished = performance.now();
  const png = await page.locator('#c0').screenshot({ timeout: 120_000 });
  t.diagnostic(`ink ${Math.round(finished - start)} ms, screenshot ${Math.round(performance.now() - finished)} ms`);
  const dark = await page.evaluate(
    async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const c = document.createElement('canvas');
      c.width = image.width;
      c.height = image.height;
      const x = c.getContext('2d');
      x.drawImage(image, 0, 0);
      const { data } = x.getImageData(0, 0, c.width, c.height);
      let n = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] < 90) n++;
      return n / (data.length / 4);
    },
    `data:image/png;base64,${png.toString('base64')}`,
  );
  assert.ok(dark > 0.01 && dark < 0.3, `${(dark * 100).toFixed(1)}% of the sheet is dark`);
});

// Runs the simulation as the page does, drawing between steps, and reads the grid back.
// Drawing matters: a setting it once left switched on corrupted the ink whenever the nib was off the paper.
const simulate = (page, changes) =>
  page.evaluate(async (changes) => {
    const [{ Sheet }, { perform }, { defaults, PAPERS }] = await Promise.all(
      ['sheet', 'performance', 'settings'].map((name) => import(`/src/${name}.js`)),
    );
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:200px;height:120px';
    document.querySelector('.sheet').append(canvas);
    const p = {
      ...defaults(),
      drift: 0,
      flourish: 0,
      dry: 1.5,
      paper: changes.paper,
      ...PAPERS[changes.paper].feel,
      ...changes,
    };
    const m = perform(p, 'i', 1.6),
      sheet = new Sheet(canvas, 150_000);
    if (!sheet.canSim) return null;
    sheet.set(m, p);
    const g = sheet.g,
      report = { peak: 0, bad: 0, stray: 0, total: 0, wet: 0, wettest: 0, glErrors: 0 };
    const read = () => {
      const { W, H } = sheet,
        cells = new Float32Array(W * H * 4);
      g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
      g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, cells);
      return cells;
    };
    // the box the nib covers, with room for the widest feathering
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (let i = 0; i < m.verts.length; i += 4) {
      x0 = Math.min(x0, m.verts[i]);
      x1 = Math.max(x1, m.verts[i]);
      y0 = Math.min(y0, m.verts[i + 1]);
      y1 = Math.max(y1, m.verts[i + 1]);
    }
    const end = m.dur + 6;
    for (let t = 0, n = 0; t < end; t += 1 / 30, n++) {
      sheet.draw(t, 'ink', 'whole', false);
      if (n % 15 && t + 1 / 30 < end) continue;
      const cells = read();
      report.total = report.wet = 0;
      for (let i = 0; i < cells.length; i += 4) {
        const [film, pigment, damp, stain] = cells.subarray(i, i + 4);
        if (![film, pigment, damp, stain].every((v) => Number.isFinite(v) && v >= 0)) report.bad++;
        report.peak = Math.max(report.peak, pigment + stain);
        report.total += pigment + stain;
        report.wet += film + damp;
        const c = i / 4,
          x = sheet.org[0] + ((c % sheet.W) + 0.5) / sheet.dens,
          y = sheet.org[1] + (Math.floor(c / sheet.W) + 0.5) / sheet.dens;
        if (pigment + stain > 0.02 && (x < x0 - 0.6 || x > x1 + 0.6 || y < y0 - 0.6 || y > y1 + 0.6)) report.stray++;
      }
      report.wettest = Math.max(report.wettest, report.wet);
    }
    report.glErrors = g.getError();
    return report;
  }, changes);

for (const [paper, hand] of [
  ['smooth', 'italic'],
  ['rough', 'italic'],
  ['thirsty', 'italic'],
  ['vellum', 'italic'],
  ['kozo', 'italic'],
  ['xuan', 'italic'],
  ['papyrus', 'italic'],
  ['foxed', 'italic'],
  ['card', 'italic'],
  ['smooth', 'script'],
])
  test(`ink stays sane, and dries, for ${hand} on ${paper} paper`, { timeout: 240_000 }, async (t) => {
    const { page, errors } = await open({ text: 'i', show: 'flat' });
    const ink = await simulate(page, { paper, hand, wet: 1.6 });
    if (!ink) return t.skip('this browser cannot render to float textures');
    assert.equal(ink.bad, 0, 'cells that are negative or not a number');
    assert.equal(ink.stray, 0, 'cells of ink far from any stroke');
    assert.ok(ink.total > 60, 'there should be ink');
    assert.ok(ink.peak < 12, `ink piled up to ${ink.peak}`);
    assert.ok(ink.wettest > 60, 'it should have been wet');
    assert.ok(ink.wet < ink.wettest * 0.01, 'it should have dried');
    assert.equal(ink.glErrors, 0);
    assert.deepEqual(errors, []);
  });

test('advice about the ink stays true as things change', { timeout: 120_000 }, async () => {
  const { page, errors } = await open({ text: 'i', show: 'flat', A: { ink: 'fawn' } });
  const said = () => page.locator('#hint').textContent(),
    strength = (value) =>
      page.locator('#k-dark').evaluate((el, value) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
  await strength(0.15);
  assert.match(await said(), /^Fawn may be faint/);
  await strength(0.8);
  assert.equal(await said(), '');
  await page.locator('#papers button', { hasText: 'Black card' }).click();
  assert.match(await said(), /^Fawn may hardly show on black card/);
  await page.click('#sB');
  assert.equal(await said(), '', 'the other version is on white');
  assert.deepEqual(errors, []);
});

test('ink is as dry as it will ever be by the time the clock stops', { timeout: 400_000 }, async (t) => {
  const { page, errors } = await open({ text: 'i', show: 'flat' });
  const got = await page.evaluate(async () => {
    const [{ Sheet }, { perform }, { defaults, PAPERS, paperOf }, { dryingTime }] = await Promise.all(
      ['sheet', 'performance', 'settings', 'grid'].map((name) => import(`/src/${name}.js`)),
    );
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:200px;height:120px';
    document.querySelector('.sheet').append(canvas);
    const sheet = new Sheet(canvas, 40_000);
    if (!sheet.canSim) return null;
    const cases = [
      ['smooth', { dry: 12, wet: 2, soak: 0 }],
      ['vellum', { dry: 8, wet: 1.6 }],
      ['xuan', { dry: 6 }],
      ['foxed', { dry: 8, wet: 2 }],
    ];
    return cases.map(([paper, more]) => {
      const p = { ...defaults(), drift: 0, flourish: 0, ink: 'gall', paper, ...PAPERS[paper].feel, ...more },
        m = perform(p, 'i', 1.6);
      sheet.set(m, p);
      while (sheet.advance(m.dur + dryingTime(p, paperOf(paper)), 60) > 0.002);
      const g = sheet.g,
        size = sheet.W * sheet.H * 4,
        state = new Float32Array(size),
        cover = new Uint8Array(size);
      g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
      g.readPixels(0, 0, sheet.W, sheet.H, g.RGBA, g.FLOAT, state);
      g.readBuffer(g.COLOR_ATTACHMENT1);
      g.readPixels(0, 0, sheet.W, sheet.H, g.RGBA, g.UNSIGNED_BYTE, cover);
      g.readBuffer(g.COLOR_ATTACHMENT0);
      let inked = 0,
        unsettled = 0;
      for (let i = 0; i < size; i += 4) {
        if (state[i + 1] + state[i + 3] < 0.05) continue;
        inked++;
        // nothing changes any more once the film and the damp are gone and the ink has set
        if (state[i] > 0 || state[i + 2] > 0.02 || cover[i + 2] < 250) unsettled++;
      }
      return { paper, inked, unsettled };
    });
  });
  if (!got) return t.skip('this browser cannot render to float textures');
  for (const { paper, inked, unsettled } of got) {
    assert.ok(inked > 50, paper);
    assert.ok(unsettled <= inked * 0.005, `${paper}: ${unsettled} of ${inked} cells were still changing`);
  }
  assert.deepEqual(errors, []);
});

test(
  'on raw paper a dye runs out of the stroke, and the grains of a paint stay in it',
  { timeout: 240_000 },
  async (t) => {
    const { page, errors } = await open({ text: 'i', show: 'flat' });
    const got = await page.evaluate(async () => {
      const [{ Sheet }, { perform }, { defaults, PAPERS }] = await Promise.all(
        ['sheet', 'performance', 'settings'].map((name) => import(`/src/${name}.js`)),
      );
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'width:200px;height:120px';
      document.querySelector('.sheet').append(canvas);
      const sheet = new Sheet(canvas, 100_000);
      if (!sheet.canSim) return null;
      return ['gall', 'gold'].map((ink) => {
        const p = { ...defaults(), drift: 0, flourish: 0, dry: 1.5, paper: 'xuan', ...PAPERS.xuan.feel, ink },
          m = perform(p, 'i', 1.6);
        sheet.set(m, p);
        while (sheet.advance(m.dur + 8, 60) > 0.002);
        const g = sheet.g,
          size = sheet.W * sheet.H * 4,
          state = new Float32Array(size),
          cover = new Uint8Array(size);
        g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
        g.readPixels(0, 0, sheet.W, sheet.H, g.RGBA, g.FLOAT, state);
        g.readBuffer(g.COLOR_ATTACHMENT1);
        g.readPixels(0, 0, sheet.W, sheet.H, g.RGBA, g.UNSIGNED_BYTE, cover);
        g.readBuffer(g.COLOR_ATTACHMENT0);
        let all = 0,
          out = 0,
          youngest = 255;
        for (let i = 0; i < size; i += 4) {
          const pigment = state[i + 1] + state[i + 3];
          all += pigment;
          if (cover[i + 1] < 13) out += pigment;
          else youngest = Math.min(youngest, cover[i + 2]);
        }
        return { out: out / all, youngest, glErrors: g.getError() };
      });
    });
    if (!got) return t.skip('this browser cannot render to float textures');
    const [dye, paint] = got;
    assert.ok(dye.out > 0.1, `the dye should have run: ${dye.out}`);
    assert.ok(
      paint.out > 0.002 && paint.out < dye.out * 0.5,
      `the paint should hardly have: ${paint.out} against ${dye.out}`,
    );
    for (const { youngest, glErrors } of got) {
      assert.ok(youngest > 230, `it should have finished drying: ${youngest}`);
      assert.equal(glErrors, 0);
    }
    assert.deepEqual(errors, []);
  },
);

test('two inks stay themselves, and every bit of pigment belongs to one of them', { timeout: 240_000 }, async (t) => {
  const { page, errors } = await open({ text: 'i', show: 'flat' });
  const got = await page.evaluate(async () => {
    const [{ Sheet }, { perform }, { defaults }] = await Promise.all(
      ['sheet', 'performance', 'settings'].map((name) => import(`/src/${name}.js`)),
    );
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:200px;height:120px';
    document.querySelector('.sheet').append(canvas);
    const p = { ...defaults(), drift: 0, flourish: 0, dry: 1.5, ink: 'green', ink2: 'gold' };
    const m = perform(p, 'i i', 1.6),
      sheet = new Sheet(canvas, 150_000);
    if (!sheet.canSim) return null;
    sheet.set(m, p);
    sheet.draw(0.01, 'ink', 'whole', false);
    while (sheet.advance(m.dur + 6, 60) > 0.002);
    const g = sheet.g,
      { W, H } = sheet,
      state = new Float32Array(W * H * 4),
      inks = new Float32Array(W * H * 4);
    g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
    g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, state);
    g.readBuffer(g.COLOR_ATTACHMENT2);
    g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, inks);
    g.readBuffer(g.COLOR_ATTACHMENT0);
    const sum = [0, 0, 0, 0];
    let pigment = 0,
      mixed = 0;
    for (let i = 0; i < inks.length; i += 4) {
      pigment += state[i + 1] + state[i + 3];
      for (let k = 0; k < 4; k++) sum[k] += inks[i + k];
      if (inks[i] > 0.05 && inks[i + 1] > 0.05) mixed++;
    }
    return { sum, pigment, mixed, glErrors: g.getError() };
  });
  if (!got) return t.skip('this browser cannot render to float textures');
  const [first, second, ...rest] = got.sum;
  assert.ok(first > 30 && second > 30, `both inks should be on the sheet: ${got.sum}`);
  assert.deepEqual(rest, [0, 0]);
  assert.ok(Math.abs(first + second - got.pigment) < got.pigment * 0.03, `${first + second} against ${got.pigment}`);
  assert.equal(got.mixed, 0, 'words this far apart should not run together');
  assert.equal(got.glErrors, 0);
  assert.deepEqual(errors, []);
});

test('where both inks are on the nib they mingle, and none is lost', { timeout: 240_000 }, async (t) => {
  const { page, errors } = await open({ text: 'i', show: 'flat' });
  const got = await page.evaluate(async () => {
    const [{ Sheet }, { perform }, { defaults }] = await Promise.all(
      ['sheet', 'performance', 'settings'].map((name) => import(`/src/${name}.js`)),
    );
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:200px;height:120px';
    document.querySelector('.sheet').append(canvas);
    const p = {
      ...defaults(),
      hand: 'black',
      drift: 0,
      flourish: 0,
      dry: 1.5,
      ink: 'sepia',
      ink2: 'claret',
      blend: 'split',
    };
    const m = perform(p, 'i', 1.6),
      sheet = new Sheet(canvas, 100_000);
    if (!sheet.canSim) return null;
    sheet.set(m, p);
    sheet.draw(0.01, 'ink', 'whole', false);
    while (sheet.advance(m.dur + 6, 60) > 0.002);
    const g = sheet.g,
      size = sheet.W * sheet.H * 4,
      state = new Float32Array(size),
      inks = new Float32Array(size);
    g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
    g.readPixels(0, 0, sheet.W, sheet.H, g.RGBA, g.FLOAT, state);
    g.readBuffer(g.COLOR_ATTACHMENT2);
    g.readPixels(0, 0, sheet.W, sheet.H, g.RGBA, g.FLOAT, inks);
    g.readBuffer(g.COLOR_ATTACHMENT0);
    let [first, second, pigment, inked, mixed] = [0, 0, 0, 0, 0];
    for (let i = 0; i < size; i += 4) {
      pigment += state[i + 1] + state[i + 3];
      first += inks[i];
      second += inks[i + 1];
      if (inks[i] + inks[i + 1] > 0.05) inked++;
      if (Math.min(inks[i], inks[i + 1]) > 0.1 * (inks[i] + inks[i + 1]) && inks[i] + inks[i + 1] > 0.05) mixed++;
    }
    return { first, second, pigment, mixed: mixed / inked, glErrors: g.getError() };
  });
  if (!got) return t.skip('this browser cannot render to float textures');
  const all = got.first + got.second;
  assert.ok(Math.min(got.first, got.second) > 0.2 * all, `${got.first} and ${got.second}`);
  assert.ok(Math.abs(all - got.pigment) < got.pigment * 0.03, `${all} against ${got.pigment}`);
  assert.ok(got.mixed > 0.25, `${got.mixed} of the letter is a mixture`);
  assert.equal(got.glErrors, 0);
  assert.deepEqual(errors, []);
});

test('a capped simulation reaches the last letter', { timeout: 120000 }, async (t) => {
  const { page, errors } = await open({ text: 'To', show: 'flat' });
  const report = await page.evaluate(async () => {
    const { Sheet } = await import('/src/sheet.js');
    const { perform } = await import('/src/performance.js');
    const { defaults } = await import('/src/settings.js');
    const sheet = new Sheet(document.createElement('canvas'), 150000);
    if (!sheet.canSim) return null;
    sheet.gridLimit = 256;
    const p = { ...defaults(), join: false, flourish: 0, tempo: 90, dry: 1 };
    const m = perform(p, 'MerryChristmasToYou', 3);
    sheet.set(m, p);
    while (sheet.advance(m.dur + 4, 60) > 0.002);
    const { W, H, g } = sheet;
    const pixels = new Float32Array(W * H * 4);
    g.bindFramebuffer(g.FRAMEBUFFER, sheet.T[sheet.k].f);
    g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, pixels);
    let ink = 0;
    for (let i = 0; i < W * H; i++) if (i % W >= W * 0.9) ink += pixels[4 * i + 3];
    return { W, ink, error: g.getError() };
  });
  if (!report) return t.skip('no ink simulation');
  assert.equal(report.W, 256);
  assert.equal(report.error, 0);
  assert.ok(report.ink > 0, JSON.stringify(report));
  assert.deepEqual(errors, []);
});

test('a piece can be saved, changed, opened again, removed and kept in a file', { timeout: 180_000 }, async () => {
  const { page, errors } = await open({ text: 'Kate', show: 'flat', A: { hand: 'book', ink: 'olive' } });
  const shelf = () => page.locator('#shelf button');
  await button(page, 'Save this piece').click();
  assert.equal(await shelf().count(), 1);
  assert.match(await page.textContent('#saysaved'), /Saved Kate/);
  assert.ok(await page.$eval('#shelf img', (o) => o.src.length > 1000));
  assert.ok(await page.isDisabled('#keep'));
  // a change can go into the same one or another
  await page.fill('#own', 'Kate / Moss');
  await page.locator('#hands button', { hasText: 'Uncial' }).click();
  await page.waitForFunction(() => document.getElementById('keep').textContent === 'Save the changes');
  await button(page, 'Save as another').click();
  assert.deepEqual(await shelf().allTextContents(), ['Kate Moss', 'Kate']);
  // it is all still there after a reload, and the one on the sheet is known for what it is
  await page.reload();
  assert.equal(await shelf().count(), 2);
  assert.equal(await shelf().first().getAttribute('aria-pressed'), 'true');
  await shelf().nth(1).click();
  assert.equal(await page.inputValue('#own'), 'Kate /');
  const now = await page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')).A);
  assert.equal(now.hand, 'book');
  assert.equal(now.ink, 'olive');
  await button(page, 'Remove').click();
  assert.equal(await shelf().count(), 1);
  await button(page, 'Undo').click();
  assert.equal(await shelf().count(), 2);
  // out to a file and back in
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save to a file').click()]);
  const path = await file.path(),
    piece = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(piece.format, 'flourish-piece');
  await page.click('#arrangements-0');
  await page.setInputFiles('#file', path);
  await page.waitForFunction(() => /Opened/.test(document.getElementById('saysaved').textContent));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')).A.hand), 'book');
  await page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await page.waitForFunction(() => /isn’t a Flourish piece/.test(document.getElementById('saysaved').textContent));
  assert.deepEqual(errors, []);
});

test('the page says which letters it cannot write, and leaves what was typed', { timeout: 120_000 }, async () => {
  const { page } = await open({ text: 'Kate', show: 'flat' });
  await page.fill('#own', 'Zoë @#~');
  assert.match(await page.textContent('#hint'), /can’t write @ # or ~ yet/);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('rhythm-bench-1')).text === 'Zoë');
  await page.click('#hands-1');
  assert.equal(await page.inputValue('#own'), 'Zoë @#~');
});

test('music takes the place of the words, and gives them back', { timeout: 240_000 }, async () => {
  const { page, errors } = await open({ text: 'Kate', show: 'flat', A: { hand: 'book', ornament: 'none' } });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
  await button(page, 'Music').click();
  assert.match((await saved()).text, /^treble D 4\/4:/);
  assert.equal(await page.isVisible('#tunehelp'), true);
  assert.equal(await page.isVisible('#ornaments'), false);
  // a tune without a heading is for the treble clef
  await page.fill('#own', "AB c2 | c'4");
  await page.waitForFunction(() => /c'4/.test(JSON.parse(localStorage.getItem('rhythm-bench-1')).text));
  assert.equal((await saved()).text, "treble: AB c2 | c'4");
  assert.equal(await page.inputValue('#own'), "AB c2 | c'4");
  await page.click('#keep');
  assert.match(await page.textContent('#saysaved'), /Saved Tune in C/);
  await button(page, 'Book hand').click();
  assert.equal((await saved()).text, 'Kate');
  assert.equal(await page.isVisible('#tunehelp'), false);
  await page.click('#shelf button');
  assert.equal((await saved()).text, "treble: AB c2 | c'4");
  assert.equal((await saved()).A.hand, 'music');
  // a ready-made word is for the last hand that wrote words
  await page.locator('#words button', { hasText: /^minimum$/ }).click();
  assert.deepEqual([(await saved()).text, (await saved()).A.hand], ['minimum', 'book']);
  for (const card of ['Minuet in G', 'Auld Lang Syne', 'Rosa & Théo']) await button(page, card).click();
  assert.equal((await saved()).A.hand, 'chancery');
  assert.deepEqual(errors, []);
});

const working = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('rhythm-bench-1')));
const slide = (page, key, value) =>
  page.$eval(
    `#k-${key}`,
    (input, v) => {
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    },
    value,
  );

test('moving any slider means there is something to save', { timeout: 240_000 }, async () => {
  const { page, errors } = await open({ text: 'Kate', show: 'flat', A: { hand: 'book' } });
  await button(page, 'Skip to the end').click();
  await button(page, 'Save this piece').click();
  // one from each column: ink and paper, look, speed, letter shape, wash, flourishes
  for (const key of ['wet', 'dark', 'light', 'tempo', 'xh', 'wash', 'arrange']) {
    assert.equal(await page.textContent('#keep'), 'Saved', key);
    assert.ok(await page.isDisabled('#keep'), key);
    const was = await page.inputValue(`#k-${key}`),
      { min, max } = await page.$eval(`#k-${key}`, ({ min, max }) => ({ min, max }));
    await slide(page, key, was === max ? min : max);
    assert.equal(await page.textContent('#keep'), 'Save the changes', key);
    assert.ok(await page.isVisible('#keepcopy'), key);
    // and putting it back means there isn't
    await slide(page, key, was);
  }
  await slide(page, 'dark', 1.3);
  await button(page, 'Save the changes').click();
  const [one] = await page.evaluate(() => JSON.parse(localStorage.getItem('flourish-pieces-1')));
  assert.equal(one.piece.ink.strength, 1.3);
  assert.deepEqual(errors, []);
});

test('what was being typed never lands on a piece opened since', { timeout: 240_000 }, async () => {
  const { page, errors } = await open({ text: 'To', show: 'flat', A: { hand: 'book', ornament: 'none' } });
  await button(page, 'Save this piece').click();
  const pick = (selector) => page.$eval(selector, (o) => o.click()); // without waiting, as a quick finger would
  const type = async (text) => page.fill('#own', text);
  for (const [what, selector, expected] of [
    ['a saved piece', '#shelf button', 'To /'],
    ['a set piece', '#arrangements-0', null],
    ['a ready-made text', '#words-1', 'minimum'],
  ]) {
    await type('Daisy');
    await pick(selector);
    const { text } = await working(page);
    if (expected) assert.equal(text, expected, what);
    await page.waitForTimeout(700);
    assert.equal((await working(page)).text, text, what);
    assert.notEqual(await page.inputValue('#own'), 'Daisy', what);
  }
  // but changing the hand keeps the words, and starts with them
  await type('Daisy');
  await page.locator('#hands button', { hasText: 'Uncial' }).evaluate((o) => o.click());
  assert.equal((await working(page)).text, 'Daisy');
  // and they are what comes back after some music
  await type('Poppy');
  await page.locator('#hands button', { hasText: 'Music' }).evaluate((o) => o.click());
  await page.waitForTimeout(700);
  assert.match((await working(page)).text, /^treble/);
  await type('AB c2');
  await page.locator('#hands button', { hasText: 'Uncial' }).evaluate((o) => o.click());
  await page.waitForTimeout(700);
  assert.equal((await working(page)).text, 'Poppy');
  // a tune that was half typed has no place in words
  await button(page, 'Music').click();
  await type('AB c2');
  await pick('#reset');
  await page.waitForTimeout(700);
  assert.match((await working(page)).text, /^The quick/);
  assert.deepEqual(errors, []);
});

test('a long message and a single line both come back as they were saved', { timeout: 240_000 }, async () => {
  const long = 'An invitation to the wedding of Elizabeth and Alexander Rose';
  const { page, errors } = await open({ text: long, show: 'flat', A: { hand: 'book', ornament: 'none' } });
  const letters = (text) => text.replaceAll('/', ' ').replace(/ +/g, ' ').trim();
  await button(page, 'Save this piece').click();
  await page.locator('#shelf button').first().click();
  assert.match((await working(page)).text, /\//);
  assert.equal(letters((await working(page)).text), long);
  await page.reload();
  assert.equal(letters((await working(page)).text), long);
  assert.equal(letters(await page.inputValue('#own')), long);
  assert.equal(await page.textContent('#keep'), 'Saved');
  // a ready-made text on one line, which this narrow sheet would rather have on two
  await page.locator('#words button', { hasText: /^Merry Christmas$/ }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save to a file').click()]);
  const piece = JSON.parse(readFileSync(await file.path(), 'utf8'));
  assert.equal(piece.words.lines.length, 2);
  piece.words = { lines: ['Merry Christmas'], mayBreak: false };
  const put = () => page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(piece)) }); // prettier-ignore
  await put();
  await page.waitForFunction(() => /Opened/.test(document.getElementById('saysaved').textContent));
  assert.equal((await working(page)).text, 'Merry Christmas /');
  assert.equal(await page.locator('#words button', { hasText: /^Merry Christmas$/ }).getAttribute('aria-pressed'), 'true'); // prettier-ignore
  await button(page, 'Save this piece').click();
  const pieces = await page.evaluate(() => JSON.parse(localStorage.getItem('flourish-pieces-1')));
  assert.ok(pieces.some((o) => o.piece.words.lines.join('|') === 'Merry Christmas'));
  assert.deepEqual(errors, []);
});
