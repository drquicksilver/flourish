import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLines as layOut } from '../../src/layout.js';
import { underside } from '../../src/marks.js';
import { perform } from '../../src/performance.js';
import { HANDS, clean, unwritable } from '../../src/state.js';
import { EXTREMES, steady } from './helpers.js';

const LANGUAGES = {
  French: 'àâæçéèêëîïôœùûüÿ',
  German: 'äöüß',
  Spanish: 'áéíñóúü',
  Portuguese: 'ãáàâçéêíõóôú',
  Italian: 'àèéìòù',
  Catalan: 'àçèéíïòóúü',
  Danish: 'æøå',
  Swedish: 'åäö',
  Icelandic: 'áéíóúýæö',
  Irish: 'áéíóú',
  Welsh: 'âêîôûŵŷ',
  Polish: 'ąćęłńóśźż',
  Czech: 'áčďéěíňóřšťúůýž',
  Slovak: 'áäčďéíĺľňóôŕšťúýž',
  Hungarian: 'áéíóöőúüű',
  Romanian: 'ăâîșț',
  Croatian: 'čćđšž',
  Turkish: 'çğıöşü',
  Latvian: 'āčēģīķļņšūž',
  Lithuanian: 'ąčęėįšųūž',
  Estonian: 'äõöüšž',
  Maltese: 'ċġħż',
};
const SMALL = [...new Set(Object.values(LANGUAGES).join(''))],
  LARGE = SMALL.filter((ch) => ch !== 'ß' && ch !== 'ı')
    .map((ch) => ch.toUpperCase())
    .concat('İ', 'ẞ');
const hands = Object.keys(HANDS);
// the letters and their marks, without the gold lines that the deco hand adds to both
const setLines = (...args) => {
  const m = layOut(...args);
  return { ...m, strokes: m.strokes.filter((s) => s.ch) };
};
const points = (list) => list.flatMap((s) => s.pts);

test('every letter of the main European languages can be written in every hand', () => {
  assert.deepEqual(unwritable(SMALL.concat(LARGE).join('')), []);
  for (const hand of hands)
    for (const [name, changes] of Object.entries(EXTREMES))
      for (const ch of [...SMALL, ...LARGE]) {
        const { strokes } = setLines(steady({ hand, ...changes }), `n${ch}n`, 2);
        assert.ok(strokes.every((s) => s.pts.length > 1 && s.pts.every((q) => q.every(Number.isFinite))), `${hand} ${ch}, ${name}`); // prettier-ignore
      }
});

test('a mark changes nothing about the letter it goes on', () => {
  for (const hand of hands)
    for (const [marked, plain] of [
      ['Éva', 'Eva'],
      ['garçon', 'garcon'],
      ['Tomáš', 'Tomas'],
      ['Łukasz', 'Lukasz'],
    ]) {
      // prettier-ignore
      const p = steady({ hand }),
        a = setLines(p, marked, 2).strokes,
        b = setLines(p, plain, 2).strokes;
      assert.deepEqual(a.filter((s) => !s.mark).map((s) => s.pts), b.map((s) => s.pts), `${hand}: ${marked}`); // prettier-ignore
      assert.ok(
        a.some((s) => s.mark),
        `${hand}: ${marked}`,
      );
    }
});

test('the dot of an i makes way for an accent, and a dotless one has none', () => {
  for (const hand of ['italic', 'script', 'uncial', 'black', 'book', 'chancery']) {
    const p = steady({ hand }),
      count = (text) => setLines(p, text, 2).strokes.filter((s) => !s.mark).length;
    for (const ch of 'íîïìı') assert.equal(count(`n${ch}n`), count('nin') - 1, `${hand} ${ch}`);
    assert.equal(count('nįn'), count('nin'), `${hand}: į keeps its dot`);
  }
});

test('marks over a letter keep clear of the letters beside it', () => {
  const words = [
    'naïf',
    'fête',
    'Björk',
    'Štěpán',
    'Zoë',
    'illő',
    'München',
    'año',
    'tűz',
    'libellé',
    'Ångström',
    'hâlé',
  ];
  for (const hand of hands)
    for (const text of words) {
      const { strokes } = setLines(steady({ hand }), text, 2);
      for (const m of strokes.filter((s) =>
        ['acute', 'grave', 'circumflex', 'diaeresis', 'tilde', 'caron', 'double', 'ring'].includes(s.mark),
      )) {
        // prettier-ignore
        const others = points(strokes.filter((s) => s.L !== m.L)),
          near = Math.min(...m.pts.map(([x, y]) => Math.min(...others.map(([a, b]) => Math.hypot(a - x, b - y)))));
        assert.ok(near > 0.45, `${hand}, ${text}: ${m.mark} on ${m.ch} is ${near.toFixed(2)} from something`);
      }
    }
});

