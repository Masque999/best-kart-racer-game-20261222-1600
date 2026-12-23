// Lantern Loop Karts: race flow, input, camera and screenshot scenes.
import { CENTERLINE, SAMPLES, makeItemPads } from './track.js';
import { aiControls, collideKarts, createKart, rankKarts, updateKart } from './kart.js';
import { aiWantsItem, updateItems, useItem } from './items.js';
import { drawCountdown, drawHud, drawPaused, drawResults, drawScene, drawTitle } from './render.js';
import { engineSound, initAudio, isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed') || 7) >>> 0;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const state = {
  mode: 'title', // title | countdown | race | results
  paused: false, laps: 5, time: 0, countdown: 3.2, lastCount: 4,
  karts: [], pads: [], sparks: [], slicks: [], particles: [],
  standings: [], banner: null, rng,
  camera: { x: 900, y: 1250, zoom: 0.72 },
  onPlayerLap(lap) {
    if (lap <= this.laps) {
      this.banner = { text: lap === this.laps ? 'FINAL LAP!' : `LAP ${lap}`, until: this.time + 2.2 };
      sfx.lap();
    }
  },
  onFinish(kart) {
    if (kart.isPlayer) {
      this.mode = 'results';
      this.banner = null;
      sfx.finish();
      status.textContent = `You finished in position ${kart.place} of 8.`;
    } else if (this.karts.every((k) => k.finished)) {
      this.mode = 'results';
    }
  },
};

function resetRace() {
  state.karts = Array.from({ length: 8 }, (_, i) => createKart(i));
  state.pads = makeItemPads();
  state.sparks = []; state.slicks = []; state.particles = [];
  state.time = 0; state.banner = null; state.paused = false;
  state.standings = rankKarts(state.karts);
  const p = state.karts[0];
  state.camera = { x: p.x, y: p.y, zoom: 0.78 };
}
resetRace();

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  initAudio();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (state.mode === 'title') {
    if (k === '1') state.laps = 3;
    if (k === '2') state.laps = 5;
    if (k === '3') state.laps = 8;
    if (k === 'enter' || k === ' ') startCountdown();
  } else if (state.mode === 'results' && (k === 'enter' || k === ' ')) {
    resetRace(); startCountdown();
  } else if (state.mode === 'race') {
    if (k === 'p' || k === 'escape') state.paused = !state.paused;
    if (k === 'r') { resetRace(); startCountdown(); }
    if ((k === ' ' || k === 'e') && !state.paused) firePlayerItem();
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => {
  initAudio(); sfx.click();
  if (state.mode === 'title') startCountdown();
  else if (state.mode === 'results') { resetRace(); startCountdown(); }
  else if (state.mode === 'race' && !state.paused) firePlayerItem();
});

function startCountdown() {
  resetRace();
  state.mode = 'countdown';
  state.countdown = 3.2; state.lastCount = 4;
  status.textContent = 'Race starting. Drive with W A S D, drift with Shift, use items with Space.';
}
function firePlayerItem() {
  const used = useItem(state.karts[0], state);
  if (used === 'comet') sfx.boost();
  if (used === 'bubble') sfx.shield();
  if (used) burst(state.karts[0].x, state.karts[0].y, '#ffd166', 16);
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, sp = 60 + rng() * 220;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 3 + rng() * 6, color, life: 0.7, max: 0.7,
    });
  }
}
function playerControls() {
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  return {
    throttle: up ? 1 : 0, brake: down ? 1 : 0,
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    drift: keys.has('shift'),
  };
}

