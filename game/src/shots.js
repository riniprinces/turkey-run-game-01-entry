// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by an
// autopilot, so the frame is what a real game looks like and the same seed always
// gives the same frame. The play pilot plays well; the caught pilot reacts late
// and never dodges the farmer's knives, so it gets grabbed; the escaped pilot
// plays well all the way to the woods.
import { FIELD, GOAL_METRES, STEP } from './config.js';
import {
  JUMP_KINDS, SLIDE_KINDS, EVENT_OVER, KIND_BALE, KIND_HAYSTACK, KIND_KNIFE_HIGH, KIND_KNIFE_LOW, KIND_OVEN,
} from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const LIMIT_SECONDS = 900;

/**
 * The autopilot. Ground hazards are jumped or slid under when they are about a
 * third of a second away — late enough to clear wide ones (the oven) and early
 * enough to land past them. The farmer's knives fly in from the left, behind the
 * turkey, so they are handled on their own: slide under a high knife, jump a low
 * one. The caught pilot never answers a knife, which is how it gets grabbed.
 */
function autopilot(state, skillful) {
  const turkey = state.turkey;
  if (turkey.hidden) return { jump: false, slide: false, slideHeld: false };

  // Knives first: they come from behind and arrive fast. Jumping clears both
  // heights (a high knife passes under the turkey's feet, a low one too), so the
  // pilot jumps either kind while grounded. The caught pilot never answers one.
  if (skillful) {
    for (let i = 0; i < state.obstacles.length; i += 1) {
      const item = state.obstacles[i];
      if (!item.active) continue;
      if ((item.kind === KIND_KNIFE_HIGH || item.kind === KIND_KNIFE_LOW)
        && item.x + item.width > turkey.x - 60 && item.x < turkey.x + turkey.width + 140) {
        return { jump: turkey.grounded, slide: false, slideHeld: false };
      }
    }
  }

  let nearest = null;
  let nearestGap = Infinity;
  for (let i = 0; i < state.obstacles.length; i += 1) {
    const item = state.obstacles[i];
    if (!item.active || item.kind === KIND_HAYSTACK) continue;
    if (item.kind === KIND_KNIFE_HIGH || item.kind === KIND_KNIFE_LOW) continue;
    const gap = item.x - (turkey.x + turkey.width);
    if (gap < -40 || gap >= nearestGap) continue;
    nearest = item;
    nearestGap = gap;
  }
  if (nearest === null) return { jump: false, slide: false, slideHeld: false };
  // Wide, tall hazards must be jumped late, so the turkey is still high when
  // their rear edge passes; narrow ones can be jumped earlier. Fractions are of
  // the run speed, so the timing holds as the run speeds up.
  const jumpSeconds = skillful
    ? (nearest.kind === KIND_OVEN ? 0.2 : nearest.kind === KIND_BALE ? 0.3 : 0.35)
    : 110 / state.speed;
  const jumpRange = state.speed * jumpSeconds;
  const slideRange = skillful ? state.speed * 0.25 : 60;
  if (JUMP_KINDS.has(nearest.kind)) {
    const want = nearestGap < jumpRange && turkey.grounded;
    return { jump: want, slide: false, slideHeld: false };
  }
  if (SLIDE_KINDS.has(nearest.kind)) {
    const want = nearestGap < slideRange;
    return { jump: false, slide: want && turkey.grounded && !turkey.sliding, slideHeld: want };
  }
  return { jump: false, slide: false, slideHeld: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Names: start, play, caught, escaped; anything else is start.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, false, false, true);
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  const skillful = name !== 'caught';
  const limit = name === 'play' ? PLAY_SECONDS : LIMIT_SECONDS;
  let over = false;
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(state, skillful);
    if (world.step(STEP, move.jump, move.slide, move.slideHeld, false) & EVENT_OVER) {
      over = true;
      break;
    }
    if (name === 'play' && state.distance >= GOAL_METRES) break;
  }
  if (name === 'escaped') {
    return { screen: state.over === 'escaped' ? SCREEN_ESCAPED : SCREEN_PLAY, best: Math.max(1240, state.score) };
  }
  if (name === 'caught') {
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.max(1240, state.score) };
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.max(1240, state.score) };
}
