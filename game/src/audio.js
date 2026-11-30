// Ember Clash — all sound is synthesised live with WebAudio. No audio files are
// shipped, so the game loads nothing and stays silent until the first key press
// or click (browsers require a user gesture before sound starts).

let ctx = null;
let muted = false;

function audioContext() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from any user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  audioContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  jab() { noise(0.07, 0.25, 2400); tone(190, 0.06, 'square', 0.10, 90); },
  kick() { noise(0.12, 0.32, 1400); tone(130, 0.11, 'square', 0.14, 55); },
  uppercut() { tone(220, 0.16, 'sawtooth', 0.14, 620); noise(0.1, 0.2, 3000); },
  sweep() { noise(0.1, 0.28, 1100); tone(150, 0.09, 'triangle', 0.16, 70); },
  hit(light) { noise(light ? 0.08 : 0.14, 0.4, 1800); tone(light ? 320 : 210, 0.1, 'square', 0.2, 70); },
  block() { tone(520, 0.07, 'square', 0.12, 380); noise(0.05, 0.15, 4000); },
  fireball() { tone(420, 0.28, 'sawtooth', 0.14, 90); noise(0.22, 0.14, 2600); },
  super() { tone(180, 0.5, 'sawtooth', 0.2, 900); noise(0.4, 0.2, 3200); },
  jump() { tone(280, 0.12, 'sine', 0.1, 560); },
  dash() { noise(0.09, 0.18, 3200); },
  ko() { tone(90, 0.7, 'sawtooth', 0.25, 38); noise(0.6, 0.3, 700); },
  round() { tone(660, 0.12, 'square', 0.16); setTimeout(() => tone(880, 0.2, 'square', 0.16), 130); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.18), i * 140)); },
  select() { tone(740, 0.07, 'square', 0.12, 990); },
};
