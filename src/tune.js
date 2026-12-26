// Reads a typed tune. The notes are written as in ABC notation, which folk musicians have used for years:
//   C D E F G A B c d e f g a b   the notes from middle C up, then c' and so on, or C, and so on below it
//   A A2 A3 A4 A6 A8              a quaver, crotchet, dotted crotchet, minim, dotted minim and semibreve
//   A/ A// A3/2                   a semiquaver, a demisemiquaver and a dotted quaver
//   AB cd                         notes that touch are joined by a beam
//   ^A _A =A   z   [CEG]          a sharp, flat or natural; a rest; a chord
//   (3ABC   (AB)   A-A   A>B      a triplet, a slur, a tie, and a dotted pair
//   .A HA                         a staccato dot and a pause
//   | || |] |: :|   $             bar lines, repeats, and the start of a new line
// Before them, up to a colon, come the clef, the key and the time, any of which can be left out. After an & comes a
// second stave:   treble G 3/4: d2 GA Bc | d2 G2 G2 & bass: B,6 | G,6

export const TUNE_LENGTH = 400;
export const ODE =
  'treble D 4/4: F2 F2 G2 A2 | A2 G2 F2 E2 | D2 D2 E2 F2 | F3 E E4 & bass: [D,A,]8 | [E,A,]8 | [D,A,]4 [A,,A,]4 | [A,,A,]8';
