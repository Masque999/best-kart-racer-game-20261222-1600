// Moonlit Mangrove circuit: geometry, racing line and item-pad placement.
export const WORLD = { w: 2600, h: 1750 };
export const ROAD_HALF = 118;

const CONTROL = [
  [430, 1330], [760, 1420], [1150, 1380], [1500, 1460], [1900, 1400],
  [2220, 1180], [2260, 860], [2050, 620], [2200, 390], [1960, 230],
  [1580, 300], [1330, 180], [1030, 300], [760, 210], [500, 360],
  [610, 610], [430, 830], [330, 1080],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map((i) => 0.5 * (
    2 * p1[i] + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3
  ));
}

export const CENTERLINE = (() => {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    for (let s = 0; s < 24; s++) {
      const [x, y] = catmull(
        CONTROL[(i - 1 + n) % n], CONTROL[i],
        CONTROL[(i + 1) % n], CONTROL[(i + 2) % n], s / 24);
      pts.push({ x, y });
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    a.nx = -Math.sin(a.angle); a.ny = Math.cos(a.angle);
  }
  return pts;
})();

export const SAMPLES = CENTERLINE.length;
// The gravel cut: a narrow chord across the infield hairpin. Shorter, but
// loose and walled by lanterns, so it rewards a brave clean line only.
export const SHORTCUT = { ax: 585, ay: 655, bx: 455, by: 905, half: 52 };

export function nearestSample(x, y, hint = -1) {
  let best = 0, bestD = Infinity;
  const scan = (i) => {
    const p = CENTERLINE[((i % SAMPLES) + SAMPLES) % SAMPLES];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) { bestD = d; best = ((i % SAMPLES) + SAMPLES) % SAMPLES; }
  };
  if (hint >= 0) { for (let i = hint - 70; i <= hint + 70; i++) scan(i); }
  else { for (let i = 0; i < SAMPLES; i++) scan(i); }
  return { index: best, dist: Math.sqrt(bestD), point: CENTERLINE[best] };
}

export function distToShortcut(x, y) {
  const { ax, ay, bx, by } = SHORTCUT;
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

export function surfaceAt(x, y, hint = -1) {
  const near = nearestSample(x, y, hint);
  if (near.dist <= ROAD_HALF) return { kind: 'road', ...near };
  if (distToShortcut(x, y) <= SHORTCUT.half) return { kind: 'gravel', ...near };
  if (near.dist <= ROAD_HALF + 26) return { kind: 'kerb', ...near };
  return { kind: 'grass', ...near };
}

// Item crates sit in rows across the road at four corners of the lap.
export function makeItemPads() {
  const pads = [];
  for (const at of [46, 138, 224, 318, 386]) {
    for (const off of [-62, 0, 62]) {
      const p = CENTERLINE[at % SAMPLES];
      pads.push({
        x: p.x + p.nx * off, y: p.y + p.ny * off,
        cooldown: 0, bob: (at + off) * 0.37,
      });
    }
  }
  // One crate guards the gravel cut.
  pads.push({ x: 520, y: 780, cooldown: 0, bob: 2.1 });
  return pads;
}

export function gridSlot(slot) {
  // Two staggered columns behind the start line (sample 8).
  const back = 14 + Math.floor(slot / 2) * 13;
  const p = CENTERLINE[(8 - back + SAMPLES * 2) % SAMPLES];
  const off = slot % 2 === 0 ? -52 : 52;
  return { x: p.x + p.nx * off, y: p.y + p.ny * off, angle: p.angle, sample: (8 - back + SAMPLES) % SAMPLES };
}

export const START_SAMPLE = 8;
export function wrapDelta(d) {
  if (d > SAMPLES / 2) return d - SAMPLES;
  if (d < -SAMPLES / 2) return d + SAMPLES;
  return d;
}
