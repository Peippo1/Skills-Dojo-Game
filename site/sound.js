// Chip-style music and effects made with the Web Audio API. No audio files.
// The tunes are original.

const NOTE = (n) => 440 * 2 ** ((n - 69) / 12);

// Each tune is 32 steps: lead and bass as MIDI notes, 0 is a rest.
const TUNES = {
  calm: {
    bpm: 92,
    lead: [74, 0, 0, 76, 0, 0, 79, 0, 76, 0, 74, 0, 71, 0, 0, 0, 69, 0, 0, 71, 0, 0, 74, 0, 71, 0, 69, 0, 67, 0, 0, 0],
    bass: [43, 0, 0, 0, 50, 0, 0, 0, 40, 0, 0, 0, 47, 0, 0, 0, 45, 0, 0, 0, 52, 0, 0, 0, 38, 0, 0, 0, 50, 0, 0, 0],
  },
  bout: {
    bpm: 116,
    lead: [76, 75, 76, 0, 71, 0, 72, 0, 74, 73, 74, 0, 69, 0, 71, 0, 72, 71, 72, 76, 0, 79, 78, 0, 77, 0, 74, 0, 71, 0, 68, 0],
    bass: [40, 40, 52, 40, 40, 40, 52, 40, 38, 38, 50, 38, 38, 38, 50, 38, 36, 36, 48, 36, 36, 36, 48, 36, 35, 35, 47, 35, 35, 35, 47, 35],
  },
};

let ctx = null, out = null, timer = 0, tune = '', step = 0, next = 0;
export let muted = false;

function tone(freq, at, len, type, vol, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02);
}

/** Must be called from a click or key press, or browsers refuse to play. */
export function unlock() {
  try {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ctx = new Ctx(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch { ctx = null; } // The game is fully playable in silence.
}

export function setMuted(on) { muted = on; if (out) out.gain.value = on ? 0 : 0.5; }

export function play(name) {
  if (tune === name) return;
  tune = name; step = 0; clearInterval(timer);
  if (!name || !ctx) { if (!ctx) tune = ''; return; }
  next = ctx.currentTime + 0.05;
  timer = setInterval(() => {
    if (document.hidden) { next = ctx.currentTime + 0.1; return; }
    const t = TUNES[tune], len = 60 / t.bpm / 2;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
    while (next < ctx.currentTime + 0.2) {
      const i = step % 32;
      if (t.lead[i] && Math.floor(step / 32) % 4 !== 3) tone(NOTE(t.lead[i]), next, len * 1.5, 'square', 0.055);
      if (t.bass[i]) tone(NOTE(t.bass[i]), next, len * 1.3, 'triangle', 0.17);
      if (i % 4 === 2) tone(6000, next, 0.025, 'square', 0.012);
      step++; next += len;
    }
  }, 60);
}

export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'jump') tone(260, t, 0.16, 'square', 0.07, 320);
  if (name === 'hurt') tone(240, t, 0.28, 'sawtooth', 0.12, -190);
  if (name === 'pick') [76, 81, 88].forEach((n, i) => tone(NOTE(n), t + i * 0.07, 0.14, 'square', 0.07));
  if (name === 'coin') { tone(NOTE(88), t, 0.06, 'square', 0.045); tone(NOTE(93), t + 0.05, 0.12, 'square', 0.045); }
  if (name === 'level') [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), t + i * 0.07, 0.22, 'square', 0.08));
  if (name === 'zing') [64, 71, 76, 83].forEach((n, i) => tone(NOTE(n), t + i * 0.045, 0.18, 'square', 0.09));
  if (name === 'fair') tone(NOTE(62), t, 0.15, 'square', 0.08);
  if (name === 'flop') [58, 57, 56, 51].forEach((n, i) => tone(NOTE(n), t + i * 0.13, 0.2, 'triangle', 0.18));
  if (name === 'fight') for (let i = 0; i < 6; i++) tone(NOTE(55 + i * 5), t + i * 0.055, 0.1, 'sawtooth', 0.07);
  if (name === 'bong') bong(t, 52);
}

function bong(at, n, len = 2.2) {
  tone(NOTE(n), at, len, 'triangle', 0.32); tone(NOTE(n) * 2.02, at, len * 0.6, 'sine', 0.12); tone(NOTE(n) * 2.98, at, len * 0.35, 'sine', 0.07);
}

