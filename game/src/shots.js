// The screenshot scenes behind ?shot=start|play|end. Each one stages the real world
// at a fixed point of the session and paints it, so the frame is what the game
// really looks like and the same seed always gives the same frame.
import { scatter, settleAll, settleFirst } from './world.js';
import { SCREEN_BREATH, SCREEN_PLAY } from './render.js';

/**
 * Stage `world` for the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    settleFirst(world, Math.ceil(world.pieces.length * 0.6));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    settleAll(world);
    return { screen: SCREEN_BREATH };
  }
  scatter(world, 1);
  return { screen: SCREEN_PLAY };
}