test('accents sit above their letter, and tails hang below it', () => {
  for (const hand of hands) {
    const p = steady({ hand });
    for (const ch of [...'éàôüñčåőāăżÉÀÔÜÑČÅŐ']) {
      const { strokes } = setLines(p, ch, 2),
        top = Math.max(...points(strokes.filter((s) => !s.mark)).map((q) => q[1])),
        low = Math.min(...points(strokes.filter((s) => s.mark)).map((q) => q[1]));
      assert.ok(
        low > (ch.toLowerCase() === ch ? 0.98 * p.xh : 0.9 * top),
        `${hand} ${ch}: ${low.toFixed(2)} and ${top.toFixed(2)}`,
      );
    }
    for (const ch of [...'çşąęșțķĄĘȘ']) {
      const marks = points(setLines(p, ch, 2).strokes.filter((s) => s.mark));
      assert.ok(Math.min(...marks.map((q) => q[1])) < -0.6, `${hand} ${ch}`);
    }
  }
});

test('tails start inside the ink of their letter, so they neither show above it nor hang free', () => {
  for (const hand of hands)
    for (const ch of [...'çşąęįųÇŞĄĘĮŲ']) {
      const p = steady({ hand }),
        strokes = setLines(p, ch, 2).strokes.map((s) => ({ ...s, pts: s.upright })),
        [x, y] = strokes.find((s) => s.mark).pts[0],
        ink = underside(strokes.filter((s) => !s.mark), p.angle).filter((c) => Math.abs(c.x - x) < 0.16); // prettier-ignore
      assert.ok(
        ink.some((c) => y > c.low - 0.05 && y < c.low + 0.6 * c.thick + 0.05),
        `${hand} ${ch}`,
      );
    }
});

test('lines make room for each other when there are marks between them', () => {
  for (const hand of hands) {
    const { strokes } = setLines(steady({ hand }), 'Ağaçşç / ÉÅŐÛŽ', 2),
      [one, two] = [0, 1].map((r) => strokes.filter((s) => s.row === r));
    const near = (a, b) => Math.min(...points(a).map(([x, y]) => Math.min(...points(b).map(([u, v]) => Math.hypot(u - x, v - y))))); // prettier-ignore
    assert.ok(near(one.filter((s) => s.mark), two) > 0.5, `${hand}, from above`); // prettier-ignore
    assert.ok(near(one, two.filter((s) => s.mark)) > 0.5, `${hand}, from below`); // prettier-ignore
  }
});

test('a tail never lands on a tall letter below it, and lines only move as far as they must', () => {
  for (const hand of ['book', 'chancery', 'italic', 'roman', 'deco']) {
    const p = steady({ hand }),
      { strokes } = setLines(p, 'gyg gyg gyg / flk flk flk / flk flk flk', 2),
      rows = [0, 1, 2].map((r) => points(strokes.filter((s) => s.row === r)));
    for (const r of [0, 1]) {
      const near = Math.min(
        ...rows[r].map(([x, y]) => Math.min(...rows[r + 1].map(([u, v]) => Math.hypot(u - x, v - y)))),
      );
      assert.ok(near > 0.85, `${hand}, line ${r + 1}: ${near.toFixed(2)}`);
    }
    const foot = rows.map((q) => q.map(([, y]) => y).sort((a, b) => b - a)[0]);
    assert.ok(foot[1] - foot[2] <= foot[0] - foot[1] + 0.8 * p.xh, `${hand}: ${foot}`);
  }
});

test('a ß begins with a long s where the hand has one, and is ss where it does not', () => {
  for (const hand of hands) {
    const strokes = setLines(steady({ hand }), 'Grüße', 2).strokes.filter((s) => !s.mark),
      plain = setLines(steady({ hand }), 'Grusse', 2).strokes;
    if (['book', 'chancery', 'italic', 'black'].includes(hand)) assert.ok(strokes.some((s) => s.ch === 'f'), hand);
    else assert.deepEqual(strokes.map((s) => s.pts), plain.map((s) => s.pts), hand); // prettier-ignore
  }
});

test('text keeps its accents however they were typed, and says what it had to leave out', () => {
  assert.equal(clean('  Zoe\u0308  Łódź!'), 'Zoë Łódź');
  assert.equal(clean('col·legi'), 'coŀlegi');
  assert.equal(clean('Việt Þór'), 'Vit ór');
  assert.deepEqual(unwritable('Việt 30 Zoë'), ['ệ', '3', '0']);
  const { lines } = setLines(steady({ hand: 'book' }), 'Grüße / aus Köln', 2);
  assert.deepEqual(lines, ['Grüße', 'aus Köln']);
});

test('accents survive swashes, ornaments and the whole performance', () => {
  for (const hand of hands) {
    const p = steady({ hand, swash: 'many', ornament: 'composed', plan: 'border', lavish: 0.5 }),
      m = perform(p, 'Thérèse / Ďábel', 2);
    assert.ok(m.verts.every(Number.isFinite), hand);
    assert.ok(m.lay.strokes.filter((s) => s.mark).length >= 5, hand);
  }
});
