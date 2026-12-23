// Synthesised sound: engine hum, countdown, pickups, boosts and spins.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 70;
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setMuted(value) {
  muted = value;
  if (engineGain) engineGain.gain.value = 0;
  return muted;
}
export function isMuted() { return muted; }

export function engineSound(speedRatio, racing) {
  if (!ctx || !engineOsc) return;
  const target = muted || !racing ? 0 : 0.018 + speedRatio * 0.03;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(68 + speedRatio * 190, ctx.currentTime, 0.06);
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  count: () => tone(440, 0.16, 'square', 0.08),
  go: () => { tone(880, 0.42, 'square', 0.11); tone(1320, 0.42, 'sine', 0.08, null, 0.02); },
  pickup: () => { tone(720, 0.1, 'sine', 0.12); tone(1080, 0.16, 'sine', 0.12, null, 0.08); },
  boost: () => tone(240, 0.5, 'sawtooth', 0.07, 980),
  hit: () => tone(300, 0.45, 'triangle', 0.14, 70),
  shield: () => tone(520, 0.3, 'sine', 0.1, 780),
  lap: () => { tone(660, 0.14, 'square', 0.08); tone(990, 0.22, 'square', 0.08, null, 0.13); },
  finish: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.16)),
  click: () => tone(600, 0.06, 'sine', 0.07),
};
