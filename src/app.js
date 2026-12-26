// The bench: joins the state, the controls and the sheets, and plays the writing.
import { PLANS, THEMES, suggest } from './compose.js';
import { KNOTS, ORNAMENTS, ORNAMENT_GROUPS } from './ornament.js';
import { $, choices, setPressed, sliders, menu } from './controls.js';
import { perform } from './performance.js';
import {
  BLENDS,
  COMPOSE,
  DECO,
  FLOURISH,
  FORM,
  INK,
  INKS,
  LOOK,
  PAPERS,
  SCRIPT,
  SPEED,
  UNCIAL,
  defaults,
  palette,
} from './settings.js';
import { Sheet } from './sheet.js';
import {
  CAMS,
  CARDS,
  CARD_ROWS,
  HANDS,
  SHOWS,
  SPECIMENS,
  VIEWS,
  WORDS,
  cardOf,
  clean,
  initial,
  merge,
} from './state.js';
import { SWASHES } from './swashes.js';
import { speedTrace } from './trace.js';

const KEY = 'rhythm-bench-1';
const TEST_INTRO = 'The other moves at constant speed, with the same shapes and the same total time.';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const st = initial(innerWidth < 620);
const settings = () => st[st.slot];

let sheets = [];
let models = []; // one performance per visible sheet
let builtFor = 0; // the sheet's proportions when the lines were broken

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    /* storage is a convenience */
  }
};

// ---- Blind test: one sheet has your speeds, the other a constant one
const test = { truth: 0, right: 0, tries: 0, answered: false };
function shuffle() {
  test.truth = Math.random() < 0.5 ? 0 : 1;
  test.answered = false;
  $('say').textContent = TEST_INTRO;
}
function guess(i) {
  test.answered = true;
  test.tries++;
  if (i === test.truth) test.right++;
  $('say').textContent =
    `${i === test.truth ? 'Right' : 'No'}, it was the ${test.truth ? 'second' : 'first'}. ` +
    `${test.right} of ${test.tries} so far. Nine out of ten is unlikely to be luck.`;
  sync();
}

// ---- Building
let quality = 1;
const budget = () => ((innerWidth < 700 ? 2e6 : 3e6) / (st.view === 'one' ? 1 : 2)) * quality;

// the settings behind each sheet on view
const shown = () => (st.view === 'two' ? [st.A, st.B] : st.view === 'blind' ? [settings(), settings()] : [settings()]);

function rebuild() {
  $('sheets').className = (st.view === 'one' ? '' : 'two') + (st.text.length > 12 ? ' long' : '');
  $('s1').hidden = st.view === 'one';
  const { clientWidth, clientHeight } = $('c0');
  builtFor = (clientWidth || 700) / (clientHeight || 300);
  const p = settings();
  const using = shown();
  const plain = SPECIMENS.includes(st.text) ? { flourish: 0, swash: 'none', ornament: 'none' } : {};
  models = using.map((q, i) => perform({ ...q, ...plain }, st.text, builtFor, st.view === 'blind' && i !== test.truth));
  models.forEach((m, i) => {
    sheets[i].budget = budget();
    sheets[i].set(m, using[i]);
  });
  drawTrace();
  save();
}

// ---- Playback. The clock runs on after the pen stops, while the ink dries and the camera pulls back
let t = 0,
  playing = false,
  then = 0,
  slow = 0;
function end() {
  const after =
    st.show === 'ink' ? Math.min(9, 2.5 + 1.4 * settings().dry) : { whole: 0, follow: 1.5, macro: 2.4 }[st.cam];
  return Math.max(...models.map((m) => m.dur)) + after;
}

// while a control is moving, show flat ink and leave the simulation until it stops
let busy = false,
  rest;
function hold() {
  busy = true;
  clearTimeout(rest);
  rest = setTimeout(() => {
    busy = false;
    if (!playing) paint();
  }, 260);
}

