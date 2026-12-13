// Tiny WebAudio cues, made on the spot: hops, pickups, gates, the win.

let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}

export function playCue(name) {
  switch (name) {
    case 'step': tone(220, 0.05, 'triangle', 0.02); break;
    case 'bump': tone(110, 0.09, 'square', 0.03); break;
    case 'locked': tone(160, 0.14, 'square', 0.05); tone(140, 0.16, 'square', 0.05, 0.1); break;
    case 'key': tone(880, 0.1, 'sine', 0.07); tone(1320, 0.16, 'sine', 0.07, 0.09); break;
    case 'flask': tone(520, 0.18, 'sine', 0.07, 0, 780); break;
    case 'gate': tone(196, 0.35, 'sawtooth', 0.05, 0, 98); tone(392, 0.2, 'triangle', 0.06, 0.3); break;
    case 'chalk': tone(1400, 0.06, 'triangle', 0.04); break;
    case 'thread': tone(660, 0.25, 'sine', 0.06, 0, 990); break;
    case 'dark': tone(330, 0.6, 'sine', 0.08, 0, 110); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, i * 0.13)); break;
  }
}
