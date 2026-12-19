// Game-show sound effects, synthesized with Web Audio (no audio files),
// plus an optional announcer using the browser's built-in voice.

let ctx = null;
let soundOn = true;
let announcerOn = true;

export function configureSound({ sound, announcer }) {
  soundOn = sound;
  announcerOn = announcer;
  if (!announcer) stopAnnouncer();
}

// Browsers only allow audio after a user gesture; unlock on the first one.
function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  ctx?.resume?.();
}
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlock, { capture: true });
}

function tone(freq, { at = 0, dur = 0.15, type = 'sine', vol = 0.18, slideTo } = {}) {
  if (!soundOn || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  tick: () => tone(1200, { dur: 0.05, type: 'square', vol: 0.06 }),
  lastTick: () => tone(1500, { dur: 0.08, type: 'square', vol: 0.1 }),
  correct: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.08, dur: 0.35, type: 'triangle', vol: 0.2 })),
  wrong: () => {
    tone(140, { dur: 0.35, type: 'sawtooth', vol: 0.14 });
    tone(147, { dur: 0.35, type: 'square', vol: 0.08 });
  },
  timeUp: () => [440, 370, 311, 262].forEach((f, i) => tone(f, { at: i * 0.14, dur: 0.22, type: 'sawtooth', vol: 0.1 })),
  pass: () => tone(500, { dur: 0.25, type: 'triangle', vol: 0.12, slideTo: 250 }),
  reveal: () => tone(300, { dur: 0.3, type: 'sine', vol: 0.1, slideTo: 900 }),
  move: () => tone(660, { dur: 0.035, type: 'sine', vol: 0.05 }),
  select: () => tone(880, { dur: 0.06, type: 'triangle', vol: 0.08 }),
  fanfare: () => {
    const notes = [523, 523, 523, 659, 784, 659, 784, 1047];
    const times = [0, 0.12, 0.24, 0.36, 0.6, 0.78, 0.9, 1.1];
    notes.forEach((f, i) => tone(f, { at: times[i], dur: i === notes.length - 1 ? 0.8 : 0.16, type: 'triangle', vol: 0.18 }));
  },
};

export function announce(text) {
  if (!announcerOn || typeof speechSynthesis === 'undefined') return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.05;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}

export function stopAnnouncer() {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}
