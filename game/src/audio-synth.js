// Synthesized WebAudio: cast whoosh, plop, bite blip, reel clicks, splash, fanfare.
let ctx = null;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = .12, slideTo = null, delay = 0) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + delay, osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + .02);
}
function noise(dur, gain = .1, freq = 800, delay = 0) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + delay, len = ac.sampleRate * dur;
  const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination); src.start(t);
}
export const sfx = {
  cast() { noise(.35, .06, 1400); },
  plop() { tone(420, .16, 'sine', .14, 130); noise(.12, .05, 600); },
  nibble() { tone(880, .07, 'triangle', .06); },
  bite() { tone(1320, .12, 'square', .07); tone(1760, .16, 'square', .06, null, .09); noise(.2, .09, 900); },
  hook() { tone(660, .1, 'triangle', .12, 990); },
  reel() { tone(1900 + Math.random() * 500, .03, 'square', .018); },
  splash() { noise(.45, .13, 700); },
  snap() { tone(1400, .2, 'sawtooth', .1, 200); },
  coin() { tone(1568, .09, 'triangle', .1); tone(2093, .18, 'triangle', .1, null, .08); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .12, null, i * .13)); },
  click() { tone(700, .05, 'triangle', .05); },
  thunder() { noise(1.1, .16, 120); },
};
