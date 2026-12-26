// One private Sheet per surface. The caller supplies a mounted, offscreen canvas.
// No renderer handles escape. A second request invalidates the previous revision.
import { Sheet } from './sheet.js';
import { preparePiece } from './piece.js';

function check(sheet) {
  const g = sheet.g;
  if (!g || g.isContextLost() || g.getError() !== g.NO_ERROR) throw Error('Graphics unavailable');
}

// Read the final simulation once, after advancing. No fallback to preview ink.
function verify(sheet) {
  const { g, W, H } = sheet;
  const rgba = new Float32Array(W * H * 4);
  g.bindFramebuffer(g.READ_FRAMEBUFFER, sheet.T[sheet.k].f);
  try {
    g.readBuffer(g.COLOR_ATTACHMENT0);
    g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, rgba);
    check(sheet);
  } finally {
    g.bindFramebuffer(g.READ_FRAMEBUFFER, null);
  }
  let mass = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i] !== 0 || rgba[i + 2] !== 0) throw Error('Ink still wet or water data invalid');
    mass += rgba[i + 1] + rgba[i + 3];
  }
  if (!Number.isFinite(mass) || mass <= 0) throw Error('No measurable pigment');
  return mass;
}

export function createFinisher(canvas) {
  const sheet = new Sheet(canvas);
  let revision = 0;
  function cancel() {
    revision++;
  }
  async function render(piece, { width, height, cells, scale = 0.9, signal, onStatus = () => {} }) {
    const id = ++revision;
    const guard = () => {
      if (signal?.aborted || id !== revision) throw new DOMException('Render cancelled', 'AbortError');
    };
    const report = (phase, progress) => {
      guard();
      onStatus({ phase, progress });
      guard();
    };
    report('preparing', 0);
    if (
      ![width, height, cells].every((n) => Number.isSafeInteger(n) && n > 0) ||
      !Number.isFinite(scale) ||
      !(scale > 0 && scale <= 1) ||
      Math.abs(width / height - piece.aspect) > 1e-6
    )
      throw RangeError('Choose a target matching the saved page');
    const { model, settings, finish } = preparePiece(piece);
    const flat = finish === 'flat-v1',
      dry = finish === 'verified-dry-v1';
    check(sheet);
    if (!flat && !sheet.canSim) throw Error('Ink simulation unavailable');
    const [maxW, maxH] = sheet.g.getParameter(sheet.g.MAX_VIEWPORT_DIMS);
    if (width > maxW || height > maxH) throw RangeError('Target exceeds the device viewport');
    const d = Math.min(3, devicePixelRatio || 1);
    canvas.style.width = width / d + 'px';
    canvas.style.height = height / d + 'px';
    if (!canvas.clientWidth || !canvas.clientHeight) throw Error('Render surface must be mounted');
    sheet.budget = cells;
    sheet.set(model, settings);
    const end = model.dur + (dry ? settings.dry * 2.4 + 1.1 : 3);
    if (!flat) {
      let remaining;
      do {
        guard();
        remaining = sheet.advance(end, 24);
        check(sheet);
        if (!sheet.canSim) throw Error('Ink simulation unavailable');
        report('simulating', Math.min(1, sheet.simT / end));
        if (remaining >= 0.002) await new Promise(requestAnimationFrame);
      } while (remaining >= 0.002);
    }
    report('checking', 1);
    const pigment = dry ? verify(sheet) : null;
    if (sheet.draw(end, 'ink', 'whole', flat, scale) && !flat) throw Error('Incomplete render');
    check(sheet);
    if (!flat && !sheet.canSim) throw Error('Ink simulation unavailable');
    // Snapshot before yielding. The live WebGL buffer need not survive a repaint.
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    out.getContext('2d').drawImage(canvas, 0, 0, width, height);
    report('encoding', 1);
    const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/png'));
    guard();
    if (!blob) throw Error('PNG encoding failed');
    const grid = flat ? null : [sheet.W, sheet.H];
    report('ready', 1);
    return { blob, width, height, grid, pigment, finish, time: end };
  }
  return { render, cancel };
}