const HEADER = /^\s*(treble|bass)?\s*(?:([A-G])([b#♭♯]?)(m?))?\s*(\d{1,2}\/\d{1,2}|C\|?)?\s*:(?!\|)/;
export const isTune = (text) => HEADER.test(text) && HEADER.exec(text)[0].trim() !== ':';

// only what the reader knows. The words before a colon are the only ones there can be
export const cleanTune = (v) =>
  String(v)
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/[^A-Za-z0-9#:|[\]()/^_=,'.\-<>$&\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TUNE_LENGTH);

const STEPS = 'CDEFGAB';
const FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
function signature(note, change, minor) {
  let n = FIFTHS[note] + (change === '#' ? 7 : change === 'b' ? -7 : 0) - (minor ? 3 : 0);
  if (n > 7) n -= 12; // a key nobody writes, as its twin
  if (n < -7) n += 12;
  return n;
}

// a length, in quavers, as notes that exist: a plain one and its dots, or several tied together
const BASES = [16, 8, 4, 2, 1, 0.5, 0.25, 0.125];
export function spell(length) {
  const out = [];
  let left = Math.min(64, length);
  while (left > 0.1249 && out.length < 8) {
    const base = BASES.find((b) => b <= left + 1e-6) || 0.125,
      dots = Math.abs(left - base * 1.75) < 1e-6 ? 2 : left >= base * 1.5 - 1e-6 ? 1 : 0;
    out.push({ base, dots });
    left -= base * (2 - 2 ** -dots);
  }
  return out;
}

const TIMES = { 2: 3, 3: 2, 4: 3, 5: 4, 6: 4, 7: 4, 8: 6, 9: 8 }; // how many of the same go in the time of so many

function readPart(text, given) {
  const head = HEADER.exec(text),
    body = head ? text.slice(head[0].length) : text;
  const part = {
    clef: head?.[1] || (given ? 'bass' : 'treble'),
    key: head?.[2] ? signature(head[2], head[3], head[4]) : given?.key || 0,
    time: head?.[5] || given?.time || null,
    bars: [],
  };
  const fresh = () => ({ events: [], opens: '', closes: '', breaks: false, length: 0 });
  let bar = fresh(),
    touching = false,
    group = 0,
    tuplet = null,
    tuplets = 0,
    swing = 0, // what a > or < does to the next note
    opening = 0,
    last = null,
    tied = false;
  const slurs = [],
    done = [];
  const close = (mark) => {
    if (bar.events.length || part.bars.length === 0 || mark === '|:') {
      if (bar.events.length) {
        bar.closes = mark === '|:' ? '|' : mark;
        part.bars.push(bar);
      } else if (part.bars.length) {
        // two lines together, as in :| |:
        const before = part.bars.at(-1);
        if (mark === '|:' && !/^:/.test(before.closes) && before.closes === '') before.closes = '|';
      }
      bar = fresh();
    } else if (part.bars.length && mark !== '|') part.bars.at(-1).closes = mark;
    if (mark === '|:' || mark === '::') bar.opens = '|:';
    if (mark === '::') part.bars.length && (part.bars.at(-1).closes = ':|');
    touching = false;
  };
  const add = (length, notes, marks) => {
    let l = length * (swing || 1);
    swing = 0;
    const share = tuplet ? tuplet.share : 1,
      pieces = spell(l);
    pieces.forEach(({ base, dots }, i) => {
      if (!touching || !notes.length) group++;
      const e = {
        at: bar.length,
        length: base * (2 - 2 ** -dots) * share,
        base,
        dots,
        notes: notes.map((n) => ({ ...n, sign: i ? null : n.sign })),
        group,
        tuplet: tuplet?.id || 0,
        many: tuplet?.many || 0,
        dot: marks.includes('.') && !i,
        pause: marks.includes('H') && i === pieces.length - 1,
        tied: tied || i > 0, // to the one before
        ties: i < pieces.length - 1,
        slurs: [],
      };
      if (!notes.length) group++;
      tied = false;
      if (!i) for (; opening; opening--) slurs.push(e);
      bar.length += e.length;
      bar.events.push(e);
      last = e;
      touching = true;
    });
    if (tuplet && --tuplet.left <= 0) tuplet = null;
  };
  const lengthOf = (n, over) => {
    let l = n ? +n : 1;
    if (over) {
      const by = over.replace(/\//g, '');
      l /= by ? +by : 2 ** over.length;
    }
    return Math.min(64, Math.max(0.125, l || 1));
  };
  const noteOf = ([, sign, letter, marks]) => ({
    step: (/[a-z]/.test(letter) ? 5 : 4) * 7 + STEPS.indexOf(letter.toUpperCase()) + [...marks].reduce((a, m) => a + (m === ',' ? -7 : 7), 0), // prettier-ignore
    sign: { '^': 'sharp', '^^': 'double', _: 'flat', __: 'flats', '=': 'natural' }[sign] || null,
  });
  const NOTE = /^(\^\^|\^|__|_|=)?([A-Ga-g])([,']{0,3})/;
  for (let i = 0; i < body.length;) {
    const rest = body.slice(i);
    let m;
    if ((m = /^\s+/.exec(rest))) touching = false;
    else if ((m = /^(\|\]|\|\||\|:|:\|:|::|:\||\|)/.exec(rest))) close(m[0] === ':|:' ? '::' : m[0]);
    else if ((m = /^\$/.exec(rest))) (bar.events.length ? bar : part.bars.at(-1) || bar).breaks = true;
    else if ((m = /^\(([2-9])/.exec(rest)))
      tuplet = { id: ++tuplets, many: +m[1], left: +m[1], share: TIMES[m[1]] / m[1] };
    else if ((m = /^\(/.exec(rest))) opening++;
    else if ((m = /^\)/.exec(rest))) {
      const from = slurs.pop();
      if (from && last && from !== last) done.push([from, last]);
    } else if ((m = /^-/.exec(rest))) {
      if (last?.notes.length) last.ties = tied = true;
    } else if ((m = /^[<>]/.exec(rest))) {
      // the pair share out their time three to one
      if (last && spell(last.base).length && !last.dots) {
        const by = m[0] === '>' ? 1.5 : 0.5,
          was = last.length;
        [last.base, last.dots] = m[0] === '>' ? [last.base, 1] : [last.base / 2, 0];
        last.length *= by;
        bar.length += last.length - was;
        swing = 2 - by;
      }
      touching = true;
    } else if ((m = /^([.H]*)\[([^\]|]*)\](\d{0,2})(\/+\d{0,2})?/.exec(rest))) {
      const notes = [];
      for (let k = m[2]; k;) {
        const n = NOTE.exec(k);
        if (n && notes.length < 6) notes.push(noteOf(n));
        k = k.slice(n ? n[0].length : 1);
      }
      const only = notes.filter((n, j) => notes.findIndex((o) => o.step === n.step) === j);
      if (only.length) add(lengthOf(m[3], m[4]), only.sort((a, b) => a.step - b.step), m[1]); // prettier-ignore
    } else if ((m = /^([.H]*)(\^\^|\^|__|_|=)?([A-Ga-g])([,']{0,3})(\d{0,2})(\/+\d{0,2})?/.exec(rest)))
      add(lengthOf(m[5], m[6]), [noteOf([0, m[2], m[3], m[4]])], m[1]);
    else if ((m = /^H?z(\d{0,2})(\/+\d{0,2})?/.exec(rest))) add(lengthOf(m[1], m[2]), [], m[0][0] === 'H' ? 'H' : '');
    else m = [rest[0]]; // anything else is passed over
    i += m[0].length;
  }
  if (bar.events.length) part.bars.push(bar);
  part.slurs = done;
  return part;
}

export function readTune(text) {
  const parts = [];
  for (const one of String(text).split('&').slice(0, 2)) parts.push(readPart(one, parts[0]));
  const many = Math.max(1, ...parts.map((part) => part.bars.length));
  for (const part of parts)
    while (part.bars.length < many) part.bars.push({ events: [], opens: '', closes: '', breaks: false, length: 0 });
  // an empty bar has a rest that fills it
  for (const part of parts)
    part.bars.forEach((bar, i) => {
      if (bar.events.length) return;
      bar.length = Math.max(1, ...parts.map((o) => o.bars[i].length));
      bar.events.push({
        at: 0,
        length: bar.length,
        base: 8,
        dots: 0,
        notes: [],
        group: -1,
        tuplet: 0,
        slurs: [],
        whole: true,
      });
    });
  return parts;
}

// what was typed, as a tune. Without a heading it is for the treble clef
export const asTune = (v) => {
  const text = cleanTune(v);
  return !/[A-Ga-gz]/.test(text) ? '' : isTune(text) ? text : `treble: ${text}`.slice(0, TUNE_LENGTH);
};
const KEYS = { '-7': 'C♭', '-6': 'G♭', '-5': 'D♭', '-4': 'A♭', '-3': 'E♭', '-2': 'B♭', '-1': 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F♯', 7: 'C♯' }; // prettier-ignore
// something to call it by
export function tuneName(text) {
  const head = HEADER.exec(text) || [],
    minor = head[2] && head[4],
    key = head[2] ? signature(head[2], head[3], head[4]) : 0;
  return minor ? `Tune in ${head[2]}${{ '#': '♯', b: '♭' }[head[3]] || ''} minor` : `Tune in ${KEYS[key]}`;
}
