// Boot and the one loop: input is read every frame, the world advances in small
// fixed steps, and the renderer paints what is there. The session has two screens:
// the slow puzzle, and the breathing close once every piece has settled.
//
// ?seed=N fixes the scattered ring. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { CFG } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { setVolume } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
createInput(canvas, world, () => renderer.centre());

function announce() {
  const n = world.pieces.filter((p) => p.settled).length;
  status.textContent = world.phase === 'breath'
    ? `${CFG.title}: the puzzle is done. Breathe slowly, then sleep.`
    : `${CFG.title}: ${n} of ${world.pieces.length} pieces settled. Drag a piece to turn it home.`;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  announce();
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      stepWorld(world, STEP);
      acc -= STEP;
    }
    renderer.draw(world, world.phase === 'breath' ? 'breath' : 'play');
    setVolume(1 - 0.85 * (world.pieces.filter((p) => p.settled).length / world.pieces.length));
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