let chasing = false;
function paint() {
  const behind = models.map((m, i) => sheets[i].draw(t, st.show, st.cam, busy)).some(Boolean);
  $('sheets').setAttribute('aria-busy', String(behind || busy));
  if (behind && !busy && !playing && !chasing) {
    chasing = true;
    requestAnimationFrame(() => {
      chasing = false;
      if (!playing) paint();
    });
  }
  const f = Math.min(1, t / end()),
    x = f * $('trace').clientWidth;
  $('head').setAttribute('x1', x);
  $('head').setAttribute('x2', x);
  $('scrub').value = Math.round(f * 1000);
  $('scrub').setAttribute('aria-valuetext', `${t.toFixed(1)} seconds`);
}

function tick(now) {
  if (!playing) return;
  // if frames keep arriving late, coarsen the ink grid once or twice instead of stuttering
  slow = slow * 0.96 + (now - then > 32 ? 0.04 : 0);
  if (slow > 0.6 && quality > 0.4 && st.show === 'ink') {
    quality *= 0.6;
    slow = 0;
    for (const s of sheets) {
      s.budget = budget();
      s.stale = true;
    }
  }
  t += Math.min(0.1, (now - then) / 1000) * +st.rate;
  then = now;
  if (t >= end()) stopAt(end());
  else {
    paint();
    requestAnimationFrame(tick);
  }
}

function play(from = t) {
  t = from;
  if (playing) return paint();
  playing = true;
  then = performance.now();
  sync();
  requestAnimationFrame(tick);
}
function stopAt(time) {
  playing = false;
  t = time;
  paint();
  sync();
}

const replay = () => {
  rebuild();
  if (calm) stopAt(end());
  else play(0);
  sync();
};
const showFinished = () => {
  rebuild();
  stopAt(end());
};
// rebuild without losing the place
function rebuildInPlace() {
  const f = t / end();
  rebuild();
  t = f * end();
  if (!playing) paint();
}

function drawTrace() {
  const m = models[st.view === 'two' && st.slot === 'B' ? 1 : 0];
  $('area').setAttribute('d', st.view === 'blind' ? '' : speedTrace(m.path, end(), $('trace').clientWidth));
}

// ---- Controls
const labels = (set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k, v.label]));
const show = {}; // filled in by wire(): each shows one row's current value

function sync() {
  const p = settings(),
    over = !playing && t >= end();
  show.words(st.text);
  show.cards(cardOf(st.text, p));
  show.shows(st.show);
  show.views(st.view);
  show.inks(p.ink);
  show.inks2(p.ink2);
  show.inks3(p.ink3);
  $('inks3').hidden = p.ink2 === 'none';
  show.blends(p.blend);
  $('blends').hidden = p.ink2 === 'none';
  show.swashes(p.swash);
  $('swashes').hidden = p.hand === 'deco'; // its letters are all capitals
  show.ornaments(p.ornament);
  show.plans(p.plan);
  show.themes(p.theme);
  for (const id of ['plans', 'themes', 'composeonly']) $(id).hidden = p.ornament !== 'composed';
  show.knots(p.knots);
  $('knots').hidden = p.ornament !== 'knots';
  show.papers(p.paper);
  show.hands(p.hand);
  $('scriptonly').hidden = p.hand !== 'script';
  $('decoonly').hidden = p.hand !== 'deco';
  $('uncialonly').hidden = !['uncial', 'black', 'book', 'chancery'].includes(p.hand);
  $('join').hidden = p.hand !== 'italic';
  for (const column of show.sliders) column(p);
  if (document.activeElement !== $('own')) $('own').value = Object.hasOwn(WORDS, st.text) ? '' : st.text;
  $('pause').textContent = playing ? 'Pause' : 'Resume';
  $('pause').disabled = $('skip').disabled = over;
  $('cam').value = st.cam;
  $('rate').value = st.rate;
  $('l0').textContent = { two: 'A', blind: 'First' }[st.view] || '';
  $('l1').textContent = st.view === 'two' ? 'B' : 'Second';
  $('tl').textContent =
    st.view === 'blind'
      ? 'Speed trace hidden during the test. Drag to scrub.'
      : `${st.view === 'two' ? `${st.slot}: pen` : 'Pen'} speed over time. Drag to scrub.`;
  $('test').hidden = st.view !== 'blind';
  $('g0').hidden = $('g1').hidden = test.answered;
  $('next').hidden = !test.answered;
  $('another').disabled = SPECIMENS.includes(st.text);
  setPressed('sA', st.slot === 'A');
  setPressed('sB', st.slot === 'B');
  setPressed('join', p.join);
  $('copyover').textContent = st.slot === 'A' ? 'Copy A to B' : 'Copy B to A';
}

