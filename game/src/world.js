// The puzzle's state and its only rules. The ring holds CFG.pieces wedges; each one
// has a home angle at the pale mark near the top. Drag a wedge and it turns slowly
// with your pointer; let go within a hair of home and it settles with a soft glow.
// There is no score, no timer and no fail state: settling pieces only dims the scene
// and quiets the sound, and when the last one settles the session breathes out.
import { CFG } from './config.js';
import { createRandom } from './random.js';

/** How close to home, in radians, a wedge must be to settle. */
const SNAP = 0.07;

export function createWorld(seed) {
  const rng = createRandom(seed);
  const state = {
    pieces: [],
    phase: 'play',
    breathT: 0,
    chime: 0,
    time: 0,
  };
  for (let i = 0; i < CFG.pieces; i += 1) {
    const home = -Math.PI / 2 + (i * Math.PI * 2) / CFG.pieces;
    state.pieces.push({ home, angle: home + (rng() - 0.5) * 1.8, settled: false, glow: 0 });
  }
  return state;
}

/** How far a piece still has to turn, wrapped to (-PI, PI]. */
export function angleToHome(piece) {
  let d = piece.home - piece.angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Turn piece `i` by `delta` radians (already slowed by the caller). A settled piece
 * never moves again. Returns 'settled' on the frame a piece clicks home.
 */
export function turnPiece(state, i, delta) {
  const piece = state.pieces[i];
  if (!piece || piece.settled) return null;
  piece.angle += delta;
  if (Math.abs(angleToHome(piece)) < SNAP) {
    piece.angle = piece.home;
    piece.settled = true;
    piece.glow = 1;
    state.chime += 1;
    if (state.pieces.every((p) => p.settled)) state.phase = 'breath';
    return 'settled';
  }
  return null;
}

export function settledCount(state) {
  return state.pieces.reduce((n, p) => n + (p.settled ? 1 : 0), 0);
}

export function progress(state) {
  return settledCount(state) / state.pieces.length;
}

/** The scene's dimming: a little dusk at the start, near-night when all settle. */
export function dimLevel(state) {
  return 0.10 + 0.72 * progress(state);
}

/** The sound's volume: full at the start, a whisper when the puzzle is done. */
export function volumeLevel(state) {
  return 1 - 0.85 * progress(state);
}

/** Scatter the ring again from a fresh seed (used by the screenshot scenes). */
export function scatter(state, seed) {
  const rng = createRandom(seed);
  state.phase = 'play';
  state.breathT = 0;
  for (const piece of state.pieces) {
    piece.angle = piece.home + (rng() - 0.5) * 1.8;
    piece.settled = false;
    piece.glow = 0;
  }
}

/** Settle the first `k` pieces and leave the rest half-turned (the play scene). */
export function settleFirst(state, k) {
  for (let i = 0; i < state.pieces.length; i += 1) {
    const piece = state.pieces[i];
    if (i < k) {
      piece.angle = piece.home;
      piece.settled = true;
      piece.glow = 0.7;
    } else {
      piece.angle = piece.home + (i % 2 === 0 ? 0.9 : -0.7);
      piece.settled = false;
      piece.glow = 0;
    }
  }
  state.phase = 'play';
}

/** Settle every piece and open the breathing close (the end scene). */
export function settleAll(state) {
  for (const piece of state.pieces) {
    piece.angle = piece.home;
    piece.settled = true;
    piece.glow = 0.7;
  }
  state.phase = 'breath';
  state.breathT = 0.6;
}

/** Advance glow fade and the breathing clock; nothing here ever hurries. */
export function stepWorld(state, dt) {
  state.time += dt;
  for (const piece of state.pieces) piece.glow = Math.max(0, piece.glow - dt * 0.25);
  if (state.phase === 'breath') {
    const cycle = CFG.breathInSec + CFG.breathOutSec;
    state.breathT = (state.breathT + dt / cycle) % 1;
  }
}
