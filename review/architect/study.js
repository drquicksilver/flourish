import { CARDS } from '../../src/state.js';
import { defaults } from '../../src/settings.js';
import { Sheet } from '../../src/sheet.js';
import { readPiece, makePiece, preparePiece, fromBench, variation } from '../../src/piece.js';

const $ = (id) => document.getElementById(id);
const key = 'flourish-study-piece-1';
const proof = $('proof'),
  ctx = proof.getContext('2d'),
  engine = $('engine');
const d = Math.min(3, devicePixelRatio);
engine.style.width = 700 / d + 'px';
engine.style.height = 500 / d + 'px';
const sheet = new Sheet(engine, 320000);
let revision = 0,
  current,
  prepared,
  base,
  offset = 0;
const say = (message) => ($('status').textContent = message);

function invalidate() {
  revision++;
  current = prepared = null;
  for (const id of ['download', 'save', 'finish', 'vary']) $(id).disabled = true;
  ctx.clearRect(0, 0, 700, 500);
  proof.setAttribute('aria-label', 'No proof');
}
function fail(e) {
  invalidate();
  say(e.message);
}
function choose() {
  const design = $('design').value;
  const raw = $('words').value;
  if (design === 'saved') return readPiece(localStorage.getItem(key));
  if (design === 'A' || design === 'B') {
    const bench = JSON.parse(localStorage.getItem('rhythm-bench-1'));
    if (!bench?.[design]) throw Error('Set up this slot on the bench first.');
    return fromBench(bench, design, raw, 1.4, 'bounded-ink-v1');
  }
  return makePiece(raw, { ...defaults(), ...CARDS[design].set, join: false }, 1.4, 'bounded-ink-v1');
}
// Camera padding only. Do not change ink grid coordinates or the composed layout.
function draw(flat) {
  sheet.draw(prepared.model.dur + 3, 'ink', 'whole', flat, 0.9);
  ctx.drawImage(engine, 0, 0, 700, 500);
}
function preview(piece) {
  invalidate();
  if (!sheet.g || sheet.g.isContextLost()) throw Error('WebGL 2 unavailable.');
  prepared = preparePiece(piece);
  sheet.set(prepared.model, prepared.settings);
  draw(true);
  current = piece;
  proof.setAttribute('aria-label', piece.text);
  const p = piece.settings;
  say('Flat proof · ' + p.hand + ' · ' + p.plan + ' · ' + p.arrange);
  for (const id of ['save', 'finish', 'vary']) $(id).disabled = false;
}
function update(reset) {
  try {
    if (reset) {
      base = choose();
      offset = 0;
    }
    const varied = variation(base, offset);
    preview(makePiece($('words').value, varied.settings, varied.aspect, varied.finish));
  } catch (e) {
    if (reset) base = null;
    fail(e);
  }
}
$('design').onchange = () => update(true);
$('words').oninput = () => update(!base);
$('vary').onclick = () => {
  offset++;
  update(false);
};
$('save').onclick = () => {
  try {
    localStorage.setItem(key, JSON.stringify(current));
    say('Recipe saved on this device.');
  } catch (e) {
    say(e.message);
  }
};
$('load').onclick = () => {
  try {
    const saved = readPiece(localStorage.getItem(key));
    if (saved.aspect !== 1.4 || saved.finish !== 'bounded-ink-v1')
      throw Error('This study opens only 7 × 5 ink recipes.');
    preview(saved);
    base = saved;
    offset = 0;
    $('words').value = base.text;
    if (!$('saved')) {
      const option = new Option('Saved settings', 'saved');
      option.id = 'saved';
      $('design').add(option);
    }
    $('design').value = 'saved';
  } catch (e) {
    say('Could not reopen. ' + e.message);
  }
};
$('finish').onclick = () => {
  const id = revision;
  $('finish').disabled = true;
  $('download').disabled = true;
  const target = prepared.model.dur + 3;
  function batch() {
    if (id !== revision) return;
    try {
      if (!sheet.canSim || sheet.g.isContextLost()) throw Error('Simulation unavailable. No ink PNG produced.');
      const left = sheet.advance(target, 24);
      if (!sheet.canSim || sheet.g.isContextLost() || sheet.g.getError())
        throw Error('Simulation failed. No ink PNG produced.');
      if (left > 0.002) {
        say('Simulating ink · ' + Math.floor((100 * sheet.simT) / target) + '%');
        requestAnimationFrame(batch);
        return;
      }
      draw(false);
      if (!sheet.canSim || sheet.g.isContextLost() || sheet.g.getError()) throw Error('Ink display failed.');
      $('download').disabled = false;
      say('Simulated ink · three seconds after writing. May still be wet.');
    } catch (e) {
      say(e.message);
      $('finish').disabled = false;
    }
  }
  batch();
};
$('download').onclick = () => {
  const a = document.createElement('a');
  a.download = 'sheet.png';
  a.href = proof.toDataURL();
  a.click();
};
update(true);
