// Gobble's Great Escape — the rules and state, with no drawing and no browser
// in it: the turkey, Farmer Gus behind him, the hazards and pickings, the three
// stages, score, hearts and the escape. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (and play sounds)
// without the world knowing about screens or speakers.

import { ESCAPE_DISTANCE, FIELD, LIVES, OBSTACLE, PICKUP, PX_PER_METRE, STEP } from './config.js';
import { createTurkey, stepTurkey, turkeyBox, turkeyHit, turkeyJump, turkeySlide, createParticles } from './turkey.js';
import { createFarmer, resetFarmer, stepFarmer, farmerHit, farmerBurst, farmerNearMiss } from './farmer.js';
import { createHazards, obstacleBox, KIND_CORN, KIND_DRUMSTICK, KIND_BRANCH, KIND_KNIFE, KIND_PIN } from './hazards.js';
import { stageForDistance } from './stages.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_DRUMSTICK = 4;
export const EVENT_NEARMISS = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_STAGE = 64;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer(random);
  const hazards = createHazards(random);
  const particles = createParticles(random);
  const popups = [];
  for (let index = 0; index < 8; index += 1) {
    popups.push({ active: false, x: 0, y: 0, text: '', life: 0, maxLife: 1, color: '#fff', size: 28 });
  }
  const state = {
    turkey,
    farmer,
    hazards,
    particles,
    popups,
    score: 0,
    /** Bonus points from corn, drumsticks and near misses (score = distance + bonus). */
    bonus: 0,
    distance: 0,
    hearts: LIVES,
    stageIndex: 0,
    stage: null,
    speed: 330,
    elapsed: 0,
    spawnTimer: 0,
    cornTimer: 0,
    drumstickTimer: 0,
    shakeTime: 0,
    banner: '',
    bannerTimer: 0,
    /** A big shout drawn over the play scene (used by the danger screenshot). */
    cue: '',
    /** Close-up field framing for the danger screenshot only (shots.js sets it). */
    dangerCloseup: false,
    escaped: false,
    caught: false,
    scroll: 0,
  };

  function popup(text, x, y, color, size) {
    for (let index = 0; index < popups.length; index += 1) {
      const item = popups[index];
      if (item.active) continue;
      item.active = true;
      item.text = text;
      item.x = x;
      item.y = y;
      item.color = color;
      item.size = size;
      item.life = 1.1;
      item.maxLife = 1.1;
      return;
    }
  }

  function showBanner(text, seconds) {
    state.banner = text;
    state.bannerTimer = seconds;
  }

  function reset() {
    turkey.x = 300;
    turkey.feet = 0;
    turkey.velocityY = 0;
    turkey.grounded = true;
    turkey.sliding = false;
    turkey.slideTimer = 0;
    turkey.invulnerable = 0;
    turkey.squash = 1;
    turkey.runPhase = 0;
    turkey.featherBurst = 0;
    resetFarmer(farmer);
    hazards.reset();
    particles.reset();
    for (const item of popups) item.active = false;
    state.score = 0;
    state.bonus = 0;
    state.distance = 0;
    state.hearts = LIVES;
    state.stageIndex = 0;
    state.stage = stageForDistance(0).stage;
    state.speed = state.stage.speed;
    state.elapsed = 0;
    state.spawnTimer = 0.7;
    state.cornTimer = 1.2;
    state.drumstickTimer = 8;
    state.shakeTime = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.cue = '';
    state.dangerCloseup = false;
    state.escaped = false;
    state.caught = false;
    state.scroll = 0;
  }

  function jump() {
    return turkeyJump(turkey);
  }

  function slide() {
    return turkeySlide(turkey);
  }

  /**
   * One fixed step. `input` is { jump, slide } for this step; with `harmless`
   * set (the title screen's backdrop) things scroll but nothing touches the
   * turkey and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.escaped || state.caught) return events;
    state.elapsed += dt;
    const found = stageForDistance(state.distance);
    if (found.index !== state.stageIndex) {
      state.stageIndex = found.index;
      state.stage = found.stage;
      state.speed = found.stage.speed;
      showBanner(found.stage.banner, 2.2);
      events |= EVENT_STAGE;
    }
    state.speed = state.stage.speed;
    state.distance += (state.speed * dt) / PX_PER_METRE;
    state.scroll += state.speed * dt;

    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      particles.confetti(turkey.x + 40, FIELD.groundY - 260);
      return EVENT_ESCAPED;
    }

    stepTurkey(turkey, dt, input.jump, input.slide, state.speed);
    if (stepFarmer(farmer, dt, state.speed)) {
      state.caught = true;
      return EVENT_CAUGHT;
    }

    // Spawning: obstacles on one timer, corn arcs on another, drumsticks rare.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      hazards.spawnObstacle(state.stage.weights);
      state.spawnTimer = Math.max(1.45, state.stage.spawnInterval + (random() - 0.5) * 0.2);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      hazards.spawnCorn();
      state.cornTimer = PICKUP.cornInterval + random() * 0.9;
    }
    state.drumstickTimer -= dt;
    if (state.drumstickTimer <= 0) {
      hazards.spawnPickup(KIND_DRUMSTICK, 160);
      state.drumstickTimer = PICKUP.drumstickInterval + random() * 4;
    }

    const box = turkeyBox(turkey);
    const speed = state.speed;

    for (let index = 0; index < hazards.obstacles.length; index += 1) {
      const item = hazards.obstacles[index];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.kind === KIND_KNIFE && item.falling) {
        item.y += item.fallSpeed * dt;
        if (item.y >= FIELD.groundY - item.height) {
          item.y = FIELD.groundY - item.height;
          item.falling = false;
        }
      }
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      // Near-miss clearance while the turkey and the obstacle share the lane.
      const obstacle = obstacleBox(item);
      const sharingLane = item.x < box.x + box.width && item.x + item.width > box.x;
      if (sharingLane && !harmless) {
        let clearance;
        if (item.kind === KIND_BRANCH) clearance = box.y - (obstacle.y + obstacle.height);
        else clearance = obstacle.y - (box.y + box.height);
        if (clearance < item.minGap) item.minGap = clearance;
      }
      if (item.x + item.width < box.x && !item.passed) {
        item.passed = true;
        if (!harmless && item.minGap < 30 && item.minGap > -999) {
          state.bonus += PICKUP.nearMissPoints;
          farmerNearMiss(farmer);
          popup('CLOSE ONE! +25', box.x - 20, box.y - 60, '#ffc93c', 30);
          events |= EVENT_NEARMISS;
        }
      }
      if (harmless || turkey.invulnerable > 0) continue;
      if (overlaps(obstacle, box)) {
        item.active = false;
        state.hearts -= 1;
        farmerHit(farmer);
        turkeyHit(turkey);
        particles.feathers(box.x + box.width / 2, box.y + box.height / 2);
        state.shakeTime = 0.35;
        popup('OUCH!', box.x, box.y - 70, '#ff5340', 34);
        events |= EVENT_HIT;
        if (state.hearts <= 0) {
          state.caught = true;
          return events | EVENT_CAUGHT;
        }
      }
    }

    for (let index = 0; index < hazards.pickups.length; index += 1) {
      const item = hazards.pickups[index];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      const pickupBox = { x: item.x, y: item.y, width: item.width, height: item.height };
      if (overlaps(pickupBox, box)) {
        item.active = false;
        if (item.kind === KIND_CORN) {
          state.bonus += PICKUP.cornPoints;
          popup('+10', box.x + 10, box.y - 40, '#ffd94d', 26);
          events |= EVENT_PICKUP;
        } else {
          state.bonus += PICKUP.drumstickPoints;
          farmerBurst(farmer);
          popup('DRUMSTICK! +50', box.x - 30, box.y - 60, '#ffc93c', 30);
          events |= EVENT_DRUMSTICK;
        }
      }
    }

    state.score = Math.floor(state.distance) + state.bonus;
    particles.step(dt, !harmless && turkey.grounded, turkey.x, turkey.feet);
    for (let index = 0; index < popups.length; index += 1) {
      const item = popups[index];
      if (!item.active) continue;
      item.life -= dt;
      item.y -= 34 * dt;
      if (item.life <= 0) item.active = false;
    }
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) state.banner = '';
    }
    return events;
  }

  reset();
  return { state, reset, step, jump, slide, popup };
}
