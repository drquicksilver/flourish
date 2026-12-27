// Sheet: runs the ink simulation on a canvas and draws it.
import { coarser, inkGrid, stepOf } from './grid.js';
import { frame } from './camera.js';
import { STEP as LONG, countUpTo, nibAngle, nibCorners } from './geometry.js';
import { paperTile } from './paper.js';
import { penAt } from './performance.js';
import { holdsOf, paints, paperOf } from './settings.js';
import { tint } from './tint.js';
import { FILM, FLAT, GEO, GEO_TINT, QUAD, SHOW, STEP as INK_STEP } from './shaders.js';

export class Sheet {
  // budget is the most grid cells the ink may use; changing it takes effect when the grid is next laid out
  constructor(cv, budget = 2e6) {
    this.cv = cv;
    this.budget = budget;
    const g = (this.g = cv.getContext('webgl2', { antialias: true, alpha: false }));
    if (!g) return;
    this.canSim = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
    this.gridLimit = Math.min(
      4096,
      g.getParameter(g.MAX_TEXTURE_SIZE),
      g.getParameter(g.MAX_RENDERBUFFER_SIZE),
      ...g.getParameter(g.MAX_VIEWPORT_DIMS),
    );
    const mk = (v, f) => {
      const p = g.createProgram();
      for (const [t, s] of [
        [g.VERTEX_SHADER, v],
        [g.FRAGMENT_SHADER, f],
      ]) {
        const o = g.createShader(t);
        g.shaderSource(o, s);
        g.compileShader(o);
        if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o));
        g.attachShader(p, o);
      }
      g.bindAttribLocation(p, 0, 'a');
      g.bindAttribLocation(p, 1, 'tint');
      g.linkProgram(p);
      const u = {},
        n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const a = g.getActiveUniform(p, i);
        u[a.name] = g.getUniformLocation(p, a.name);
      }
      return { p, u };
    };
    this.flat = mk(GEO, FLAT);
    this.film = mk(GEO_TINT, FILM);
    this.step = mk(QUAD, INK_STEP);
    this.show = mk(QUAD, SHOW);
    this.a = g.createBuffer();
    this.b = g.createBuffer();
    this.tint = g.createBuffer();
    this.qd = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, this.qd);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    this.P = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, this.P);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    this.T = [];
    this.simT = 0;
    this.k = 0;
  }
  // the paper that is chosen now, with its texture ready to use
  paper() {
    const g = this.g,
      paper = paperOf(this.p.paper),
      { data, size, nibs } = paperTile(paper.pulp);
    if (this.pulp !== paper.pulp) {
      this.pulp = paper.pulp;
      g.bindTexture(g.TEXTURE_2D, this.P);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, size, size, 0, g.RGBA, g.UNSIGNED_BYTE, data);
      g.generateMipmap(g.TEXTURE_2D);
    }
    return { ...paper, across: nibs };
  }
  set(m, p) {
    this.m = m;
    this.p = p;
    this.page = [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2, 0.52 / Math.max(6, (m.x1 - m.x0) / 2, (m.y1 - m.y0) / 2)];
    const g = this.g;
    if (!g) return;
    g.bindBuffer(g.ARRAY_BUFFER, this.a);
    g.bufferData(g.ARRAY_BUFFER, m.verts, g.STATIC_DRAW);
    g.bindBuffer(g.ARRAY_BUFFER, this.tint);
    g.bufferData(g.ARRAY_BUFFER, m.tints, g.STATIC_DRAW);
    this.stale = true;
  }
  // lay out a grid over the writing, in paper coordinates, so the camera can move freely
  grid() {
    const g = this.g,
      m = this.m,
      org = [m.x0 - 1, m.y0 - 0.8],
      ext = [m.x1 - m.x0 + 2, m.y1 - m.y0 + 1.6];
    const { W, H, dens } = inkGrid(ext, this.p.bleed, this.budget, this.gridLimit, coarser(paperOf(this.p.paper)));
    this.dens = dens;
    this.org = org;
    this.ext = ext;
    if (this.W !== W || this.H !== H) {
      for (const o of this.T) {
        g.deleteTexture(o.t);
        g.deleteTexture(o.c);
        g.deleteTexture(o.i);
        g.deleteFramebuffer(o.f);
      }
      if (this.ms) {
        g.deleteFramebuffer(this.ms.f);
        g.deleteRenderbuffer(this.ms.b);
      }
      this.W = W;
      this.H = H;
      const tex = (fl) => {
        const t = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, t);
        fl
          ? g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, W, H, 0, g.RGBA, g.HALF_FLOAT, null)
          : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null);
        for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        return t;
      };
      const ok = () => {
        if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) this.canSim = false;
      };
      this.T = [0, 1, 2].map((i) => {
        const t = tex(i < 2),
          c = i < 2 ? tex(false) : null,
          inks = i < 2 ? tex(true) : null,
          f = g.createFramebuffer();
        g.bindFramebuffer(g.FRAMEBUFFER, f);
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
        if (c) {
          g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, c, 0);
          g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT2, g.TEXTURE_2D, inks, 0);
          g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1, g.COLOR_ATTACHMENT2]);
        }
        ok();
        return { t, c, i: inks, f };
      });
      // the nib is drawn multisampled, which is where partial coverage of a cell comes from
      const b = g.createRenderbuffer(),
        f = g.createFramebuffer();
      g.bindRenderbuffer(g.RENDERBUFFER, b);
      g.renderbufferStorageMultisample(g.RENDERBUFFER, Math.min(4, g.getParameter(g.MAX_SAMPLES)), g.RGBA8, W, H);
      g.bindFramebuffer(g.FRAMEBUFFER, f);
      g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, b);
      ok();
      this.ms = { f, b };
    }
    g.disable(g.SCISSOR_TEST);
    g.clearColor(0, 0, 0, 0);
    for (const o of this.T) {
      g.bindFramebuffer(g.FRAMEBUFFER, o.f);
      g.clear(g.COLOR_BUFFER_BIT);
    }
    this.simT = 0;
    this.k = 0;
    this.stale = false;
  }
  quad() {
    const g = this.g;
    g.bindBuffer(g.ARRAY_BUFFER, this.qd);
    g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  // bring the ink up to time t; returns how far behind it still is
  advance(t, limit) {
    const g = this.g,
      m = this.m,
      p = this.p;
    if (!g || !m || !this.canSim) return 0;
    if (this.stale || t < this.simT - 0.01) this.grid();
    if (!this.canSim) return 0;
    if (t - this.simT < 0.002) return 0;
    g.activeTexture(g.TEXTURE0);
    const { W, H, dens, org, ext } = this,
      paper = this.paper(),
      { reach } = paper,
      wetFor = p.dry * 2.4 * (1 + Math.max(reach, paper.weak * 0.5)) + 1;
    const held = holdsOf(p),
      holds = [0, 1, 2, 3].map((i) => held[i] || 0);
    let left = limit;
    g.viewport(0, 0, W, H);
    g.disable(g.BLEND);
    while (t - this.simT >= 0.002 && left-- > 0) {
      const dt = stepOf(m.times, this.simT, t, LONG, m.quick, 1 / paper.steps),
        n0 = countUpTo(m.times.length, (i) => m.times[i], this.simT),
        n1 = countUpTo(m.times.length, (i) => m.times[i], this.simT + dt);
      // only the part of the sheet that can still be wet needs work
      const from = countUpTo(m.times.length, (i) => m.times[i], this.simT - wetFor);
      let a = 1e9,
        b = 1e9,
        c = -1e9,
        d = -1e9;
      for (let i = from; i < n1; i += i + 8 < n1 ? 8 : 1) {
        const x = m.verts[i * 48],
          y = m.verts[i * 48 + 1];
        a = Math.min(a, x);
        c = Math.max(c, x);
        b = Math.min(b, y);
        d = Math.max(d, y);
      }
      this.simT += dt;
      if (a > c) continue;
      const dx = W / ext[0],
        dy = H / ext[1],
        pad = 1.6 + 1.6 * Math.max(p.bleed, reach),
        X = Math.max(0, Math.floor((a - pad - org[0]) * dx)),
        Y = Math.max(0, Math.floor((b - pad - org[1]) * dy));
      g.enable(g.SCISSOR_TEST);
      g.scissor(
        X,
        Y,
        Math.min(W, Math.ceil((c + pad - org[0]) * dx)) - X,
        Math.min(H, Math.ceil((d + pad - org[1]) * dy)) - Y,
      );
      g.bindFramebuffer(g.FRAMEBUFFER, this.ms.f);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      // start a couple of steps back within the stroke, so no seam shows where one frame's ink meets the next
      let nb = n0;
      while (nb > 0 && n0 - nb < 3 && m.times[nb] - m.times[nb - 1] < 0.05) nb--;
      if (n1 > n0) {
        g.useProgram(this.film.p);
        g.uniform4f(this.film.u.v, org[0] + ext[0] / 2, org[1] + ext[1] / 2, 2 / ext[0], 2 / ext[1]);
        g.uniform1f(this.film.u.wet, p.wet);
        g.enable(g.BLEND);
        g.blendEquation(g.MAX);
        g.bindBuffer(g.ARRAY_BUFFER, this.a);
        g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
        g.bindBuffer(g.ARRAY_BUFFER, this.tint);
        g.enableVertexAttribArray(1);
        g.vertexAttribPointer(1, 1, g.FLOAT, false, 0, 0);
        g.drawArrays(g.TRIANGLES, nb * 12, (n1 - nb) * 12);
        g.disableVertexAttribArray(1);
        g.blendEquation(g.FUNC_ADD);
        g.disable(g.BLEND);
      }
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms.f);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.T[2].f);
      g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST);
      const u = this.step.u,
        sc = (dens / 40) ** 2;
      g.useProgram(this.step.p);
      g.bindFramebuffer(g.FRAMEBUFFER, this.T[1 - this.k].f);
      [this.T[this.k].t, this.T[2].t, this.P, this.T[this.k].c, this.T[this.k].i].forEach((x, i) => {
        g.activeTexture(g.TEXTURE0 + i);
        g.bindTexture(g.TEXTURE_2D, x);
      });
      g.uniform1i(u.S, 0);
      g.uniform1i(u.N, 1);
      g.uniform1i(u.P, 2);
      g.uniform1i(u.C, 3);
      g.uniform1i(u.I, 4);
      const slot = n1 > n0 ? m.slots[n1 - 1] : 0;
      g.uniform4f(u.slot, ...[0, 1, 2, 3].map((i) => +(i === slot)));
      g.uniform4f(u.second, 0, 1, 0, 0);
      g.uniform4f(u.held, ...holds);
      g.uniform1f(u.tick, this.simT % 7);
      g.uniform2f(u.e, 1 / W, 1 / H);
      g.uniform2f(u.org, ...org);
      g.uniform2f(u.ext, ...ext);
      g.uniform1f(u.dt, dt);
      g.uniform1f(u.kf, Math.min(0.22, 6.5 * sc * dt));
      g.uniform1f(u.kp, Math.min(0.5 - 0.37 * reach, (0.5 + 22 * p.bleed) * (1 + reach) * sc * dt));
      g.uniform1f(u.carried, paper.carry);
      g.uniform2f(u.grain, ...paper.grain);
      for (const k of ['across', 'reach', 'weak', 'pool', 'between']) g.uniform1f(u[k], paper[k]);
      for (const k of ['tooth', 'soak', 'bleed', 'dry']) g.uniform1f(u[k], p[k]);
      this.quad();
      this.k = 1 - this.k;
    }
    g.disable(g.SCISSOR_TEST);
    g.activeTexture(g.TEXTURE0);
    return t - this.simT;
  }
  // the inks in use, by slot: up to four on one sheet
  inks() {
    const inks = paints(this.p);
    return [0, 1, 2, 3].map((i) => inks[i] || inks[0]);
  }
  background() {
    return getComputedStyle(this.cv.parentElement)
      .backgroundColor.match(/[\d.]+/g)
      .slice(0, 3)
      .map((v) => v / 255);
  }
  poly(P, c) {
    const g = this.g,
      f = [];
    for (let i = 1; i < P.length - 1; i++) for (const q of [P[0], P[i], P[i + 1]]) f.push(q[0], q[1], 0, 0);
    g.useProgram(this.flat.p);
    g.bindBuffer(g.ARRAY_BUFFER, this.b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(f), g.DYNAMIC_DRAW);
    g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
    g.uniform4fv(this.flat.u.c, c);
    g.uniform1f(this.flat.u.m, 0);
    g.drawArrays(g.TRIANGLES, 0, f.length / 4);
  }
  // returns true while the ink still has catching up to do
  draw(t, show, cam, busy) {
    const g = this.g,
      m = this.m,
      p = this.p;
    if (!g || !m) return false;
    const w = this.cv.clientWidth,
      h = this.cv.clientHeight,
      d = Math.min(3, devicePixelRatio || 1);
    if (!w) return false;
    if (this.cv.width !== Math.round(w * d) || this.cv.height !== Math.round(h * d)) {
      this.cv.width = Math.round(w * d);
      this.cv.height = Math.round(h * d);
    }
    let lag = 0;
    const sim = show === 'ink' && this.canSim;
    if (sim) lag = busy ? 1 : this.advance(t, 60);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, this.cv.width, this.cv.height);
    const { x: cx, y: cy, scale: S } = frame(m, t, cam, w, h);
    const V = [cx, cy, (2 * S) / w, (2 * S) / h],
      flat = () => {
        g.useProgram(this.flat.p);
        g.uniform4f(this.flat.u.v, ...V);
      };
    g.activeTexture(g.TEXTURE0);
    const paper = show === 'ink' ? this.paper() : null;
    flat();
    const ang = (p.light * Math.PI) / 180,
      Lx = Math.cos(ang),
      Ly = Math.sin(ang),
      wet = sim && lag < 0.6;
    g.disable(g.BLEND);
    if (show === 'ink') {
      const u = this.show.u;
      g.useProgram(this.show.p);
      [wet ? this.T[this.k].t : null, this.P, wet ? this.T[this.k].c : null, wet ? this.T[this.k].i : null].forEach(
        (x, i) => {
          g.activeTexture(g.TEXTURE0 + i);
          g.bindTexture(g.TEXTURE_2D, x);
        },
      );
      g.uniform1i(u.S, 0);
      g.uniform1i(u.P, 1);
      g.uniform1i(u.C, 2);
      g.uniform1i(u.I, 3);
      g.uniform2f(u.org, ...(this.org || [0, 0]));
      g.uniform2f(u.ext, ...(wet ? this.ext : [1e-6, 1e-6]));
      g.uniform2f(u.cen, cx, cy);
      g.uniform2f(u.half_, w / S / 2, h / S / 2);
      const inks = this.inks();
      const four = (name, of) => g.uniform4fv(u[`${name}[0]`], inks.flatMap(of));
      four('K', (ink) => [...ink.absorb, ink.pale]);
      four('body', (ink) => [...(ink.body || [0, 0, 0]), ink.opaque || 0]);
      four('glint', (ink) => [...(ink.glint || [0, 0, 0]), ink.scatter || 0]);
      four('turn', (ink) => (ink.turn ? [...ink.turn, 1] : [0, 0, 0, 0]));
      four('sheen', (ink) => ink.sheen || [0, 0, 1, 0]);
      g.uniform3f(u.base, ...paper.colour);
      g.uniform3f(u.stain, ...paper.stain);
      for (const k of ['across', 'cloud', 'fibre', 'finish', 'shed']) g.uniform1f(u[k], paper[k]);
      g.uniform4f(u.rule, m.lay.pitch, m.lay.rows - 1, m.xh, m.lay.unruled ? 0 : p.lines);
      g.uniform1f(u.tooth, p.tooth);
      g.uniform1f(u.soak, p.soak);
      g.uniform1f(u.strength, p.dark);
      // the eye leans a little way after the camera
      const [ex, ey, near] = this.page;
      g.uniform3f(u.eye, ex + (cx - ex) * 0.25, ey + (cy - ey) * 0.25, near);
      g.uniform1f(u.px, 1 / S);
      g.uniform2f(u.L, Lx, Ly);
      this.quad();
      g.activeTexture(g.TEXTURE0);
    } else {
      const pc = this.background();
      g.clearColor(...pc, 1);
      g.clear(g.COLOR_BUFFER_BIT);
    }
    g.enable(g.BLEND);
    g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    flat();
    const X = w / S,
      px = 1 / S;
    if (show !== 'ink')
      for (let l = 0; l < m.lay.rows; l++)
        for (const y of [-l * m.lay.pitch, m.xh - l * m.lay.pitch])
          this.poly(
            [
              [cx - X, y - px / 2],
              [cx + X, y - px / 2],
              [cx + X, y + px / 2],
              [cx - X, y + px / 2],
            ],
            [0.45, 0.55, 0.95, 0.55],
          );
    if (show === 'flat' || show === 'speed' || (show === 'ink' && !wet)) {
      const n = countUpTo(m.times.length, (i) => m.times[i], t),
        flatInk = (ink) => tint(ink, p.paper, p.dark).map((v) => v ** (1 / 2.2)),
        colours = show === 'ink' ? this.inks().map(flatInk) : null,
        // a nib with both inks on it is shown as their average
        shade = (i) => Math.round((m.tints[i * 12] + m.tints[i * 12 + 1] + m.tints[i * 12 + 2]) * 2) / 6,
        colourOf = (i) => colours[m.slots[i]].map((v, k) => v + (colours[1][k] - v) * shade(i));
      g.bindBuffer(g.ARRAY_BUFFER, this.a);
      g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
      g.uniform1f(this.flat.u.m, show === 'speed' ? 1 : 0);
      // one run of steps for each change of ink
      for (let i = 0; i < n;) {
        let j = i + 1;
        while (j < n && (!colours || (m.slots[j] === m.slots[i] && shade(j) === shade(i)))) j++;
        g.uniform4f(this.flat.u.c, ...(colours ? colourOf(i) : [0.047, 0.047, 0.063]), 1);
        g.drawArrays(g.TRIANGLES, i * 12, (j - i) * 12);
        i = j;
      }
    }
    if (t < m.dur) {
      const [x, y, z, , , tw] = penAt(m, t);
      if (show === 'ink') this.pen(x, y, z, Lx, Ly, tw || 0);
      else {
        const shape =
            show === 'dot'
              ? Array.from({ length: 28 }, (_, i) => [
                  Math.cos((i * Math.PI) / 14) * 0.3,
                  Math.sin((i * Math.PI) / 14) * 0.3,
                ])
              : nibCorners(nibAngle(p), 1.06, 0.2),
          k = 1 + z * 0.18,
          mv = (ox, oy) => shape.map((q) => [x + ox + q[0] * k, y + oy + q[1] * k]);
        if (z > 0.02) this.poly(mv(0.3 * z, -0.35 * z), [0, 0, 0.1, 0.16]);
        this.poly(mv(0, z * 0.25), [1, 0.3, 0.16, 1]);
      }
    }
    return lag > 0.004;
  }
  // a steel nib in a dark holder, leaning back to the lower right, with a shadow that parts from it as it lifts
  pen(x, y, z, Lx, Ly, tw) {
    const pointed = this.p.hand === 'script',
      square = this.p.hand === 'deco', // held level, and as wide as a stem
      a = pointed ? 0.65 : square ? 0.12 : nibAngle(this.p, tw),
      c = Math.cos(a),
      s = Math.sin(a),
      turn = (u, v) => [u * c + v * s, u * s - v * c],
      P = (A, ox, oy, col) =>
        this.poly(
          A.map(([u, v]) => {
            // a script nib is the same shape drawn in to a point
            const q = turn(pointed ? u * Math.min(0.8, 0.08 + v / 2.2) : square ? u * 0.75 : u, v);
            return [x + ox + q[0], y + oy + q[1]];
          }),
          col,
        );
    const nib = [
        [-0.5, 0],
        [0.5, 0],
        [0.47, 1.1],
        [0.3, 2.5],
        [-0.3, 2.5],
        [-0.47, 1.1],
      ],
      hold = [
        [-0.36, 2.3],
        [0.36, 2.3],
        [0.62, 5],
        [0.7, 16],
        [-0.7, 16],
        [-0.62, 5],
      ];
    for (const [A, k] of [
      [hold, 2.2],
      [nib, 0.8],
    ])
      P(A, -Lx * (0.12 * k + z * 0.9), -Ly * (0.12 * k + z * 0.9), [0.05, 0.04, 0.1, 0.2]);
    const oy = z * 0.35;
    P(hold, 0, oy, [0.13, 0.1, 0.12, 1]);
    P(
      [
        [-0.3, 2.5],
        [-0.06, 2.4],
        [-0.1, 16],
        [-0.52, 16],
        [-0.5, 5],
      ],
      0,
      oy,
      [0.27, 0.21, 0.24, 1],
    );
    P(nib, 0, oy, [0.56, 0.58, 0.62, 1]);
    P(
      [
        [-0.46, 0.08],
        [-0.1, 0.08],
        [-0.06, 2.5],
        [-0.27, 2.5],
        [-0.43, 1.1],
      ],
      0,
      oy,
      [0.82, 0.84, 0.87, 1],
    );
    P(
      [
        [-0.02, 0.0],
        [0.02, 0.0],
        [0.02, 1.5],
        [-0.02, 1.5],
      ],
      0,
      oy,
      [0.12, 0.12, 0.16, 1],
    );
    P(
      [
        [-0.09, 1.5],
        [0, 1.4],
        [0.09, 1.5],
        [0.09, 1.66],
        [0, 1.76],
        [-0.09, 1.66],
      ],
      0,
      oy,
      [0.12, 0.12, 0.16, 1],
    );
  }
}
