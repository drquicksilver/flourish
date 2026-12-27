// Paper: a repeating tile for each kind. R tooth height, G fibres, B cloudiness of the pulp, A how well it is sized:
// where that is less than 1 there is a spot, a pore or a fleck, and on some papers ink sinks in there.
// Every tile has the same detail; the big ones only take longer to repeat.
export const TILE = 512,
  TILE_NIBS = 11;
const TAU = Math.PI * 2,
  clamp = (v) => Math.min(1, Math.max(0, v)),
  tiles = {};

// Each recipe says which fibres to scatter, [how many, shortest, extra length, bend, thinnest, extra width, faintest,
// extra strength, direction, spread], and may then rework the four layers. `big` tiles are twice as wide
const PULPS = {
  wove: { fibres: [[1500, 14, 46, 26, 0.8, 1.7, 0.12, 0.3]] },
  laid: {
    big: true,
    fibres: [[5000, 12, 36, 24, 0.8, 1.4, 0.1, 0.25]],
    finish({ tooth, cloud, size, noise }) {
      const wander = noise(6),
        uneven = noise(30);
      each(size, (i, x, y) => {
        // 40 wires to the tile, and two of the chains that hold them
        const wire = Math.cos(TAU * ((y / size) * 40 + (wander[i] - 0.5) * 0.7)),
          chain = Math.exp(-5000 * (((((x + wander[i] * 14) / size) * 2) % 1) - 0.5) ** 2);
        tooth[i] = clamp(tooth[i] * 0.45 + 0.28 + wire * (0.2 + 0.14 * uneven[i]) - chain * 0.25);
        cloud[i] = clamp(cloud[i] + wire * 0.14 - chain * 0.4);
      });
    },
  },
  vellum: {
    big: true,
    fibres: [],
    finish({ tooth, cloud, sized, size, noise, rnd, dots }) {
      const broad = noise(5),
        vein = noise(9),
        fine = noise(300),
        where = noise(8);
      // the pores hair grew from, in loose groups of three
      const pores = [];
      for (let n = 0; n < 2600; n++) {
        const x = rnd() * size,
          y = rnd() * size;
        if (where[(y | 0) * size + (x | 0)] < 0.45) continue;
        for (let k = 0; k < 3; k++) pores.push([x + k * 5 + rnd() * 2, y + k * 2 + rnd() * 2, 0.7 + rnd() * 0.7]);
      }
      const pore = dots(pores);
      each(size, (i) => {
        const line = Math.exp(-(((vein[i] - 0.5) * 22) ** 2));
        tooth[i] = clamp(0.62 + (fine[i] - 0.5) * 0.22 + (tooth[i] - 0.5) * 0.25 - pore[i] * 0.45);
        cloud[i] = clamp(broad[i] * 0.65 + cloud[i] * 0.35 - line * 0.16);
        sized[i] = 1 - pore[i] * 0.55;
      });
    },
  },
  kozo: {
    big: true,
    fibres: [
      [1700, 20, 60, 34, 0.7, 0.9, 0.04, 0.08],
      [420, 60, 160, 120, 0.7, 0.8, 0.1, 0.3],
      [300, 120, 280, 220, 1.5, 1, 0.6, 0.4],
    ],
    // the short fibres are matted, and pass damp on slowly; the long ones carry it away
    finish({ fibre, size }) {
      each(size, (i) => (fibre[i] = 0.21 + 0.79 * clamp((fibre[i] - 0.25) * 1.5)));
    },
  },
  xuan: {
    big: true,
    fibres: [[15000, 8, 26, 16, 1.2, 1.6, 0.12, 0.2]],
    // so matted that damp goes every way alike
    finish({ fibre, size }) {
      each(size, (i) => (fibre[i] = 0.5 + 0.5 * fibre[i]));
    },
  },
  papyrus: {
    big: true,
    fibres: [
      [900, 120, 420, 14, 0.8, 1.4, 0.08, 0.2, Math.PI / 2, 0.05],
      [2600, 160, 620, 12, 0.8, 1.7, 0.15, 0.45, 0, 0.035],
    ],
    finish({ tooth, fibre, cloud, sized, size, noise, rnd }) {
      const strips = (n) => Array.from({ length: n }, () => [rnd(), rnd()]),
        over = strips(7),
        under = strips(5),
        wander = noise(5),
        slub = noise(60);
      each(size, (i, x, y) => {
        const v = ((y / size) * 7 + (wander[i] - 0.5) * 0.35 + 7) % 7,
          u = ((x / size) * 5 + (wander[i] - 0.5) * 0.3 + 5) % 5,
          lap = Math.exp(-(((v % 1) * 26) ** 2)), // where one strip laps over the next
          seam = Math.exp(-(((u % 1) * 20) ** 2));
        cloud[i] = clamp(0.28 + over[v | 0][0] * 0.34 + under[u | 0][0] * 0.16 + (cloud[i] - 0.5) * 0.45 - lap * 0.25);
        tooth[i] = clamp(0.62 - fibre[i] * 0.5 + (tooth[i] - 0.5) * 0.3 - lap * 0.3 - seam * 0.12);
        sized[i] = 1 - clamp((fibre[i] - 0.72) * 2) * clamp((slub[i] - 0.5) * 4) * 0.8;
      });
    },
  },
  kraft: {
    big: true,
    fibres: [
      [5200, 16, 60, 26, 0.8, 1.5, 0.1, 0.3, 0, 0.9],
      [240, 30, 60, 30, 1.2, 1.2, 0.5, 0.4],
    ],
    finish({ sized, size, rnd, scatter }) {
      // bits of bark
      const bark = scatter([[620, 3, 13, 6, 0.8, 1.6, 0.3, 0.6]], rnd);
      each(size, (i) => (sized[i] = 1 - bark[i]));
    },
  },
  foxed: {
    big: true,
    fibres: [[6000, 14, 46, 26, 0.8, 1.7, 0.12, 0.3]],
    finish({ cloud, sized, size, noise, rnd, dots }) {
      const spots = [],
        ragged = noise(70),
        stain = noise(4);
      for (let n = 0; n < 16; n++) {
        const x = rnd() * size,
          y = rnd() * size,
          r = 9 + rnd() ** 2 * 34;
        spots.push([x, y, r]);
        for (let k = rnd() * 7; k > 0; k--)
          spots.push([x + (rnd() - 0.5) * 190, y + (rnd() - 0.5) * 190, 2.5 + rnd() * 9]);
      }
      const fox = dots(spots);
      each(size, (i) => {
        sized[i] = 1 - clamp(fox[i] * (0.7 + ragged[i] * 0.75));
        cloud[i] = clamp(cloud[i] * 0.5 + stain[i] * 0.5);
      });
    },
  },
  card: {
    big: true,
    fibres: [
      [3200, 12, 40, 26, 0.7, 0.9, 0.05, 0.16],
      [260, 26, 60, 40, 0.8, 0.6, 0.3, 0.45],
    ],
    finish({ tooth, size, noise }) {
      // the mark of the felt: small soft dimples
      const felt = noise(120),
        press = noise(44);
      each(
        size,
        (i) => (tooth[i] = clamp(0.5 + (felt[i] - 0.5) * 0.9 + (press[i] - 0.5) * 0.35 + (tooth[i] - 0.5) * 0.3)),
      );
    },
  },
  indigo: {
    big: true,
    fibres: [[3800, 14, 50, 30, 0.7, 1.1, 0.06, 0.3]],
    finish({ tooth, size, noise }) {
      // burnished in strokes, which flattens it
      const rub = noise(20);
      each(size, (i) => (tooth[i] = clamp(0.5 + (tooth[i] - 0.5) * (0.35 + 0.5 * rub[i]))));
    },
  },
};

