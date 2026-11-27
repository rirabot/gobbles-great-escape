// Hazards and pickups: what Gobble jumps over, slides under, dodges and eats.
// Every obstacle is a box the turkey must clear by jumping or sliding; knives
// fall from the sky first and stick in the ground as a second chance to clear.

import { FIELD, POOL_SIZE } from './config.js';

export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_PIN = 2;
export const KIND_BRANCH = 3;
export const KIND_KNIFE = 4;
export const KIND_OVEN = 5;
export const KIND_CORN = 6;
export const KIND_DRUMSTICK = 7;

/** Spawn weights are read from the current stage: [hay, fence, pin, branch, knife, oven]. */
const KIND_BY_WEIGHT = [KIND_HAY, KIND_FENCE, KIND_PIN, KIND_BRANCH, KIND_KNIFE, KIND_OVEN];

export function pickObstacleKind(weights, random) {
  let roll = random();
  for (let index = 0; index < weights.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return KIND_BY_WEIGHT[index];
  }
  return KIND_HAY;
}

function obstacleSize(kind, random) {
  switch (kind) {
    case KIND_HAY:
      return { width: 76, height: 62 };
    case KIND_FENCE:
      return { width: 44, height: 84 };
    case KIND_PIN:
      return { width: 66, height: 30 };
    case KIND_BRANCH:
      return { width: 120, height: 26 };
    case KIND_KNIFE:
      return { width: 34, height: 88 };
    case KIND_OVEN:
      return { width: 118, height: 104 };
    default:
      return { width: 60, height: 60 };
  }
}

/**
 * The box an obstacle blocks. Branch hangs low (slide under it); a falling
 * knife blocks only its blade while it drops, then sticks in the ground.
 */
export function obstacleBox(item) {
  if (item.kind === KIND_BRANCH) {
    return { x: item.x, y: FIELD.groundY - 118, width: item.width, height: 26 };
  }
  if (item.kind === KIND_KNIFE && item.falling) {
    return { x: item.x + 6, y: item.y, width: item.width - 12, height: item.height };
  }
  return { x: item.x, y: FIELD.groundY - item.height, width: item.width, height: item.height };
}

export function createHazards(random) {
  const obstacles = [];
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0, falling: false, fallSpeed: 0, passed: false, minGap: Infinity });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, passed: false });
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) if (!obstacles[index].active) return obstacles[index];
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) if (!pickups[index].active) return pickups[index];
    return null;
  }

  function spawnObstacle(weights) {
    const item = freeObstacle();
    if (item === null) return;
    const kind = pickObstacleKind(weights, random);
    const size = obstacleSize(kind, random);
    item.active = true;
    item.kind = kind;
    item.width = size.width;
    item.height = size.height;
    item.x = FIELD.width + 40;
    item.y = 0;
    item.passed = false;
    item.minGap = Infinity;
    if (kind === KIND_KNIFE) {
      item.falling = true;
      item.y = -size.height;
      item.fallSpeed = 620 + random() * 160;
      item.x = FIELD.width + 40 + random() * 120;
    } else {
      item.falling = false;
      item.fallSpeed = 0;
    }
  }

  function spawnPickup(kind, heightAboveGround) {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.width = kind === KIND_DRUMSTICK ? 44 : 34;
    item.height = kind === KIND_DRUMSTICK ? 44 : 38;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - heightAboveGround - item.height;
    item.passed = false;
  }

  function spawnCorn() {
    // Corn floats at jump height or on the ground, in little arcs of three.
    const baseHeight = random() < 0.5 ? 30 : 150;
    for (let index = 0; index < 3; index += 1) {
      const item = freePickup();
      if (item === null) return;
      item.active = true;
      item.kind = KIND_CORN;
      item.width = 34;
      item.height = 38;
      item.x = FIELD.width + 40 + index * 52;
      item.y = FIELD.groundY - baseHeight - item.height + (index === 1 ? -26 : 0);
      item.passed = false;
    }
  }

  function reset() {
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
  }

  return { obstacles, pickups, spawnObstacle, spawnPickup, spawnCorn, reset };
}