function stepRace(dt) {
  state.time += dt;
  const events = [];
  for (const kart of state.karts) {
    const ctl = kart.isPlayer ? playerControls() : aiControls(kart, state.karts, state.time);
    if (kart.finished) { ctl.throttle = 0.45; }
    updateKart(kart, ctl, dt, state);
    if (!kart.isPlayer && aiWantsItem(kart, state, state.karts) && rng() < dt * 2.2) {
      useItem(kart, state);
    }
    if (kart.boost > 0 && rng() < dt * 26) {
      burst(kart.x - Math.cos(kart.angle) * 44, kart.y - Math.sin(kart.angle) * 44, '#ff9f1c', 1);
    }
    if (kart.drift && rng() < dt * 30) {
      burst(kart.x, kart.y + 16, 'rgba(240,248,255,0.9)', 1);
    }
  }
  collideKarts(state.karts);
  updateItems(state, state.karts, dt, events);
  for (const ev of events) {
    if (ev.type === 'pickup') { sfx.pickup(); burst(state.karts[0].x, state.karts[0].y, '#ffe66d', 18); }
    if (ev.type === 'hit') {
      burst(ev.kart.x, ev.kart.y, ev.result === 'blocked' ? '#7ae7ff' : '#ff5d8f', 22);
      if (ev.kart.isPlayer) {
        sfx.hit();
        state.banner = {
          text: ev.result === 'blocked' ? 'SHIELD BLOCKED IT!' : 'SPUN OUT!',
          until: state.time + 1.6,
        };
      }
    }
  }
  state.standings = rankKarts(state.karts);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  // Rubber-banding is mild and only for AI far behind, so comebacks happen
  // through items and lines rather than invisible speed.
  const leader = state.standings[0];
  for (const kart of state.karts) {
    if (!kart.isPlayer && leader.progress - kart.progress > SAMPLES * 0.55) {
      kart.boost = Math.max(kart.boost, 0.25);
    }
  }
}

function updateCamera(dt) {
  const p = state.karts[0];
  const speed = Math.hypot(p.vx, p.vy);
  const lookX = p.x + p.vx * 0.34, lookY = p.y + p.vy * 0.34;
  const targetZoom = state.mode === 'title' ? 0.62 : 0.86 - Math.min(0.16, speed / 4200);
  const ease = 1 - Math.exp(-dt * 3.4);
  state.camera.x += (lookX - state.camera.x) * ease;
  state.camera.y += (lookY - state.camera.y) * ease;
  state.camera.zoom += (targetZoom - state.camera.zoom) * ease;
}

