// Kart physics: arcade grip, intentional drifting, one-spin hits, AI drivers.
import { CENTERLINE, SAMPLES, gridSlot, nearestSample, surfaceAt, wrapDelta } from './track.js';

export const RACERS = [
  { name: 'YOU · Nova', color: '#ffcf3f', trim: '#e5484d', skill: 1 },
  { name: 'Pip', color: '#4cc9f0', trim: '#123c69', skill: 0.965 },
  { name: 'Marlo', color: '#ef476f', trim: '#5c1031', skill: 0.955 },
  { name: 'Suki', color: '#8ac926', trim: '#274e13', skill: 0.975 },
  { name: 'Odo', color: '#ff8c42', trim: '#6b2d0f', skill: 0.94 },
  { name: 'Vera', color: '#b388ff', trim: '#3d1d73', skill: 0.985 },
  { name: 'Tambo', color: '#2ec4b6', trim: '#0b4f4a', skill: 0.95 },
  { name: 'Iris', color: '#f15bb5', trim: '#5e1049', skill: 0.96 },
];

export function createKart(i) {
  // The player starts fourth: three rivals to hunt down from the lights.
  const slot = i === 0 ? 3 : i <= 3 ? i - 1 : i;
  const g = gridSlot(slot);
  return {
    id: i, ...RACERS[i], isPlayer: i === 0,
    x: g.x, y: g.y, angle: g.angle, vx: 0, vy: 0,
    sample: g.sample, progress: -((8 - g.sample + SAMPLES) % SAMPLES) - slot * 0.01,
    lap: 1, finished: false, finishTime: 0, place: i + 1,
    steerVis: 0, drift: 0, driftCharge: 0, boost: 0, spin: 0, spinDir: 1,
    shield: 0, item: null, itemTimer: 0, offroad: false, surface: 'road',
    aiOffset: (i % 3 - 1) * 44, aiWobble: i * 1.73, hitCooldown: 0,
    bestLap: 0, lapStart: 0, skid: [],
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// AI aims at a point ahead on the racing line, braking for curvature and
// nudging its line to pass a kart directly in front.
export function aiControls(kart, karts, time) {
  const speed = Math.hypot(kart.vx, kart.vy);
  const look = Math.round(16 + speed * 0.045);
  const targetIdx = (kart.sample + look) % SAMPLES;
  const p = CENTERLINE[targetIdx];
  let off = kart.aiOffset + Math.sin(time * 0.35 + kart.aiWobble) * 20;
  for (const other of karts) {
    if (other === kart) continue;
    const dx = other.x - kart.x, dy = other.y - kart.y;
    const ahead = dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle);
    const side = -dx * Math.sin(kart.angle) + dy * Math.cos(kart.angle);
    if (ahead > 0 && ahead < 95 && Math.abs(side) < 46) off += side > 0 ? -72 : 72;
  }
  const tx = p.x + p.nx * clamp(off, -78, 78);
  const ty = p.y + p.ny * clamp(off, -78, 78);
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const turn = angleDiff(want, kart.angle);
  const curve = Math.abs(angleDiff(CENTERLINE[(kart.sample + 34) % SAMPLES].angle, CENTERLINE[kart.sample].angle));
  const topHere = 560 - clamp(curve, 0, 1.5) * 185;
  return {
    throttle: speed < topHere * kart.skill + 40 ? 1 : 0.25,
    brake: speed > topHere * kart.skill + 95 ? 1 : 0,
    steer: clamp(turn * 2.4, -1, 1),
    drift: Math.abs(turn) > 0.62 && speed > 330,
  };
}

export function updateKart(kart, ctl, dt, race) {
  const surf = surfaceAt(kart.x, kart.y, kart.sample);
  kart.surface = surf.kind;
  kart.offroad = surf.kind === 'grass';
  const gripBase = surf.kind === 'grass' ? 3.2 : surf.kind === 'gravel' ? 5.2 : 9.5;
  const dragBase = surf.kind === 'grass' ? 1.65 : surf.kind === 'gravel' ? 0.72 : 0.32;

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += kart.spinDir * 11 * dt;
    kart.vx *= Math.exp(-2.6 * dt); kart.vy *= Math.exp(-2.6 * dt);
  } else {
    const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
    const fSpeed = kart.vx * fx + kart.vy * fy;
    const drifting = ctl.drift && Math.abs(ctl.steer) > 0.25 && fSpeed > 240;
    if (drifting) {
      if (kart.drift === 0) kart.drift = Math.sign(ctl.steer);
      kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
    } else if (kart.drift !== 0) {
      // Releasing a held drift pays out as boost: blue, then orange.
      if (kart.driftCharge > 0.45) kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.75);
      kart.drift = 0; kart.driftCharge = 0;
    }
    const steerRate = (drifting ? 3.15 : 2.35) * clamp(Math.abs(fSpeed) / 260, 0, 1);
    kart.angle += ctl.steer * steerRate * dt * (fSpeed < -5 ? -1 : 1);
    kart.steerVis += (ctl.steer - kart.steerVis) * Math.min(1, dt * 12);

    const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
    const power = kart.boost > 0 ? 980 : 620;
    kart.vx += nfx * ctl.throttle * power * dt;
    kart.vy += nfy * ctl.throttle * power * dt;
    if (ctl.brake) {
      if (fSpeed > 30) { kart.vx -= nfx * 780 * dt; kart.vy -= nfy * 780 * dt; }
      else { kart.vx -= nfx * 300 * dt; kart.vy -= nfy * 300 * dt; }
    }
    if (kart.boost > 0) kart.boost -= dt;
    // Split velocity into forward / lateral; lateral grip is what makes a
    // kart feel planted, and dropping it is what makes a drift slide.
    const f = kart.vx * nfx + kart.vy * nfy;
    let lx = kart.vx - nfx * f, ly = kart.vy - nfy * f;
    const grip = drifting ? gripBase * 0.34 : gripBase;
    const keep = Math.exp(-grip * dt);
    lx *= keep; ly *= keep;
    const cap = kart.boost > 0 ? 790 : 585;
    const fc = clamp(f, -190, cap);
    kart.vx = nfx * fc + lx; kart.vy = nfy * fc + ly;
  }
  const drag = Math.exp(-dragBase * dt * (kart.boost > 0 ? 0.25 : 1));
  kart.vx *= drag; kart.vy *= drag;
  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  kart.x = clamp(kart.x, 60, 2540); kart.y = clamp(kart.y, 60, 1690);

  // Progress along the centreline drives laps and places.
  const near = nearestSample(kart.x, kart.y, kart.sample);
  kart.progress += wrapDelta(near.index - kart.sample);
  kart.sample = near.index;
  const newLap = Math.floor(kart.progress / SAMPLES) + 1;
  if (newLap > kart.lap && race.state === 'race') {
    const lapTime = race.time - kart.lapStart;
    if (kart.lap >= 1 && lapTime > 5 && (!kart.bestLap || lapTime < kart.bestLap)) kart.bestLap = lapTime;
    kart.lapStart = race.time;
    if (kart.isPlayer) race.onPlayerLap?.(newLap);
  }
  kart.lap = Math.max(1, newLap);
  if (!kart.finished && kart.progress >= SAMPLES * race.laps && race.state === 'race') {
    kart.finished = true; kart.finishTime = race.time;
    race.onFinish?.(kart);
  }
  if (kart.shield > 0) kart.shield -= dt;
  if (kart.hitCooldown > 0) kart.hitCooldown -= dt;
  const speed = Math.hypot(kart.vx, kart.vy);
  if (speed > 260 && (kart.drift !== 0 || kart.offroad)) {
    kart.skid.push({ x: kart.x, y: kart.y, a: kart.angle, life: 2.4 });
    if (kart.skid.length > 90) kart.skid.shift();
  }
  for (const s of kart.skid) s.life -= dt;
  kart.skid = kart.skid.filter((s) => s.life > 0);
}

export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 52) {
        const push = (52 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) {
          a.vx += ux * rel * 0.72; a.vy += uy * rel * 0.72;
          b.vx -= ux * rel * 0.72; b.vy -= uy * rel * 0.72;
        }
      }
    }
  }
}

export function rankKarts(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, i) => { k.place = i + 1; });
  return sorted;
}

// A hit spins a kart exactly once, then grants brief immunity.
export function hitKart(kart, dir = 1) {
  if (kart.shield > 0) { kart.shield = 0; return 'blocked'; }
  if (kart.spin > 0 || kart.hitCooldown > 0) return 'immune';
  kart.spin = 0.95; kart.spinDir = dir;
  kart.hitCooldown = 2.2; kart.boost = 0; kart.drift = 0; kart.driftCharge = 0;
  return 'spun';
}
