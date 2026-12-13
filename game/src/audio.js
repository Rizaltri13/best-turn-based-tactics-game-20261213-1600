// Procedural WebAudio sounds: select, step, hit, miss, heal and fanfares.
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  const c = ensureAudio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  move: () => tone(300, 0.09, 'triangle', 0.07, 120),
  attack: () => { tone(180, 0.14, 'sawtooth', 0.14, -90); tone(720, 0.08, 'square', 0.05); },
  miss: () => tone(520, 0.12, 'sine', 0.08, -260),
  heal: () => { tone(523, 0.12, 'sine', 0.09); setTimeout(() => tone(784, 0.16, 'sine', 0.09), 80); },
  end: () => tone(440, 0.12, 'triangle', 0.1),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 110)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.1), i * 140)),
};