// Deterministic scenes for the entry screenshots: real game state, posed
// mid-action so the cover shows grid, items, lap counter and finish.
function poseShot(name) {
  resetRace();
  state.mode = 'race';
  if (name === 'start') {
    state.mode = 'title';
    state.time = 4;
    state.karts[0].item = 'comet';
    state.camera = { x: 730, y: 1245, zoom: 0.55 };
  } else if (name === 'play' || name === 'item') {
    // Lap 2, a pack fight near an item row with a spark already flying.
    state.time = 26.6;
    const spots = [62, 58, 54, 50, 46, 42, 38, 34];
    state.karts.forEach((kart, i) => {
      const idx = (spots[i] + SAMPLES) % SAMPLES;
      const p = CENTERLINE[idx];
      const off = [-46, 38, -8, 62, -66, 14, -30, 54][i];
      kart.x = p.x + p.nx * off; kart.y = p.y + p.ny * off;
      kart.angle = p.angle + [0.06, -0.12, 0.2, -0.05, 0.1, -0.18, 0.04, -0.08][i];
      kart.vx = Math.cos(p.angle) * (470 - i * 14);
      kart.vy = Math.sin(p.angle) * (470 - i * 14);
      kart.sample = idx;
      kart.progress = SAMPLES + spots[i] - 8;
      kart.lap = 2;
      kart.drift = i === 0 ? 1 : 0;
      kart.driftCharge = i === 0 ? 0.95 : 0;
      kart.boost = i === 2 ? 1.1 : 0;
      kart.shield = i === 4 ? 6 : 0;
    });
    state.karts[0].item = 'spark';
    state.karts[1].item = 'bubble';
    state.slicks.push({ x: state.karts[5].x + 70, y: state.karts[5].y + 44, owner: 2, life: 12, r: 30 });
    const lead = state.karts[2];
    state.sparks.push({
      x: lead.x - Math.cos(lead.angle) * 130, y: lead.y - Math.sin(lead.angle) * 130,
      vx: 0, vy: 0, owner: 0, life: 2, angle: lead.angle,
    });
    for (let i = 0; i < 26; i++) {
      burst(state.karts[i % 4].x - 40 + rng() * 30, state.karts[i % 4].y + rng() * 36 - 18,
        i % 3 ? '#ffffff' : '#ff9f1c', 1);
    }
    state.standings = rankKarts(state.karts);
    const p = state.karts[0];
    state.camera = { x: p.x - 120, y: p.y - 40, zoom: 0.78 };
    state.banner = { text: 'LAP 2 — PACK FIGHT!', until: 9999 };
  } else if (name === 'end') {
    state.mode = 'results';
    state.time = 68.4;
    const order = [0, 5, 3, 1, 7, 2, 6, 4];
    order.forEach((kartId, place) => {
      const kart = state.karts[kartId];
      const idx = (26 - place * 7 + SAMPLES) % SAMPLES;
      const p = CENTERLINE[idx];
      const off = place % 2 ? 48 : -48;
      kart.x = p.x + p.nx * off; kart.y = p.y + p.ny * off;
      kart.angle = p.angle; kart.sample = idx;
      kart.progress = SAMPLES * 5 + 18 - place * 7;
      kart.lap = 5; kart.finished = place < 5;
      kart.finishTime = 63.8 + place * 1.4;
      kart.bestLap = 12.4 + place * 0.3;
      kart.boost = place === 0 ? 1 : 0;
    });
    state.karts[0].bestLap = 12.4;
    state.standings = rankKarts(state.karts);
    const s = CENTERLINE[14];
    state.camera = { x: s.x, y: s.y, zoom: 0.72 };
  }
}
if (shot) poseShot(shot);

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
  last = now;
  const w = innerWidth, h = innerHeight;
  if (!shot) {
    if (state.mode === 'countdown') {
      state.countdown -= dt;
      const n = Math.ceil(state.countdown);
      if (n !== state.lastCount && n > 0) { state.lastCount = n; sfx.count(); }
      if (state.countdown <= 0) {
        state.mode = 'race'; state.time = 0;
        state.karts.forEach((k) => { k.lapStart = 0; });
        state.banner = { text: 'GO!', until: 1.1 };
        sfx.go();
      }
      updateCamera(dt);
    } else if (state.mode === 'race' && !state.paused) {
      // Fixed substeps keep kart collisions stable at any refresh rate.
      const steps = 2;
      for (let i = 0; i < steps; i++) stepRace(dt / steps);
      updateCamera(dt);
    } else if (state.mode === 'title') {
      state.time += dt;
      const t = state.time * 0.045;
      const focus = CENTERLINE[Math.floor((Math.sin(t) * 0.5 + 0.5) * 90) + 330];
      state.camera.x += (focus.x - state.camera.x) * dt * 0.7;
      state.camera.y += (focus.y - state.camera.y) * dt * 0.7;
      state.camera.zoom += (0.6 - state.camera.zoom) * dt;
    }
  }
  drawScene(ctx, state, w, h);
  if (state.mode !== 'title') drawHud(ctx, state, w, h);
  if (state.mode === 'title') { drawHud(ctx, state, w, h); drawTitle(ctx, state, w, h); }
  if (state.mode === 'countdown') drawCountdown(ctx, state, w, h);
  if (state.mode === 'results') drawResults(ctx, state, w, h);
  if (state.paused) drawPaused(ctx, w, h);
  const p = state.karts[0];
  engineSound(Math.min(1, Math.hypot(p.vx, p.vy) / 700), state.mode === 'race' && !state.paused && !shot);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
