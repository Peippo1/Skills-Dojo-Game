// Every picture in the dojo, drawn in code. There are no image files.
// The drawing tools and Pip come from Tiny London, by the same author.

/** A small canvas with crisp, un-smoothed drawing tools. */
export class Px {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.cv = document.createElement('canvas');
    this.cv.width = w; this.cv.height = h;
    this.g = this.cv.getContext('2d');
  }
  r(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return this; }
  e(cx, cy, rx, ry, c) {
    for (let y = -Math.floor(ry); y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      if (half) this.r(cx - half, cy + y, half * 2, 1, c);
    }
    return this;
  }
  p(pts, c) {
    const ys = pts.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      pts.forEach(([x1, y1], i) => {
        const [x2, y2] = pts[(i + 1) % pts.length];
        const m = y + 0.5;
        if ((y1 <= m) !== (y2 <= m)) xs.push(x1 + ((m - y1) / (y2 - y1)) * (x2 - x1));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) this.r(xs[i], y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1, c);
    }
    return this;
  }
  l(x1, y1, x2, y2, c, t = 1) {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) this.r(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, t, t, c);
    return this;
  }
  /** Adds a one-pixel dark edge round whatever has been drawn. */
  edge(c = '#1d1230') {
    const d = this.g.getImageData(0, 0, this.w, this.h).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && d[(y * this.w + x) * 4 + 3] > 0;
    this.g.fillStyle = c;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) this.g.fillRect(x, y, 1, 1);
    }
    return this;
  }
}

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** Pip the gargoyle in training kit, looking right. @param {'stand'|'run'|'jump'} pose */
export function pip(pose, f = 0, belt = '#fffaf0') {
  const body = '#86e6bd', dark = '#3fa58c', belly = '#fff0cf', horn = '#ffe2a0', wing = '#e8609a', wingD = '#a83672';
  const s = new Px(36, 36), air = pose === 'jump';
  const y = pose === 'run' ? [0, -1, -2, 0, -1, -2][f] : pose === 'stand' ? f : 0;
  // Tail with a spade tip, then the far wing.
  s.l(11, 28 + y, 5, 30 + y, dark, 2).l(5, 30 + y, 3, 25 + y, dark, 2).p([[0, 25 + y], [7, 25 + y], [3.5, 20 + y]], wing);
  const up = air ? [-7, 5][f] : pose === 'run' ? [0, -2, -3, 0, -2, -3][f] : f;
  s.p([[13, 23 + y], [1, 18 + y + up], [3, 23 + y + up / 2], [6, 23 + y + up / 2], [8, 27 + y]], wing).l(13, 23 + y, 2, 18 + y + up, wingD);
  // Feet.
  const step = pose === 'run' ? [[5, -4], [2, -2], [-1, 1], [-4, 5], [-2, 2], [1, -1]][f] : [0, 0];
  const lift = pose === 'run' ? [[0, 2], [0, 3], [0, 1], [2, 0], [3, 0], [1, 0]][f] : air ? [2, 1] : [0, 0];
  s.r(11 + step[1], 32 - lift[1], 6, 3, dark).r(17 + step[0], 32 - lift[0], 6, 3, body).r(22 + step[0], 34 - lift[0], 1, 1, belly);
  // Body, belly and a small raised arm.
  s.e(16, 27 + y, 6, 6, body).e(14, 28 + y, 4, 5, dark).e(18, 28 + y, 4, 5, belly);
  s.l(18, 26 + y, air ? 24 : 21, (air ? 21 : 28) + y, body, 2);
  // Big head: horns, ear, muzzle.
  s.p([[11, 8 + y], [15, 6 + y], [9, 0 + y]], horn).p([[20, 6 + y], [24, 8 + y], [25, 0 + y]], horn);
  s.e(18, 14 + y, 10, 8, body).e(15, 17 + y, 7, 5, dark).e(18, 13 + y, 9, 7, body).p([[10, 11 + y], [3, 9 + y], [9, 17 + y]], dark).p([[10, 12 + y], [5, 11 + y], [9, 15 + y]], wing);
  s.e(24, 18 + y, 5, 3, belly).r(27, 15 + y, 2, 1, '#1d1230').r(22, 19 + y, 5, 1, '#1d1230').r(24, 20 + y, 1, 2, '#ffffff');
  // One large eye and a rosy cheek.
  s.e(21, 12 + y, 3, 4, '#ffffff').r(21, 11 + y, 3, 4, '#1d1230').r(21, 11 + y, 1, 1, '#ffffff').e(16, 17 + y, 2, 1, wing);
  // White jacket, headband and belt.
  s.p([[11, 23 + y], [22, 23 + y], [23, 32 + y], [10, 32 + y]], '#fffaf0').p([[11, 23 + y], [14, 23 + y], [13, 32 + y], [10, 32 + y]], '#cfc8dc').l(20, 23 + y, 16, 28 + y, '#b8b0ca').l(15, 23 + y, 17, 27 + y, '#b8b0ca');
  s.l(18, 26 + y, air ? 25 : 22, (air ? 20 : 27) + y, '#fffaf0', 3).r(air ? 25 : 23, (air ? 19 : 27) + y, 3, 3, body);
  s.r(10, 28 + y, 13, 2, belt).r(17, 30 + y, 2, 4, belt).r(20, 30 + y, 2, 3, belt);
  s.r(9, 8 + y, 18, 2, '#e8503a').r(5 - (air ? 2 : 0), 9 + y, 5, 2, '#e8503a').r(3 - (air ? 2 : 0), 11 + y + (f % 2), 4, 2, '#b8321f');
  return s.edge();
}


