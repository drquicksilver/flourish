// The bench: joins the state, the controls and the sheets, and plays the writing.
import { another } from './another.js';
import { advice } from './advice.js';
import { RULES } from './bands.js';
import { PLANS, THEMES, suggest } from './compose.js';
import { KNOTS, ORNAMENTS, ORNAMENT_GROUPS } from './ornament.js';
import { $, choices, setPressed, sliders, menu } from './controls.js';
import { DRAWING } from './drawing.js';
import { perform } from './performance.js';
import { picture } from './picture.js';
import { readPiece, toPiece } from './piece.js';
import {
  BLENDS,
  COMPOSE,
  DECO,
  FLOURISH,
  FORM,
  INK,
  INKS,
  INK_GROUPS,
  LOOK,
  PAPERS,
  holdsOf,
  paperOf,
  SCRIPT,
  SPEED,
  UNCIAL,
  defaults,
  palette,
} from './settings.js';
import { SHAPES, SQUARE, suggestShape, takesLine } from './shapes.js';
import { Sheet } from './sheet.js';
import {
  CAMS,
  CARDS,
  CARD_ROWS,
  FOX,
  SHOWS,
  SPECIMENS,
  VIEWS,
  WORDS,
  WRITING,
  bare,
  cardOf,
  cleanFor,
  initial,
  lengthFor,
  merge,
  unwritable,
} from './state.js';
import { SWASHES } from './swashes.js';
import { dryingTime } from './grid.js';
import { shelf } from './shelf.js';
import { speedTrace } from './trace.js';
import { ODE, tuneName } from './tune.js';

const KEY = 'rhythm-bench-1';
const TEST_INTRO = 'The other moves at constant speed, with the same shapes and the same total time.';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const st = initial(innerWidth < 620);
const settings = () => st[st.slot];
const musical = () => settings().hand === 'music';
// some ready-made texts are there to show plain letters, whatever the settings
const specimen = () => SPECIMENS.includes(bare(st.text));
const plain = () => (specimen() ? { flourish: 0, swash: 'none', ornament: 'none' } : {});

// both sheets show the same text, so if one is music the other is too
const handFor = (q) => (musical() ? 'music' : q.hand === 'music' ? 'italic' : q.hand);

let sheets = [];
let models = []; // one performance per visible sheet
let builtFor = 0; // the sheet's proportions when the lines were broken

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    /* storage is a convenience */
  }
  show.changed?.(); // everything that alters the piece comes through here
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
  models = using.map((q, i) =>
    perform({ ...q, ...plain(), hand: handFor(q) }, st.text, builtFor, st.view === 'blind' && i !== test.truth),
  );
  models.forEach((m, i) => {
    sheets[i].budget = budget();
    sheets[i].set(m, using[i]);
  });
  drawTrace();
  save();
}

// ---- Playback. The clock runs on after the pen stops, while the ink dries and the camera pulls back
const LONGEST_WAIT = 9; // seconds
let t = 0,
  playing = false,
  then = 0,
  slow = 0;