// a word of explanation under the text box
const tell = (message) => {
  $('hint').textContent = message;
  $('hint').hidden = !message;
};

function wire() {
  // a finished piece sets everything at once
  const deal = (key) => {
    const { text, set } = CARDS[key];
    Object.assign(settings(), defaults(), set);
    st.text = text;
    $('own').value = '';
    tell('');
    replay();
  };
  const rows = Object.entries(CARD_ROWS).map(([row, cards]) => choices(row, labels(cards), deal));
  show.cards = (current) => rows.forEach((row) => row(current));
  // what to write
  show.words = choices('words', WORDS, (text) => {
    st.text = text;
    $('own').value = '';
    tell('');
    replay();
  });
  let typing;
  $('own').oninput = ({ target: { value } }) => {
    const text = clean(value);
    $('hint').textContent = 'Letters and spaces only for now. A / starts a new line.';
    $('hint').hidden = !/[^a-zA-Z /'\u2018\u2019]/.test(value);
    clearTimeout(typing);
    if (text && text !== st.text)
      typing = setTimeout(() => {
        st.text = text;
        replay();
      }, 500);
  };

  show.hands = choices('hands', HANDS, (key) => {
    settings().hand = key;
    tell('');
    replay();
  });

  // how to see it
  show.shows = choices('shows', SHOWS, (key) => {
    const over = t >= end();
    st.show = key;
    save();
    drawTrace();
    if (key === 'dot' && !playing) return replay();
    if (over) t = end();
    paint();
    sync();
  });
  show.views = choices('views', VIEWS, (key) => {
    st.view = key;
    if (key === 'blind') {
      shuffle();
      if (st.show === 'speed') st.show = 'ink'; // the colours would give it away
    }
    replay();
  });
  $('cam').onchange = ({ target }) => {
    st.cam = target.value;
    t = Math.min(t, end());
    drawTrace();
    save();
    paint();
    sync();
  };

  // settings
  const set = (key, value) => {
    settings()[key] = value;
  };
  show.inks = choices('inks', labels(INKS), (key) => {
    // a new colour only needs painting again, unless it changes which slot the other inks are in
    const others = () => palette(settings()).slice(1).join(),
      before = others();
    set('ink', key);
    if (others() !== before) rebuildInPlace();
    else {
      save();
      paint();
    }
    sync();
  });
  show.inks2 = choices('inks2', { none: 'Same', ...labels(INKS) }, (key) => {
    set('ink2', key);
    rebuildInPlace();
    sync();
  });
  show.inks3 = choices('inks3', { none: 'Same', ...labels(INKS) }, (key) => {
    set('ink3', key);
    rebuildInPlace();
    sync();
  });
  show.blends = choices('blends', BLENDS, (key) => {
    set('blend', key);
    rebuildInPlace();
    sync();
  });
  show.ornaments = menu('ornaments', 'Ornaments', ORNAMENTS, ORNAMENT_GROUPS, (key) => {
    set('ornament', key);
    rebuildInPlace();
    sync();
  });
  for (const [row, key, names] of [
    ['plans', 'plan', PLANS],
    ['themes', 'theme', THEMES],
    ['swashes', 'swash', SWASHES],
  ])
    show[row] = choices(row, names, (value) => {
      set(key, value);
      hold();
      showFinished();
      sync();
    });
  show.knots = choices('knots', KNOTS, (key) => {
    set('knots', key);
    rebuildInPlace();
    sync();
  });
  show.papers = choices('papers', labels(PAPERS), (key) => {
    Object.assign(settings(), { paper: key }, PAPERS[key].feel);
    rebuildInPlace();
    sync();
  });
  const inPlace = (key, value) => {
    set(key, value);
    hold();
    rebuildInPlace();
  };
  const reshape = (key, value) => {
    set(key, value);
    hold();
    showFinished();
  };
  show.sliders = [
    sliders('kV', FLOURISH, reshape),
    sliders('kS', SPEED, inPlace, replay),
    sliders('kI', INK, inPlace, () => {
      busy = false;
      if (!playing) paint();
    }),
    sliders('kC', COMPOSE, reshape),
    sliders('kF', FORM, reshape),
    sliders('kP', SCRIPT, reshape),
    sliders('kD', DECO, reshape),
    sliders('kU', UNCIAL, reshape),
    sliders('kL', LOOK, (key, value) => {
      set(key, value);
      save();
      if (!playing) paint();
    }),
  ];
  const any = (choices) => choices[Math.floor(Math.random() * choices.length)];
  // the words, the hand and the ink stay as they are, and everything round them is new
  $('surprise').onclick = () => {
    if (SPECIMENS.includes(st.text)) st.text = 'Grace';
    const before = `${settings().plan} ${settings().theme}`;
    set('ornament', 'composed');
    do {
      set('plan', suggest(settings().hand, Math.random));
      set('theme', any(Object.keys(THEMES)));
    } while (before === `${settings().plan} ${settings().theme}`);
    set('swash', any(['none', 'some', 'some', 'many']));
    set('lavish', any([0.35, 0.55, 0.75, 0.95]));
    set('arrange', 1 + Math.floor(Math.random() * FLOURISH.arrange.max));
    replay();
  };
  $('another').onclick = () => {
    const { min, max } = FLOURISH.arrange;
    set('arrange', settings().arrange < max ? settings().arrange + 1 : min);
    if (!settings().flourish && settings().ornament !== 'composed') set('flourish', FLOURISH.flourish.value);
    hold();
    showFinished();
  };
  $('join').onclick = () => {
    set('join', !settings().join);
    replay();
  };
  for (const slot of ['A', 'B'])
    $(`s${slot}`).onclick = () => {
      st.slot = slot;
      if (st.view !== 'two') return replay();
      rebuild();
      paint();
      sync();
    };
  $('copyover').onclick = () => {
    st[st.slot === 'A' ? 'B' : 'A'] = { ...settings() };
    replay();
  };
  $('reset').onclick = () => {
    st[st.slot] = defaults();
    replay();
  };
  $('copy').onclick = async () => {
    const button = $('copy'),
      label = 'Copy settings as JSON';
    try {
      await navigator.clipboard.writeText(JSON.stringify({ text: st.text, A: st.A, B: st.B }, null, 1));
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy was blocked';
    }
    setTimeout(() => {
      button.textContent = label;
    }, 1600);
  };

  // playing it
  $('write').onclick = () => play(0);
  $('pause').onclick = () => {
    if (playing) stopAt(t);
    else play();
  };
  $('skip').onclick = () => {
    busy = false;
    stopAt(end());
  };
  $('rate').onchange = ({ target }) => {
    st.rate = target.value;
    save();
  };
  $('scrub').oninput = ({ target }) => {
    hold();
    stopAt((target.value / 1000) * end());
  };

  // the blind test
  $('g0').onclick = () => guess(0);
  $('g1').onclick = () => guess(1);
  $('next').onclick = () => {
    shuffle();
    replay();
  };
}

function boot(kept) {
  sheets = [new Sheet($('c0')), new Sheet($('c1'))];
  if (!sheets[0].g) $('nogl').textContent = 'This browser can’t run WebGL 2, so the sheet stays blank.';
  else if (!sheets[0].canSim)
    $('nogl').textContent = 'This device can’t run the ink simulation, so you’ll see flat ink.';
  wire();
  try {
    merge(st, JSON.parse(localStorage.getItem(KEY)));
  } catch {
    /* nothing usable was saved */
  }
  merge(st, kept);
  if (st.view === 'blind') shuffle();

  const resized = new ResizeObserver(() => {
    if (!models.length) return;
    const { clientWidth, clientHeight } = $('c0');
    if (Math.abs(clientWidth / clientHeight / builtFor - 1) > 0.02) return rebuildInPlace();
    drawTrace();
    paint();
  });
  resized.observe($('trace'));
  resized.observe($('sheets'));
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  replay();
}

// on claude.ai, a new version of the page keeps the state of the old one
const hot = window.claude?.hot;
hot?.snapshot(() => st);
if (hot?.ready) hot.ready(boot);
else boot(hot?.data);