const eye = (s, x, y, brow = 1) => { s.e(x, y, 4, 4, '#fff8e8').r(x - 3, y, 2, 2, '#1d1230'); if (brow) s.l(x - 5, y - 3, x + 3, y - 6, '#1d1230', 2); };

// ---------- Opponents: 60 x 60, feet on the bottom edge, facing left ----------

const FOES = {
  asking(s) { // Mumble: a fog bank with a scribble for a speech bubble.
    s.e(30, 38, 24, 18, '#a9b4d8').e(18, 30, 13, 13, '#c8d2ee').e(36, 24, 16, 15, '#c8d2ee').e(48, 38, 10, 11, '#8a96c0').r(8, 48, 44, 6, '#8a96c0');
    for (let i = 0; i < 5; i++) s.e(11 + i * 10, 54, 5, 5, i % 2 ? '#a9b4d8' : '#8a96c0');
    eye(s, 26, 28, 0); eye(s, 40, 27, 0); s.r(22, 24, 8, 3, '#8a96c0').r(36, 23, 8, 3, '#8a96c0');
    for (let i = 0; i < 6; i++) s.l(22 + i * 3, 39 + (i % 2) * 3, 25 + i * 3, 39 + ((i + 1) % 2) * 3, '#3a3560', 2);
    s.r(1, 6, 18, 11, '#ffffff').p([[12, 17], [18, 17], [19, 23]], '#ffffff'); for (let i = 0; i < 5; i++) s.l(3 + i * 3, 10 + (i % 2) * 3, 6 + i * 3, 10 + ((i + 1) % 2) * 3, '#8a96c0');
  },
  context(s) { // The Hoarder: a hamster under a landslide of paper.
    const sheet = (x, y, c) => s.p([[x, y], [x + 17, y - 3], [x + 19, y + 5], [x + 2, y + 8]], c).l(x + 4, y + 2, x + 14, y, '#a9a2bd').l(x + 5, y + 5, x + 15, y + 3, '#a9a2bd');
    s.e(30, 44, 21, 16, '#d08a4a').e(27, 48, 13, 11, '#fff0cf').e(16, 57, 7, 3, '#f0a8a0').e(40, 57, 7, 3, '#f0a8a0');
    [[6, 20], [36, 20], [20, 23], [2, 13], [38, 12], [20, 14], [10, 6], [30, 5], [19, 1]].forEach(([x, y], i) => sheet(x, y, i % 3 ? '#ffffff' : '#ffe9b0'));
    s.e(29, 36, 17, 10, '#d08a4a').e(17, 40, 7, 6, '#f0b27a').e(40, 40, 7, 6, '#f0b27a').e(22, 34, 4, 4, '#fff').e(35, 34, 4, 4, '#fff').r(20, 34, 3, 3, '#1d1230').r(33, 34, 3, 3, '#1d1230').r(27, 38, 3, 2, '#7d3a3a').r(26, 42, 5, 4, '#fff'); s.r(28, 42, 1, 4, '#a9a2bd');
    sheet(3, 47, '#ffffff'); s.e(6, 50, 3, 3, '#d08a4a');
  },
  tools(s) { // Tangle: an octopus made of cables and plugs.
    const cable = (pts, c) => { for (let i = 0; i + 1 < pts.length; i++) s.l(...pts[i], ...pts[i + 1], c, 4); };
    cable([[20, 34], [8, 38], [5, 50], [12, 56]], '#e8503a'); cable([[26, 38], [18, 48], [24, 56]], '#f5b52e'); cable([[34, 38], [38, 48], [32, 55]], '#3fae6a'); cable([[42, 34], [54, 40], [50, 52], [57, 56]], '#3f86e0'); cable([[18, 26], [5, 22], [3, 10]], '#9a5cd0'); cable([[44, 26], [56, 20], [53, 8]], '#f58a2c');
    for (const [x, y] of [[1, 3], [51, 1]]) s.r(x, y, 7, 7, '#fff8e8').r(x + 1, y - 3, 1, 3, '#a5a2bd').r(x + 5, y - 3, 1, 3, '#a5a2bd'); for (const x of [9, 22, 30, 53]) s.r(x, 54, 7, 5, '#fff8e8');
    s.e(31, 24, 18, 17, '#4a4378').e(27, 20, 12, 11, '#6d64a4'); eye(s, 25, 24); eye(s, 38, 24); s.r(26, 34, 11, 3, '#1d1230').r(28, 34, 2, 2, '#fff').r(33, 34, 2, 2, '#fff').r(44, 12, 4, 4, '#8dffa0');
  },
  skills(s) { // The Copycat: a cat with an armful of identical pages.
    s.l(46, 48, 56, 40, '#e07a3a', 4).l(56, 40, 53, 28, '#e07a3a', 4).e(32, 46, 15, 13, '#f09a52').e(27, 48, 9, 10, '#fff0cf').r(18, 55, 10, 4, '#fff0cf').r(34, 55, 10, 4, '#f09a52');
    s.p([[16, 12], [19, 0], [28, 9]], '#f09a52').p([[32, 9], [42, 0], [44, 13]], '#e07a3a').e(30, 19, 16, 13, '#f09a52').e(25, 24, 9, 7, '#fff0cf'); for (const x of [27, 31, 35]) s.r(x, 6, 2, 6, '#c45a24');
    s.e(22, 18, 4, 4, '#d8f07a').e(36, 18, 4, 4, '#d8f07a').r(21, 15, 2, 7, '#1d1230').r(35, 15, 2, 7, '#1d1230').r(25, 23, 4, 2, '#d0566a').l(22, 28, 27, 26, '#1d1230').l(27, 26, 32, 28, '#1d1230');
    for (let i = 3; i >= 0; i--) { s.r(3 + i * 3, 32 - i * 3, 15, 19, i % 2 ? '#d5dcf4' : '#ffffff').r(5 + i * 3, 35 - i * 3, 10, 2, '#e8503a'); } for (let k = 0; k < 4; k++) s.r(5, 39 + k * 3, 10, 1, '#8a96c0'); s.e(17, 44, 4, 3, '#f09a52');
  },
  agents(s) { // The Contraption: nine machines' worth of toaster.
    s.r(12, 26, 36, 26, '#8d94b8').r(38, 26, 10, 26, '#656b94').r(12, 26, 36, 3, '#c8cee8').r(16, 52, 7, 7, '#4a4a70').r(37, 52, 7, 7, '#4a4a70');
    s.e(30, 41, 8, 8, '#4a4a70').e(30, 41, 5, 5, '#f5b52e').e(30, 41, 2, 2, '#4a4a70'); for (let i = 0; i < 8; i++) s.r(29 + Math.cos(i * 0.785) * 8, 40 + Math.sin(i * 0.785) * 8, 3, 3, '#4a4a70');
    s.r(18, 8, 24, 17, '#e8503a').r(34, 8, 8, 17, '#b8321f').e(25, 15, 4, 4, '#fff8e8').e(36, 15, 4, 4, '#fff8e8').r(22, 15, 3, 3, '#1d1230').r(33, 15, 3, 3, '#1d1230').r(23, 21, 13, 2, '#1d1230').l(30, 8, 30, 2, '#656b94', 2).e(30, 1, 3, 3, '#8dffa0');
    s.l(12, 32, 3, 26, '#656b94', 3).l(3, 26, 6, 16, '#656b94', 3).r(1, 8, 11, 9, '#f0c078').r(3, 10, 7, 5, '#c98a3c').l(48, 34, 57, 42, '#656b94', 3).r(53, 42, 7, 4, '#c8cee8').l(48, 28, 56, 18, '#656b94', 2).e(56, 16, 4, 4, '#3f86e0').r(14, 44, 6, 4, '#8dffa0').r(40, 33, 5, 5, '#ffd23f');
  },
  trust(s) { // Smooth Talker: a fox in a good suit.
    s.l(44, 50, 57, 38, '#e8703a', 6).e(56, 35, 5, 6, '#fff8e8').p([[17, 30], [45, 30], [49, 56], [13, 56]], '#2c3f7c').p([[36, 30], [45, 30], [49, 56], [38, 56]], '#1d2a58').p([[24, 30], [38, 30], [31, 46]], '#ffffff').p([[27, 32], [31, 34], [27, 37]], '#e8503a').p([[35, 32], [31, 34], [35, 37]], '#e8503a').r(17, 55, 11, 4, '#1d1230').r(34, 55, 11, 4, '#1d1230');
    s.p([[14, 14], [15, 0], [26, 8]], '#e8703a').p([[36, 8], [46, 0], [47, 14]], '#c4521f').p([[13, 11], [48, 11], [44, 24], [28, 32], [14, 25]], '#e8703a').p([[13, 20], [28, 20], [36, 28], [28, 32], [10, 27]], '#fff8e8').r(8, 24, 5, 4, '#1d1230');
    s.l(20, 15, 27, 16, '#1d1230', 2).l(35, 16, 42, 15, '#1d1230', 2).r(22, 17, 4, 3, '#d8f07a').r(36, 17, 4, 3, '#d8f07a').l(14, 28, 30, 27, '#1d1230').r(18, 28, 8, 2, '#fff'); s.e(38, 18, 5, 5, '#f5c542').e(38, 18, 4, 4, '#fff8e8').r(36, 17, 3, 3, '#1d1230');
    s.l(17, 36, 6, 30, '#2c3f7c', 5).e(4, 28, 3, 3, '#1d1230');
  },
  exam(s) { // The Black Box: nobody knows what's inside.
    s.p([[8, 16], [30, 6], [54, 14], [54, 48], [32, 59], [8, 50]], '#2a2548').p([[8, 16], [32, 25], [32, 59], [8, 50]], '#3d366a').p([[8, 16], [30, 6], [54, 14], [32, 25]], '#5a5196').l(32, 25, 32, 58, '#7d74bc').l(8, 16, 32, 25, '#7d74bc').l(32, 25, 54, 14, '#7d74bc');
    s.e(20, 36, 9, 9, '#8dffa0').e(20, 36, 7, 7, '#1b1830').e(18, 36, 4, 4, '#8dffa0').r(15, 34, 2, 2, '#fff'); s.r(39, 27, 8, 3, '#ffd23f').r(45, 28, 3, 7, '#ffd23f').r(41, 34, 5, 3, '#ffd23f').r(41, 36, 3, 5, '#ffd23f').r(41, 44, 3, 3, '#ffd23f');
  },
};
export function foe(id) { const s = new Px(62, 62); s.g.translate(1, 1); FOES[id](s); s.g.setTransform(1, 0, 0, 1, 0, 0); return s.edge().cv; }