const penUp = () => Math.max(...models.map((m) => m.dur));
function end() {
  const after =
    st.show === 'ink'
      ? Math.max(...shown().map((p) => dryingTime(p, paperOf(p.paper))))
      : { whole: 0, follow: 1.5, macro: 2.4 }[st.cam];
  return penUp() + after;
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
  // nobody wants to watch half a minute of drying, so once the pen is up a long one is hurried through, but never cut short
  const hurry = t < penUp() ? 1 : Math.max(1, (end() - penUp()) / LONGEST_WAIT);
  t += Math.min(0.1, (now - then) / 1000) * +st.rate * hurry;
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
  show.words(bare(st.text));
  show.cards(cardOf(st.text, p));
  show.saved();
  show.shows(st.show);
  show.views(st.view);
  show.inks(p.ink);
  show.inks2(p.ink2);
  show.inks3(p.ink3);
  $('inks3').hidden = p.ink2 === 'none' || musical();
  $('inks2').firstElementChild.textContent = musical() ? 'Staves' : '2nd ink';
  $('ornaments').hidden = $('surprise').parentElement.hidden = $('kV').hidden = musical();
  $('own').placeholder = musical() ? 'Or type a tune' : 'Or type your own';
  $('tunehelp').hidden = !musical();
  for (const key of ['angle', 'slant', 'width', 'arch', 'cap', 'asc']) $(`k-${key}`).parentElement.hidden = musical();
  $('shape').textContent = musical() ? 'Notes' : 'Letter shape';
  show.blends(p.blend);
  $('blends').hidden = p.ink2 === 'none' || musical();
  show.swashes(p.swash);
  $('swashes').hidden = ['deco', 'roman', 'music'].includes(p.hand); // their letters are all capitals
  show.ornaments(p.ornament);
  show.plans(p.plan);
  show.themes(p.theme);
  show.outlines(p.shape);
  show.rules(p.rule);
  const composed = p.ornament === 'composed' && !musical(),
    geometric = p.ornament === 'geometric' && !musical();
  for (const id of ['plans', 'themes']) $(id).hidden = !composed;
  $('outlines').hidden = !geometric;
  $('rules').hidden = !geometric || !takesLine(p);
  $('composeonly').hidden = !composed && !geometric;
  show.knots(p.knots);
  $('knots').hidden = p.ornament !== 'knots' || musical();
  show.papers(p.paper);
  show.advice();
  show.hands(p.hand);
  $('scriptonly').hidden = p.hand !== 'script';
  $('decoonly').hidden = p.hand !== 'deco';
  $('uncialonly').hidden = !['uncial', 'black', 'book', 'chancery', 'roman'].includes(p.hand);
  $('join').hidden = p.hand !== 'italic';
  for (const column of show.sliders) column(p);
  // what was typed stays as it was typed, even if the pen can't write all of it
  if (!typing && document.activeElement !== $('own') && cleanFor(p.hand, $('own').value) !== st.text)
    $('own').value = Object.hasOwn(WORDS, st.text) ? '' : st.text;
  $('own').maxLength = lengthFor(p.hand, $('own').value);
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
  $('another').disabled = specimen();
  setPressed('sA', st.slot === 'A');
  setPressed('sB', st.slot === 'B');
  setPressed('join', p.join);
  $('copyover').textContent = st.slot === 'A' ? 'Copy A to B' : 'Copy B to A';
}

let typing; // waiting for a pause before writing what was typed
// a word of explanation under the text box
const tell = (message) => {
  $('hint').textContent = message;
  $('hint').hidden = !message;
};

