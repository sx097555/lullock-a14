// Sound, synthesized live with WebAudio: a low two-note pad that never startles and
// a soft chime each time a piece settles. No audio files, no network. The pad only
// starts after the first pointer or key gesture, as browsers require.
import { CFG } from './config.js';

let ctx = null;
let master = null;
let padOsc = [];
let enabled = true;

function ensureCtx() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 640;
  filter.connect(master);
  for (const freq of [110, 164.81]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0.5;
    osc.connect(g);
    g.connect(filter);
    osc.start();
    padOsc.push(osc);
  }
}

/** Begin the pad (call from a user gesture) and fade it to `level` (0..1). */
export function startSound() {
  ensureCtx();
  if (!ctx || !enabled) return;
  if (ctx.state === 'suspended') void ctx.resume();
  master.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2);
}

/** Follow the session's quieting: called every frame with volumeLevel(state). */
export function setVolume(level) {
  if (!ctx || !master || !enabled) return;
  master.gain.linearRampToValueAtTime(Math.max(0.001, 0.05 * level), ctx.currentTime + 0.8);
}

/** One soft chime when a piece settles home. */
export function playChime() {
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 523.25;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 1.5);
}

/** The centre disc toggles sound; the game stays playable either way. */
export function toggleSound() {
  enabled = !enabled;
  if (!ctx || !master) return enabled;
  master.gain.linearRampToValueAtTime(enabled ? 0.05 : 0.0001, ctx.currentTime + 0.4);
  return enabled;
}