// ---------- Places ----------

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function dawn(s, h, c) { for (let y = 0; y < h; y++) for (let x = 0; x < s.w; x++) { const t = Math.min(0.999, y / h) * (c.length - 1), i = Math.floor(t); s.r(x, y, 1, 1, c[t - i > (BAYER[y & 3][x & 3] + 0.5) / 16 ? i + 1 : i]); } }

function hut(s, x, y, open, w = 26) { // A small training hall with a sweeping roof.
  s.r(x - w / 2, y - 13, w, 13, open ? '#fff0cf' : '#b8b0ca').r(x + w / 2 - 6, y - 13, 6, 13, open ? '#e8c890' : '#958db0').r(x - 4, y - 10, 8, 10, open ? '#e8503a' : '#6d668c'); for (const q of [-w / 2, w / 2 - 2]) s.r(x + q, y - 13, 2, 13, '#7b3f2c');
  s.p([[x - w / 2 - 6, y - 11], [x - w / 2 + 3, y - 21], [x + w / 2 - 3, y - 21], [x + w / 2 + 6, y - 11]], open ? '#2f5f8c' : '#5c5880').r(x - w / 2 + 2, y - 23, w - 4, 3, open ? '#4a86b8' : '#7872a0').r(x - w / 2 - 8, y - 13, 5, 2, '#4a86b8').r(x + w / 2 + 3, y - 13, 5, 2, '#4a86b8');
}
function pine(s, x, y, k = 1) { s.r(x - 1, y - 4, 3, 5, '#6b3f34'); for (let i = 0; i < 3; i++) s.p([[x - 9 * k + i * 2, y - 3 - i * 6], [x + 9 * k - i * 2, y - 3 - i * 6], [x, y - 14 - i * 6]], i % 2 ? '#2c7560' : '#1f5a50'); }
function maple(s, x, y) { s.r(x - 1, y - 14, 3, 15, '#6b3f34').e(x, y - 20, 13, 9, '#d8432c').e(x - 5, y - 23, 8, 6, '#f2643d').e(x + 5, y - 17, 7, 5, '#b8321f'); }