function wire() {
  let open = null; // the saved piece on the sheet: its id, and what it said when it was opened or saved
  // Whatever chooses the text must first deal with what is still being typed: `forget` it, or `take` it as it is
  const forget = () => {
    clearTimeout(typing);
    typing = null;
  };
  const take = () => {
    if (!typing) return false;
    forget();
    const text = cleanFor(settings().hand, $('own').value);
    if (!text || text === st.text) return false;
    st.text = text;
    return true;
  };
  // a set piece sets everything at once
  const deal = (key) => {
    forget();
    open = null;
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
  let words = FOX, // what was there before the music, and in which hand
    hand = 'italic';
  show.words = choices('words', WORDS, (text) => {
    forget();
    if (musical()) settings().hand = hand;
    st.text = text;
    $('own').value = '';
    tell('');
    replay();
  });
  $('own').oninput = ({ target: { value } }) => {
    $('own').maxLength = lengthFor(settings().hand, value);
    const text = cleanFor(settings().hand, value);
    const missing = musical() ? [] : unwritable(value),
      list = missing.length > 1 ? `${missing.slice(0, -1).join(' ')} or ${missing.at(-1)}` : missing[0];
    tell(
      missing.length
        ? `The pen can’t write ${list} yet, so ${missing.length > 1 ? 'they are' : 'it is'} left out. A / starts a new line.`
        : text
          ? ''
          : `The sheet keeps the last ${musical() ? 'tune' : 'words'} until you type some more.`,
    );
    forget();
    if (text && text !== st.text)
      typing = setTimeout(() => {
        typing = null;
        st.text = text;
        replay();
      }, 500);
  };
  // puts words on the sheet that were only just typed, for anything that can't wait
  const settle = () => {
    if (take()) replay();
  };

  // ---- Pieces kept in this browser, or in a file
  let storage;
  try {
    storage = localStorage;
  } catch {
    /* switched off */
  }
  const kept = shelf(storage);
  const say = (message, back) => {
    $('saysaved').textContent = message;
    if (!back) return;
    const button = document.createElement('button');
    button.textContent = 'Undo';
    button.onclick = back;
    $('saysaved').append(' ', button);
  };
  const titleOf = (lines) => (musical() ? tuneName(lines[0]) : lines.join(' '));
  const current = (name) => {
    const { lines } = models[st.view === 'two' && st.slot === 'B' ? 1 : 0].lay;
    return toPiece({
      name: name || titleOf(lines),
      lines,
      settings: { ...settings(), ...plain() },
      mayBreak: musical(),
    });
  };
  const same = (a, b) =>
    JSON.stringify({ ...a, name: 0, drawing: 0 }) === JSON.stringify({ ...b, name: 0, drawing: 0 });
  // a piece that was called after its words goes on being called after them
  const nameOf = (id) => {
    const piece = kept.get(id)?.piece;
    return piece &&
      piece.name !== (piece.letters.hand === 'music' ? tuneName(piece.words.lines[0]) : piece.words.lines.join(' '))
      ? piece.name
      : '';
  };
  // tries something that may go wrong, and says so if it does
  const attempt = (what) => {
    try {
      return what();
    } catch (e) {
      say(e.message);
    }
  };
  const put = (from, id) => {
    const { name, text, settings: chosen, drawing, notes } = readPiece(from);
    forget();
    Object.assign(settings(), chosen);
    st.text = text; // with its line breaks, whatever the words are
    $('own').value = Object.hasOwn(WORDS, text) ? '' : text;
    tell('');
    replay();
    open = id ? { id, was: current(name) } : null;
    const older =
      drawing < DRAWING && 'It was written with an earlier version of the drawing, so it may look a little different.';
    say([`Opened ${name}.`, ...notes, older].filter(Boolean).join(' '));
    sync();
  };
  const keep = (id) =>
    attempt(() => {
      settle();
      const piece = current(id && nameOf(id)),
        model = models[st.view === 'two' && st.slot === 'B' ? 1 : 0];
      open = { id: kept.keep(piece, { id, picture: picture(model, settings()) }), was: piece };
      say(`Saved ${piece.name} in this browser.`);
      sync();
    });
  // says whether there is anything to save. It is asked at every movement of a slider, so it leaves the shelf alone
  show.changed = () => {
    if (!models.length) return;
    const changed = open && !same(open.was, current());
    $('keep').textContent = open ? (changed ? 'Save the changes' : 'Saved') : 'Save this piece';
    $('keep').disabled = !!open && !changed;
    $('keepcopy').hidden = !changed;
  };
  let drawnFor = '';
  show.saved = () => {
    const all = kept.all();
    if (open && !all.some((o) => o.id === open.id)) open = null;
    if (!open) {
      // after a reload, or by chance, it may be one of them
      const now = current(),
        found = all.find((o) => same(o.piece, now));
      if (found) open = { id: found.id, was: now };
    }
    show.changed();
    $('forget').hidden = !open;
    const key = all.map((o) => o.id + o.saved).join() + open?.id;
    if (key === drawnFor) return;
    drawnFor = key;
    $('shelf').replaceChildren(
      ...all.map((o) => {
        const button = document.createElement('button'),
          name = document.createElement('span');
        name.textContent = o.piece.name;
        if (/^data:image\//.test(o.picture)) {
          const image = new Image();
          Object.assign(image, { src: o.picture, alt: '' });
          button.append(image);
        }
        button.append(name);
        button.onclick = () => attempt(() => put(o.piece, o.id));
        button.setAttribute('aria-pressed', String(o.id === open?.id));
        return button;
      }),
    );
  };
  $('keep').onclick = () => keep(open?.id);
  $('keepcopy').onclick = () => keep();
  $('forget').onclick = () =>
    attempt(() => {
      const gone = kept.get(open.id);
      kept.remove(gone.id);
      open = null;
      say(`Removed ${gone.piece.name}.`, () =>
        attempt(() => {
          kept.keep(gone.piece, gone);
          say(`${gone.piece.name} is back.`);
          sync();
        }),
      );
      sync();
    });
  $('tofile').onclick = () => {
    settle();
    const piece = current(open && nameOf(open.id)),
      link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(piece, null, 2) + '\n'], { type: 'application/json' }));
    link.download = `${piece.name}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  $('fromfile').onclick = () => $('file').click();
  $('file').onchange = async ({ target }) => {
    const text = await target.files[0]?.text();
    target.value = ''; // so that the same file can be opened again
    if (text) attempt(() => put(text));
  };

  show.hands = choices('hands', WRITING, (key) => {
    take();
    if (key === 'music' && !musical()) {
      [words, hand] = [st.text, settings().hand];
      st.text = ODE;
      $('own').value = '';
    } else if (key !== 'music' && musical()) {
      st.text = words;
      $('own').value = '';
    }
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
  // Advice about the ink and paper shares the line under the text box. Once given, it is kept true: sync() and the sliders
  // ask again, and it goes when it no longer holds. A message about anything else is left alone
  const help = $('hint').textContent; // what is there to begin with, which advice may take the place of
  let given = '',
    choosing = ''; // which version's paper was the last thing chosen
  const advise = (picked) => {
    choosing = picked === 'paper' ? st.slot : '';
    tell((given = advice(settings(), !!choosing)));
  };
  show.advice = (mayStart = false) => {
    const now = $('hint').textContent,
      showing = !!given && now === given;
    if (!showing && !(mayStart && (!now || now === help))) return;
    const next = advice(settings(), showing && choosing === st.slot);
    if (showing || next) tell((given = next));
  };
  show.inks = choices(
    'inks',
    labels(INKS),
    (key) => {
      // a new colour only needs painting again, unless it changes which slot the other inks are in,
      // or runs differently
      const others = () => [holdsOf(settings()), palette(settings()).slice(1)].join(),
        before = others();
      set('ink', key);
      advise('ink');
      if (others() !== before) rebuildInPlace();
      else {
        save();
        paint();
      }
      sync();
    },
    INK_GROUPS,
  );
  show.inks2 = choices(
    'inks2',
    { none: 'Same', ...labels(INKS) },
    (key) => {
      set('ink2', key);
      rebuildInPlace();
      sync();
    },
    INK_GROUPS,
  );
  show.inks3 = choices(
    'inks3',
    { none: 'Same', ...labels(INKS) },
    (key) => {
      set('ink3', key);
      rebuildInPlace();
      sync();
    },
    INK_GROUPS,
  );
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
    ['outlines', 'shape', SHAPES],
    ['rules', 'rule', RULES],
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
    advise('paper');
    rebuildInPlace();
    sync();
  });
  const inPlace = (key, value) => {
    set(key, value);
    show.advice(true);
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
      show.advice(true);
      save();
      if (!playing) paint();
    }),
  ];
  const any = (choices) => choices[Math.floor(Math.random() * choices.length)];
  // the words, the hand and the ink stay as they are, and everything round them is new
  $('surprise').onclick = () => {
    if (specimen()) st.text = 'Grace';
    const now = () => ['ornament', 'plan', 'theme', 'shape', 'rule'].map((key) => settings()[key]).join(),
      before = now();
    do {
      // square letters get geometry more often than not, and round ones get more that grows
      const geometric = Math.random() < SQUARE[settings().hand];
      set('ornament', geometric ? 'geometric' : 'composed');
      if (geometric) Object.assign(settings(), suggestShape(Math.random));
      else {
        set('plan', suggest(settings().hand, Math.random));
        set('theme', any(Object.keys(THEMES)));
      }
    } while (before === now());
    set('swash', any(['none', 'some', 'some', 'many']));
    set('lavish', any([0.35, 0.55, 0.75, 0.95]));
    set('arrange', 1 + Math.floor(Math.random() * FLOURISH.arrange.max));
    replay();
  };
  $('another').onclick = () => {
    if (!settings().flourish && !['composed', 'geometric'].includes(settings().ornament))
      set('flourish', FLOURISH.flourish.value);
    const next = another({ ...settings(), ...plain() }, st.text, builtFor, FLOURISH.arrange);
    if (next === null) return tell('There is only one arrangement of this. Another ornament or shape has more.');
    tell('');
    set('arrange', next);
    hold();
    showFinished();
  };
  $('join').onclick = () => {
    set('join', !settings().join);
    replay();
  };
  for (const slot of ['A', 'B'])
    $(`s${slot}`).onclick = () => {
      take();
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
    take();
    if (musical()) {
      st.text = FOX;
      $('own').value = '';
    }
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
