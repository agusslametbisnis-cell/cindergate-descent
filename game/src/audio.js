// Tiny WebAudio synth: card snaps, hits, heals — no audio files needed.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  play()  { tone(520, 0.09, 'triangle', 0.10, 240); },
  hit()   { tone(160, 0.16, 'sawtooth', 0.14, -90); },
  block() { tone(300, 0.12, 'square', 0.07, -60); },
  heal()  { tone(660, 0.22, 'sine', 0.10, 220); },
  draw()  { tone(880, 0.06, 'triangle', 0.05, 120); },
  win()   { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.12), i * 130)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'sine', 0.12), i * 170)); },
};