/** Where each hall sits on the mountain, as percentages. The last is the summit. */
export const PATH = [[20, 86], [72, 77], [30, 62], [70, 49], [34, 37], [66, 27], [48, 15]];

/** The mountain. `cleared` halls and the next one are lit. */
export function mountain(w, h, lit = 7) {
  const s = new Px(w, h), X = (p) => (p * w) / 100, Y = (p) => (p * h) / 100;
  dawn(s, h, ['#ffd9a8', '#ffc0a0', '#f79a94', '#c97ba0', '#8a6cae']); s.e(X(80), Y(16), h * 0.075, h * 0.075, '#fff6dc');
  s.p([[-20, h], [X(8), Y(46)], [X(24), Y(32)], [X(40), Y(56)], [X(60), h]], '#b87aa8').p([[X(50), h], [X(78), Y(38)], [X(94), Y(26)], [w + 30, Y(60)], [w + 30, h]], '#a870a6');
  s.p([[-10, h], [-10, Y(76)], [X(14), Y(54)], [X(26), Y(34)], [X(40), Y(16)], [X(56), Y(16)], [X(72), Y(28)], [X(88), Y(54)], [w + 10, Y(70)], [w + 10, h]], '#5c7fa8').p([[X(56), Y(16)], [X(72), Y(28)], [X(88), Y(54)], [w + 10, Y(70)], [w + 10, h], [X(66), h], [X(56), Y(56)]], '#4a6a96');
  for (const [y, r] of [[93, 60], [72, 46], [56, 38]]) { s.e(X(10), Y(y), r * w / 200, h * 0.03, '#d6e2f0').e(X(90), Y(y - 7), r * w / 220, h * 0.026, '#c8d6ea'); }
  for (let i = 0; i + 1 < PATH.length; i++) { const [a, b] = PATH[i], [c, d] = PATH[i + 1], n = Math.floor(Math.hypot(X(c - a), Y(d - b)) / 7); for (let k = 1; k < n; k++) { const t = k / n; s.r(X(a + (c - a) * t) - 2, Y(b + (d - b) * t) + Math.sin(t * Math.PI) * h * 0.02, 5, 3, i + 1 < lit ? '#fff0cf' : '#8ea6c4'); } }
  const rnd = seeded(9); for (let i = 0; i < 15; i++) { const x = rnd() * 100, y = 58 + rnd() * 42; if (!PATH.some(([a, b]) => Math.abs(a - x) < 17 && Math.abs(b - y) < 11)) (i % 4 ? pine : maple)(s, X(x), Y(y), 0.9); }
  PATH.forEach(([x, y], i) => hut(s, X(x), Y(y), i < lit, i === 6 ? 34 : 26));
  return s.cv;
}

