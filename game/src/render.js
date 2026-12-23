// All drawing: mangrove circuit, karts, effects, HUD and screens.
import { CENTERLINE, ROAD_HALF, SHORTCUT, START_SAMPLE, WORLD, gridSlot, nearestSample } from './track.js';
import { ITEMS } from './items.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const DECOR = (() => {
  const rng = seeded(20261223), out = [];
  for (let i = 0; i < 900 && out.length < 240; i++) {
    const x = 70 + rng() * (WORLD.w - 140), y = 70 + rng() * (WORLD.h - 140);
    if (nearestSample(x, y).dist < ROAD_HALF + 78) continue;
    out.push({ x, y, r: 20 + rng() * 34, kind: rng(), hue: rng() });
  }
  return out;
})();
const LANTERNS = CENTERLINE.filter((_, i) => i % 18 === 0).map((p, i) => ({
  x: p.x + p.nx * (ROAD_HALF + 42) * (i % 2 ? 1 : -1),
  y: p.y + p.ny * (ROAD_HALF + 42) * (i % 2 ? 1 : -1),
}));

function trackPath(ctx) {
  ctx.beginPath();
  CENTERLINE.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
}

function drawGround(ctx, cam, w, h, time) {
  const g = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  g.addColorStop(0, '#1d6b4f'); g.addColorStop(0.55, '#17573f'); g.addColorStop(1, '#0f4636');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - w, cam.y - h, w * 3, h * 3);
  ctx.save();
  ctx.globalAlpha = 0.13; ctx.fillStyle = '#b8f1cc';
  for (let x = -400; x < WORLD.w + 400; x += 190) {
    ctx.beginPath();
    ctx.moveTo(x, -100); ctx.lineTo(x + 90, -100);
    ctx.lineTo(x - 260, WORLD.h + 100); ctx.lineTo(x - 350, WORLD.h + 100);
    ctx.fill();
  }
  ctx.restore();
  // Mangrove lagoon in the infield, with a moonlit ripple.
  ctx.save();
  ctx.fillStyle = '#146b8a';
  ctx.beginPath(); ctx.ellipse(1330, 880, 430, 245, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b87ad';
  ctx.beginPath(); ctx.ellipse(1300, 855, 380, 205, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(220,250,255,0.5)'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(1180 + i * 48, 820 + Math.sin(time * 1.4 + i) * 9, 58, 11, 0, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
  for (const d of DECOR) {
    if (d.kind < 0.72) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(d.x + 9, d.y + 13, d.r, d.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.hue < 0.5 ? '#0d4d33' : '#146644';
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.hue < 0.5 ? '#1a7a4c' : '#22945e';
      ctx.beginPath(); ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.68, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,120,0.85)';
      ctx.beginPath(); ctx.arc(d.x + d.r * 0.35, d.y - d.r * 0.15, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = d.hue < 0.5 ? '#e9c46a' : '#f4a261';
      ctx.beginPath(); ctx.arc(d.x, d.y, 5 + d.r * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawRoad(ctx, time) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Gravel cut first, tucked under the asphalt at both ends.
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = SHORTCUT.half * 2;
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,86,40,0.55)'; ctx.lineWidth = 7; ctx.setLineDash([16, 22]);
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff3c4'; ctx.font = 'bold 25px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.save(); ctx.translate(492, 742); ctx.rotate(1.08); ctx.fillText('GRAVEL CUT', 0, 0); ctx.restore();

  trackPath(ctx); ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = ROAD_HALF * 2 + 30; ctx.stroke();
  trackPath(ctx); ctx.strokeStyle = '#d62828'; ctx.lineWidth = ROAD_HALF * 2 + 30;
  ctx.setLineDash([54, 54]); ctx.lineDashOffset = 54; ctx.stroke(); ctx.setLineDash([]);
  trackPath(ctx); ctx.strokeStyle = '#343a46'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  trackPath(ctx); ctx.strokeStyle = '#3f4654'; ctx.lineWidth = ROAD_HALF * 2 - 44; ctx.stroke();
  trackPath(ctx); ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 6;
  ctx.setLineDash([42, 58]); ctx.stroke(); ctx.setLineDash([]);

  // Start / finish checker and the painted grid behind it.
  const s = CENTERLINE[START_SAMPLE];
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 12; col++) {
    ctx.fillStyle = (row + col) % 2 ? '#111' : '#fff';
    ctx.fillRect(-12 + row * 12, -ROAD_HALF + col * (ROAD_HALF * 2 / 12), 12, ROAD_HALF * 2 / 12);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5;
  for (let slot = 0; slot < 8; slot++) {
    const g = gridSlot(slot);
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.angle);
    ctx.strokeRect(-44, -35, 88, 70);
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.save(); ctx.translate(s.x + s.nx * (ROAD_HALF + 66), s.y + s.ny * (ROAD_HALF + 66));
  ctx.rotate(s.angle); ctx.fillText('★ FINISH ★', 0, 0); ctx.restore();

  for (const l of LANTERNS) {
    const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 52);
    glow.addColorStop(0, 'rgba(255,209,102,0.75)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(l.x, l.y, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(l.x, l.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 3; ctx.stroke();
  }
  void time;
}

function drawKart(ctx, kart, time) {
  for (const s of kart.skid) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
    ctx.globalAlpha = Math.min(0.4, s.life * 0.2); ctx.fillStyle = '#15181d';
    ctx.fillRect(-24, -21, 30, 8); ctx.fillRect(-24, 13, 30, 8);
    ctx.restore();
  }
  ctx.save(); ctx.translate(kart.x, kart.y); ctx.rotate(kart.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(5, 9, 42, 27, 0, 0, Math.PI * 2); ctx.fill();
  if (kart.boost > 0) {
    const flick = 34 + Math.sin(time * 46 + kart.id) * 12;
    const flame = ctx.createLinearGradient(-34, 0, -34 - flick - 42, 0);
    flame.addColorStop(0, '#fff3b0'); flame.addColorStop(0.45, '#ff9f1c'); flame.addColorStop(1, 'rgba(230,57,70,0)');
    ctx.fillStyle = flame;
    ctx.beginPath(); ctx.moveTo(-34, -13); ctx.lineTo(-40 - flick - 38, 0); ctx.lineTo(-34, 13); ctx.closePath(); ctx.fill();
  }
  // Wheels, rear pair fatter; front pair shows the steering.
  ctx.fillStyle = '#14161a';
  for (const [wx, wy, ww, wh, steer] of [[24, -27, 22, 13, 1], [24, 27, 22, 13, 1], [-25, -28, 26, 15, 0], [-25, 28, 26, 15, 0]]) {
    ctx.save(); ctx.translate(wx, wy); if (steer) ctx.rotate(kart.steerVis * 0.42);
    rr(ctx, -ww / 2, -wh / 2, ww, wh, 5); ctx.fill();
    ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14161a'; ctx.restore();
  }
  // Body, nose, cockpit, spoiler and racing stripe.
  ctx.fillStyle = kart.color; rr(ctx, -38, -24, 80, 48, 17); ctx.fill();
  ctx.strokeStyle = kart.trim; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.moveTo(18, -17); ctx.lineTo(48, 0); ctx.lineTo(18, 17); ctx.closePath(); ctx.fill();
  ctx.fillRect(-45, -31, 13, 62);
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(-30, -5, 58, 10);
  ctx.fillStyle = '#20242e'; rr(ctx, -19, -16, 34, 32, 12); ctx.fill();
  ctx.fillStyle = kart.trim; ctx.beginPath(); ctx.arc(-1, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(3, 0, 9, -1.1, 1.1); ctx.fill();
  ctx.fillStyle = '#20242e'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(kart.id + 1), -24, 5);
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(120,225,255,0.95)'; ctx.lineWidth = 5;
    ctx.setLineDash([14, 9]); ctx.lineDashOffset = -time * 60;
    ctx.beginPath(); ctx.arc(0, 0, 55, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  // Name plate, readable at screenshot size.
  ctx.save(); ctx.translate(kart.x, kart.y - 56);
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = `${kart.place}. ${kart.name}`;
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = kart.isPlayer ? 'rgba(255,207,63,0.95)' : 'rgba(10,16,24,0.72)';
  rr(ctx, -w / 2, -16, w, 26, 8); ctx.fill();
  ctx.fillStyle = kart.isPlayer ? '#231a00' : '#fff'; ctx.fillText(label, 0, 3);
  ctx.restore();
}

function drawWorldItems(ctx, state, time) {
  for (const slick of state.slicks) {
    ctx.fillStyle = 'rgba(24,10,48,0.88)';
    ctx.beginPath(); ctx.ellipse(slick.x, slick.y, slick.r + 8, slick.r * 0.72, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(150,110,255,0.65)';
    ctx.beginPath(); ctx.ellipse(slick.x - 8, slick.y - 6, 13, 6, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  for (const pad of state.pads) {
    if (pad.cooldown > 0) continue;
    const bob = Math.sin(time * 3 + pad.bob) * 5;
    ctx.save(); ctx.translate(pad.x, pad.y + bob); ctx.rotate(Math.sin(time * 1.6 + pad.bob) * 0.16);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 54);
    glow.addColorStop(0, 'rgba(255,230,140,0.85)'); glow.addColorStop(1, 'rgba(255,230,140,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb703'; rr(ctx, -24, -24, 48, 48, 10); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#7f4f24'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('?', 0, 12);
    ctx.restore();
  }
  for (const spark of state.sparks) {
    ctx.save(); ctx.translate(spark.x, spark.y); ctx.rotate(spark.angle);
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 9 : 24, a = i * Math.PI / 4 + time * 9;
      i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, state, w, h) {
  const cam = state.camera;
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam, w / cam.zoom, h / cam.zoom, state.time);
  drawRoad(ctx, state.time);
  drawWorldItems(ctx, state, state.time);
  [...state.karts].sort((a, b) => a.y - b.y).forEach((k) => drawKart(ctx, k, state.time));
  ctx.restore();
  // Soft vignette keeps the HUD readable over bright grass.
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(4,10,18,0)'); v.addColorStop(1, 'rgba(4,10,18,0.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,17,28,0.78)'; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();
}
export function fmtTime(sec) {
  if (!sec && sec !== 0) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function drawHud(ctx, state, w, h) {
  const player = state.karts[0];
  panel(ctx, 18, 16, 292, 104);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, state.laps)}/${state.laps}`, 36, 62);
  ctx.fillStyle = '#fff'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`POSITION ${player.place}/8`, 36, 102);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ff';
  ctx.fillText(fmtTime(state.time), 218, 62);

  panel(ctx, w - 218, 16, 200, 238);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('STANDINGS', w - 198, 44);
  state.standings.forEach((k, i) => {
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(w - 188, 70 + i * 23, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#ffd166' : '#fff';
    ctx.font = `${k.isPlayer ? '900' : '700'} 18px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}  ${k.name.replace('YOU · ', '')}${k.finished ? '  ✓' : ''}`, w - 174, 76 + i * 23);
  });

  // Minimap: whole circuit, every kart a coloured dot.
  const mw = 218, mh = 150, mx = w - mw - 18, my = h - mh - 18;
  panel(ctx, mx, my, mw, mh);
  ctx.save(); ctx.translate(mx + 12, my + 10); ctx.scale((mw - 24) / WORLD.w, (mh - 20) / WORLD.h);
  ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 52; ctx.lineJoin = 'round';
  trackPath(ctx); ctx.stroke();
  ctx.strokeStyle = '#41505f'; ctx.lineWidth = 34; trackPath(ctx); ctx.stroke();
  for (const k of state.karts) {
    ctx.fillStyle = k.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(k.x, k.y, k.isPlayer ? 62 : 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('MOONLIT MANGROVE', mx + 14, my + 22);

  // Item box and drift meter, bottom left; speed bottom centre-right.
  panel(ctx, 18, h - 132, 250, 114);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText('ITEM  [SPACE]', 36, h - 104);
  if (player.item) {
    const item = ITEMS[player.item];
    ctx.fillStyle = item.color; rr(ctx, 36, h - 94, 58, 58, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(item.icon, 65, h - 54); ctx.textAlign = 'left';
    ctx.font = '900 20px system-ui, sans-serif'; ctx.fillText(item.label, 108, h - 66);
    ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ff';
    ctx.fillText('click or Space to use', 108, h - 42);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('drive through a ? crate', 36, h - 58);
  }
  const speed = Math.round(Math.hypot(player.vx, player.vy) * 0.36);
  panel(ctx, w / 2 - 118, h - 104, 236, 86);
  ctx.textAlign = 'center'; ctx.fillStyle = player.boost > 0 ? '#ff9f1c' : '#fff';
  ctx.font = '900 44px system-ui, sans-serif'; ctx.fillText(`${speed}`, w / 2 - 26, h - 48);
  ctx.font = '800 18px system-ui, sans-serif'; ctx.fillText('km/h', w / 2 + 52, h - 48);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, w / 2 - 96, h - 38, 192, 12, 6); ctx.fill();
  const charge = Math.min(1, player.driftCharge / 1.1);
  ctx.fillStyle = charge > 0.75 ? '#ff9f1c' : '#4cc9f0';
  if (charge > 0) { rr(ctx, w / 2 - 96, h - 38, 192 * charge, 12, 6); ctx.fill(); }
  ctx.fillStyle = '#bfe3ff'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(player.drift ? 'DRIFTING — RELEASE FOR BOOST' : 'SHIFT = DRIFT', w / 2, h - 112);
  ctx.textAlign = 'left';
  if (state.banner && state.time < state.banner.until) {
    ctx.textAlign = 'center';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(7,17,28,0.85)';
    ctx.strokeText(state.banner.text, w / 2, 128);
    ctx.fillStyle = '#ffd166'; ctx.fillText(state.banner.text, w / 2, 128);
    ctx.textAlign = 'left';
  }
}

export function drawTitle(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(5,14,24,0.42)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = '900 62px system-ui, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(5,20,32,0.9)';
  ctx.strokeText('LANTERN LOOP KARTS', w / 2, 104);
  const grad = ctx.createLinearGradient(0, 50, 0, 125);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(1, '#ff9f1c');
  ctx.fillStyle = grad; ctx.fillText('LANTERN LOOP KARTS', w / 2, 104);
  ctx.font = '800 25px system-ui, sans-serif'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(`8 karts · ${state.laps} laps · items, drifts and one gravel shortcut`, w / 2, 144);
  panel(ctx, w / 2 - 330, h - 232, 660, 196);
  ctx.fillStyle = '#fff'; ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('W A S D / arrows — drive        SHIFT — drift, release for boost', w / 2, h - 184);
  ctx.fillText('SPACE or click — use item        P pause · R restart · M mute', w / 2, h - 146);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('▶  CLICK OR PRESS ENTER TO RACE', w / 2, h - 92);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ff';
  ctx.fillText(`Laps: ${state.laps}   (keys 1 · 2 · 3 choose 3, 5 or 8 laps)`, w / 2, h - 58);
  ctx.textAlign = 'left';
}

export function drawCountdown(ctx, state, w, h) {
  const n = Math.ceil(state.countdown);
  ctx.textAlign = 'center';
  ctx.font = '900 150px system-ui, sans-serif';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(5,20,32,0.9)';
  const text = state.countdown > 0 ? String(n) : 'GO!';
  ctx.strokeText(text, w / 2, h / 2 - 40);
  ctx.fillStyle = state.countdown > 0 ? '#ffd166' : '#7bf1a8';
  ctx.fillText(text, w / 2, h / 2 - 40);
  ctx.font = '800 25px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('Hold W — release nothing yet. First to the checker wins.', w / 2, h / 2 + 14);
  ctx.textAlign = 'left';
}

export function drawResults(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(5,14,24,0.58)'; ctx.fillRect(0, 0, w, h);
  const player = state.karts[0];
  ctx.textAlign = 'center';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(5,20,32,0.92)';
  const headline = player.place === 1 ? '🏆 YOU WIN!' : `FINISHED ${player.place}${['st', 'nd', 'rd'][player.place - 1] || 'th'}`;
  ctx.strokeText(headline, w / 2, 104);
  ctx.fillStyle = player.place === 1 ? '#ffd166' : '#e8f6ff';
  ctx.fillText(headline, w / 2, 104);
  panel(ctx, w / 2 - 320, 132, 640, 398);
  state.standings.forEach((k, i) => {
    const y = 178 + i * 43;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(w / 2 - 272, y - 8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = k.isPlayer ? '#ffd166' : '#fff';
    ctx.font = `${k.isPlayer ? '900' : '700'} 27px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}.  ${k.name}`, w / 2 - 244, y);
    ctx.textAlign = 'right';
    ctx.font = '700 24px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ff';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : `lap ${Math.min(k.lap, state.laps)}`, w / 2 + 272, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(`Your best lap ${fmtTime(player.bestLap || null)} · race time ${fmtTime(state.time)}`, w / 2, h - 118);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('ENTER / CLICK — RACE AGAIN', w / 2, h - 72);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(5,14,24,0.55)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '900 64px system-ui, sans-serif'; ctx.fillText('PAUSED', w / 2, h / 2);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('P or Esc to resume · R to restart', w / 2, h / 2 + 48);
  ctx.textAlign = 'left';
}