function each(size, f) {
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) f(i, x, y);
}

// {data, size in texels, nibs across}
export function paperTile(pulp = 'wove') {
  if (tiles[pulp]) return tiles[pulp];
  const { big, fibres, finish } = PULPS[pulp],
    size = big ? TILE * 2 : TILE,
    fine = size / TILE;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const x = cv.getContext('2d', { willReadFrequently: true });
  // whatever is drawn near an edge is drawn again beyond the opposite one, so the tile repeats without a seam
  const around = (u, v, r, draw) => {
    for (const a of [u - size, u, u + size])
      for (const b of [v - size, v, v + size]) if (a > -r && b > -r && a < size + r && b < size + r) draw(a, b);
  };
  const layer = (draw) => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, size, size);
    draw();
    const { data } = x.getImageData(0, 0, size, size);
    return Float32Array.from({ length: size * size }, (_, i) => data[i * 4] / 255);
  };
  const scatter = (kinds) =>
    layer(() => {
      x.lineCap = 'round';
      for (const [many, short, extra, bend, thin, wider, faint, strong, way, spread] of kinds)
        for (let i = 0; i < many; i++) {
          const a = rnd() * size,
            b = rnd() * size,
            q = way === undefined ? rnd() * 6.283 : way + (rnd() + rnd() - 1) * spread,
            l = short + rnd() * extra,
            c = (rnd() - 0.5) * bend;
          x.strokeStyle = `rgba(255,255,255,${faint + rnd() * strong})`;
          x.lineWidth = thin + rnd() * wider;
          around(a, b, Math.max(70, short + extra + bend), (u, v) => {
            x.beginPath();
            x.moveTo(u, v);
            x.quadraticCurveTo(
              u + (Math.cos(q) * l) / 2 - Math.sin(q) * c,
              v + (Math.sin(q) * l) / 2 + Math.cos(q) * c,
              u + Math.cos(q) * l,
              v + Math.sin(q) * l,
            );
            x.stroke();
          });
        }
    });
  // soft round spots, [x, y, radius]
  const dots = (all) =>
    layer(() => {
      for (const [a, b, r] of all)
        around(a, b, r * 2, (u, v) => {
          const fade = x.createRadialGradient(u, v, 0, u, v, r * 1.6);
          fade.addColorStop(0, 'rgba(255,255,255,.85)');
          fade.addColorStop(0.45, 'rgba(255,255,255,.5)');
          fade.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = fade;
          x.fillRect(u - r * 2, v - r * 2, r * 4, r * 4);
        });
    });
  const noise = (n) => {
    const g = Float32Array.from({ length: n * n }, rnd),
      r = new Float32Array(size * size);
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const u = (i / size) * n,
          v = (j / size) * n,
          a = u | 0,
          b = v | 0,
          f = u - a,
          h = v - b,
          s = f * f * (3 - 2 * f),
          t = h * h * (3 - 2 * h),
          A = (a + 1) % n,
          B = (b + 1) % n;
        r[j * size + i] =
          (g[b * n + a] * (1 - s) + g[b * n + A] * s) * (1 - t) + (g[B * n + a] * (1 - s) + g[B * n + A] * s) * t;
      }
    return r;
  };
  const fibre = scatter(fibres),
    n1 = noise(48 * fine),
    n2 = noise(110 * fine),
    n3 = noise(230 * fine),
    c1 = noise(7 * fine),
    c2 = noise(17 * fine),
    tooth = new Float32Array(size * size),
    cloud = new Float32Array(size * size),
    sized = new Float32Array(size * size).fill(1);
  for (let i = 0; i < size * size; i++) {
    tooth[i] = clamp((n1[i] * 0.34 + n2[i] * 0.36 + n3[i] * 0.2 + fibre[i] * 0.22 - 0.5) * 1.7 + 0.5);
    cloud[i] = c1[i] * 0.6 + c2[i] * 0.4;
  }
  finish?.({ tooth, fibre, cloud, sized, size, noise, rnd, scatter, dots });
  const data = new Uint8Array(size * size * 4);
  [tooth, fibre, cloud, sized].forEach((from, k) => {
    for (let i = 0; i < size * size; i++) data[i * 4 + k] = 255 * from[i];
  });
  return (tiles[pulp] = { data, size, nibs: TILE_NIBS * fine });
}