/** The cover: one large hall, a gate and an autumn hillside. */
export function cover(w, h) {
  const s = new Px(w, h), g = h - 26, m = w / 2; dawn(s, h, ['#ffd9a8', '#ffc0a0', '#f79a94', '#c97ba0']); s.e(m + w * 0.27, h * 0.22, 19, 19, '#fff6dc');
  s.p([[-20, g], [w * 0.16, h * 0.34], [w * 0.4, g]], '#b87aa8').p([[w * 0.42, g], [w * 0.82, h * 0.26], [w + 60, g]], '#a870a6').e(w * 0.2, h * 0.66, 50, 6, '#f2d4d8').e(w * 0.86, h * 0.6, 54, 6, '#e8c4d4');
  s.r(0, g, w, 26, '#3f7a5c').r(0, g, w, 3, '#7cc08a').p([[m - 20, g + 2], [m + 20, g + 2], [m + 44, h], [m - 44, h]], '#ffe6b8');
  s.r(m - 58, g - 46, 116, 46, '#fff0cf').r(m + 30, g - 46, 28, 46, '#e8c890'); for (let i = 0; i < 5; i++) s.r(m - 58 + i * 28.5, g - 46, 3, 46, '#7b3f2c'); s.r(m - 58, g - 6, 116, 6, '#7b3f2c').r(m - 18, g - 34, 36, 34, '#4a2030').r(m - 15, g - 31, 30, 31, '#ffcf80');
  for (const q of [-50, 22]) { s.r(m + q, g - 34, 26, 22, '#ffffff'); for (let i = 1; i < 3; i++) s.r(m + q + i * 9 - 1, g - 34, 1, 22, '#c98a5c'); s.r(m + q, g - 24, 26, 1, '#c98a5c'); }
  s.p([[m - 82, g - 40], [m - 52, g - 68], [m + 52, g - 68], [m + 82, g - 40]], '#2f5f8c').p([[m + 30, g - 68], [m + 52, g - 68], [m + 82, g - 40], [m + 40, g - 40]], '#244a70').r(m - 88, g - 43, 10, 4, '#4a86b8').r(m + 78, g - 43, 10, 4, '#4a86b8').r(m - 54, g - 72, 108, 5, '#4a86b8'); for (let i = 0; i < 10; i++) s.l(m - 48 + i * 10.6, g - 66, m - 70 + i * 15.4, g - 42, '#244a70');
  s.r(m - 28, g - 57, 56, 13, '#e8503a').r(m - 26, g - 55, 52, 9, '#fffaf0'); for (let i = 0; i < 6; i++) s.r(m - 21 + i * 7.4, g - 53, 4, 5, '#3a3560');
  maple(s, m - 100, g + 2); maple(s, m + 104, g + 4); pine(s, m - 122, g + 2, 1.2); pine(s, m + 128, g + 2, 1.2); const rnd = seeded(4); for (let i = 0; i < 18; i++) s.r(rnd() * w, h * 0.4 + rnd() * h * 0.6, 2, 1, i % 2 ? '#f2643d' : '#ffd23f');
  return s.cv;
}

