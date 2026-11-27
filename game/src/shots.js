// The screenshot scenes behind ?shot=start|play|danger|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by an autopilot, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { KIND_BRANCH, KIND_KNIFE, KIND_OVEN } from './hazards.js';
import { turkeyBox } from './turkey.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const LIMIT_SECONDS = 300;
const SAMPLE = STEP;

/** The good pilot: jumps in time, slides under branches, never panics. */
export function goodAutopilot(state) {
  const turkey = state.turkey;
  const ahead = [];
  for (let index = 0; index < state.hazards.obstacles.length; index += 1) {
    const item = state.hazards.obstacles[index];
    if (!item.active) continue;
    if (item.x + item.width < TURKEY.x) continue;
    ahead.push(item);
  }
  if (ahead.length === 0) return { jump: false, slide: false };
  ahead.sort((a, b) => a.x - b.x);
  const nearest = ahead[0];
  // Gap and take-off use the forgiving hitbox, not the visual feathers.
  const turkeyRight = TURKEY.x + TURKEY.hitX + TURKEY.hitWidth;
  const gap = nearest.x - turkeyRight;
  // Obstacles bunched together count as one wide obstacle: one jump must
  // carry Gobble past the whole cluster, not just the first of it.
  let clusterEnd = nearest.x + nearest.width;
  for (let index = 1; index < ahead.length; index += 1) {
    if (ahead[index].x - clusterEnd < 140) clusterEnd = ahead[index].x + ahead[index].width;
    else break;
  }
  const clusterWidth = clusterEnd - nearest.x;
  // Gobble's feet stay above the tallest obstacle (104px) only until
  // `safeTime` into the jump; the take-off point counts the travel in that
  // window, the cluster's width and his own body.
  const safeTime = (TURKEY.jumpVelocity + Math.sqrt(TURKEY.jumpVelocity * TURKEY.jumpVelocity - 2 * TURKEY.gravity * 104)) / TURKEY.gravity;
  const safeTravel = safeTime * state.speed;
  const takeoff = Math.max(95, safeTravel - clusterWidth - TURKEY.hitWidth - 12);
  if (nearest.kind === KIND_BRANCH) {
    // Keep sliding (refreshing the slide) while the branch is anywhere
    // overhead or about to be — a held slide lasts the whole pass.
    if (gap < 200 && gap > -170 && turkey.grounded) return { jump: false, slide: true };
    return { jump: false, slide: false };
  }
  if (gap < takeoff && turkey.grounded) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

/** The panicked pilot: reacts far too late and never slides — it gets caught. */
function recklessAutopilot(state) {
  const turkey = state.turkey;
  let nearest = null;
  for (let index = 0; index < state.hazards.obstacles.length; index += 1) {
    const item = state.hazards.obstacles[index];
    if (!item.active) continue;
    if (item.x + item.width < TURKEY.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  if (nearest === null) return { jump: false, slide: false };
  const gap = nearest.x - (TURKEY.x + TURKEY.width);
  // Only when the obstacle is already on top of Gobble — by then his feet
  // are still low enough to clip the oven, the fence, even a hay bale, and
  // jumping into a low branch instead of sliding under it.
  if (gap < 0 && turkey.grounded) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

/**
 * True when a knife or an oven is rolling into frame just ahead of Gobble
 * (x 430–700 in field coordinates) — the hazard the danger shot must show.
 * Obstacles roll in from the right, so the first sighting lands near x 700,
 * right of centre, not at the frame's edge.
 */
function hazardInFrame(state) {
  for (let index = 0; index < state.hazards.obstacles.length; index += 1) {
    const item = state.hazards.obstacles[index];
    if (!item.active) continue;
    if (item.kind !== KIND_OVEN && item.kind !== KIND_KNIFE) continue;
    if (item.x >= 430 && item.x <= 700) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, danger or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'danger' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { jump: false, slide: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, goodAutopilot(state), false);
      if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    }
    return { screen: state.caught || state.escaped ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }

  if (name === 'danger') {
    // Run well until the kitchen, then panic: two hits leave one heart and
    // Gus breathing down Gobble's neck — freeze the frame right there, but
    // only once a knife or an oven is rolling into frame ahead of Gobble,
    // so the shot shows the danger, not empty sky.
    let steps = 0;
    const maxSteps = LIMIT_SECONDS / STEP;
    let panicking = false;
    let dangerReady = false;
    let waitSteps = 0;
    // At most 10 seconds to let a knife/oven roll into frame; then take the
    // shot anyway (the old freeze), so the scene always renders. Never wait
    // past 1340m, so the shot stays in the Kitchen.
    const maxWaitSteps = 600;
    while (steps < maxSteps) {
      const pilot = panicking && !dangerReady ? recklessAutopilot(state) : goodAutopilot(state);
      const events = world.step(STEP, pilot, false);
      steps += 1;
      if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
      if (!panicking && state.distance >= 900) panicking = true;
      if (!dangerReady && panicking && state.hearts === 1 && state.farmer.gap < 130) dangerReady = true;
      if (dangerReady) {
        waitSteps += 1;
        if (hazardInFrame(state) || waitSteps >= maxWaitSteps || state.distance >= 1340) break;
      }
    }
    // Freeze Gobble standing tall, not squashed flat from the hit that cost
    // the second heart — the danger is Gus behind him, not a dead turkey.
    state.turkey.squash = 1;
    state.turkey.featherBurst = 0;
    state.cue = 'CLOSE ONE!';
    // Close-up framing for this shot only, and no shake on a frozen frame.
    state.dangerCloseup = true;
    state.shakeTime = 0;
    // The OUCH! shout from the hit that cost the second heart may have
    // faded while waiting for a hazard — shout it again at the freeze so the
    // frame still shows the hit that just happened.
    const box = turkeyBox(state.turkey);
    world.popup('OUCH!', box.x, box.y - 70, '#ff5340', 34);
    return { screen: state.caught || state.escaped ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }

  // end: the good pilot runs the whole escape.
  for (let index = 0; index < LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, goodAutopilot(state), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  return { screen: SCREEN_OVER, best: state.score };
}
