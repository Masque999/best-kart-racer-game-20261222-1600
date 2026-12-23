// Item crates and the four comeback tools they hand out.
import { hitKart } from './kart.js';

export const ITEMS = {
  comet: { label: 'COMET BOOST', icon: '»', color: '#ff9f1c' },
  bubble: { label: 'BUBBLE SHIELD', icon: '◎', color: '#4cc9f0' },
  ink: { label: 'INK SLICK', icon: '●', color: '#3a0ca3' },
  spark: { label: 'SEEKER SPARK', icon: '✦', color: '#f72585' },
};

// Leaders mostly get defence; the back of the field gets speed and sparks,
// so a race is never settled on lap one.
export function grantItem(kart, rng) {
  const roll = rng();
  if (kart.place <= 2) return roll < 0.45 ? 'bubble' : roll < 0.8 ? 'ink' : 'comet';
  if (kart.place <= 5) return roll < 0.34 ? 'comet' : roll < 0.58 ? 'spark' : roll < 0.8 ? 'bubble' : 'ink';
  return roll < 0.48 ? 'comet' : roll < 0.82 ? 'spark' : 'bubble';
}

export function useItem(kart, world) {
  if (!kart.item || kart.spin > 0) return null;
  const kind = kart.item;
  kart.item = null;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  if (kind === 'comet') kart.boost = Math.max(kart.boost, 1.7);
  if (kind === 'bubble') kart.shield = 9;
  if (kind === 'ink') {
    world.slicks.push({
      x: kart.x - fx * 58, y: kart.y - fy * 58,
      owner: kart.id, life: 16, r: 30,
    });
  }
  if (kind === 'spark') {
    world.sparks.push({
      x: kart.x + fx * 52, y: kart.y + fy * 52,
      vx: kart.vx + fx * 620, vy: kart.vy + fy * 620,
      owner: kart.id, life: 3.4, angle: kart.angle,
    });
  }
  return kind;
}

export function updateItems(world, karts, dt, events) {
  for (const pad of world.pads) {
    if (pad.cooldown > 0) pad.cooldown -= dt;
    else {
      for (const kart of karts) {
        if (!kart.item && Math.hypot(kart.x - pad.x, kart.y - pad.y) < 46) {
          kart.item = grantItem(kart, world.rng);
          pad.cooldown = 7;
          if (kart.isPlayer) events.push({ type: 'pickup', item: kart.item });
          break;
        }
      }
    }
  }
  for (const spark of world.sparks) {
    spark.life -= dt;
    // Gentle homing toward the nearest rival ahead of the owner.
    let target = null, best = 560;
    for (const kart of karts) {
      if (kart.id === spark.owner || kart.finished) continue;
      const d = Math.hypot(kart.x - spark.x, kart.y - spark.y);
      if (d < best) { best = d; target = kart; }
    }
    if (target) {
      const want = Math.atan2(target.y - spark.y, target.x - spark.x);
      let turn = want - spark.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      spark.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
    }
    const sp = 760;
    spark.vx = Math.cos(spark.angle) * sp;
    spark.vy = Math.sin(spark.angle) * sp;
    spark.x += spark.vx * dt; spark.y += spark.vy * dt;
    for (const kart of karts) {
      if (kart.id === spark.owner) continue;
      if (Math.hypot(kart.x - spark.x, kart.y - spark.y) < 40) {
        const result = hitKart(kart, spark.vx > 0 ? 1 : -1);
        events.push({ type: 'hit', kart, result, by: 'spark' });
        spark.life = 0;
        break;
      }
    }
  }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  for (const slick of world.slicks) {
    slick.life -= dt;
    for (const kart of karts) {
      if (kart.id === slick.owner && slick.life > 14.5) continue;
      if (Math.hypot(kart.x - slick.x, kart.y - slick.y) < slick.r + 18) {
        const result = hitKart(kart, kart.id % 2 ? 1 : -1);
        if (result !== 'immune') {
          events.push({ type: 'hit', kart, result, by: 'ink' });
          slick.life = 0;
        }
        break;
      }
    }
  }
  world.slicks = world.slicks.filter((s) => s.life > 0);
}

// AI spends items with intent: boosts on straights, sparks at a rival in
// range, ink when someone is close behind, shield when a spark is coming.
export function aiWantsItem(kart, world, karts) {
  if (!kart.item) return false;
  const speed = Math.hypot(kart.vx, kart.vy);
  if (kart.item === 'comet') return speed > 330 && kart.surface === 'road';
  if (kart.item === 'bubble') {
    return world.sparks.some((s) => s.owner !== kart.id &&
      Math.hypot(s.x - kart.x, s.y - kart.y) < 380) || kart.place <= 2;
  }
  if (kart.item === 'ink') {
    return karts.some((o) => o !== kart && o.progress < kart.progress &&
      kart.progress - o.progress < 26);
  }
  if (kart.item === 'spark') {
    return karts.some((o) => o !== kart && o.progress > kart.progress &&
      o.progress - kart.progress < 60);
  }
  return false;
}