const WALLS = { asking: ['#a9c4e0', '#7f9ec4'], context: ['#f0c890', '#d0a060'], tools: ['#c0b0e4', '#9684c4'], skills: ['#f4b0a0', '#d48470'], agents: ['#a8d8c0', '#78b098'], trust: ['#f0b8d0', '#cc88a8'], exam: ['#4a4378', '#332d58'] };
/** The inside of a hall. */
export function room(id, w, h) {
  const s = new Px(w, h), [a, b] = WALLS[id], f = Math.round(h * 0.6); s.r(0, 0, w, f, a).r(0, 0, w, 9, '#7b3f2c').r(0, 9, w, 2, '#4a2430').r(0, f - 5, w, 5, '#7b3f2c');
  for (let x = Math.round((w % 58) / 2) - 58; x < w; x += 58) { s.r(x + 6, 18, 46, f - 25, id === 'exam' ? '#5a5196' : '#fffaf0').r(x + 6, 18, 46, 2, '#a2673c').r(x + 6, f - 9, 46, 2, '#a2673c'); for (let i = 0; i < 4; i++) s.r(x + 6 + i * 15, 18, 1, f - 25, '#a2673c'); for (let y = 18; y < f - 8; y += 14) s.r(x + 6, y, 46, 1, '#a2673c'); s.r(x, 9, 3, f - 9, '#4a2430'); }
  s.r(0, f, w, h - f, '#c8cc80').r(0, f, w, 3, '#8c9450'); const n = 4; for (let i = 1; i < n; i++) { const y = f + ((h - f) * i * i) / (n * n); s.r(0, y, w, 1, '#4f6b48'); } for (let i = -6; i < 7; i++) s.l(w / 2 + i * 26, f + 3, w / 2 + i * 62, h, '#4f6b48');
  for (const x of [w * 0.1, w * 0.9]) s.r(x - 1, 9, 2, 9, '#4a2430').e(x, 27, 8, 10, '#f2643d').e(x - 2, 25, 4, 6, '#ffb27a').r(x - 5, 16, 10, 2, '#4a2430').r(x - 5, 36, 10, 2, '#4a2430'); s.r(0, f + 2, w, 0, b);
  return s.cv;
}
