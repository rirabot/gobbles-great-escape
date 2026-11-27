// Farmer Gus, the chaser: he never stops coming. His gap behind Gobble shrinks
// on every hit and creeps in over time; a golden drumstick buys a burst of
// distance. When the gap closes, dinner is served.

import { FARMER, TURKEY } from './config.js';

export const FARMER_TAUNTS = [
  'Come back here, dinner!',
  "You can't outrun Thanksgiving!",
  'My oven is already warm!',
  'Gobble gobble... gotcha soon!',
  'That turkey is MINE!',
];

export function createFarmer(random) {
  return {
    /** Pixels between Gobble's tail and Gus's reaching hands. */
    gap: FARMER.startGap,
    /** Running-cycle phase, for his legs. */
    runPhase: 0,
    /** Seconds until his next taunt. */
    tauntTimer: 4,
    /** The taunt currently showing (empty when none). */
    taunt: '',
    tauntTimer2: 0,
    random,
  };
}

export function farmerBox(farmer) {
  const x = TURKEY.x - farmer.gap - FARMER.width;
  return { x, y: 640 - FARMER.height, width: FARMER.width, height: FARMER.height };
}

export function farmerHit(farmer) {
  farmer.gap = Math.max(0, farmer.gap - FARMER.hitGain);
}

export function farmerBurst(farmer) {
  farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.drumstickPush);
}

export function farmerNearMiss(farmer) {
  farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.nearMissPush);
}

/** Advance the farmer one fixed step; returns true when he catches Gobble. */
export function stepFarmer(farmer, dt, speed) {
  farmer.gap = Math.max(0, farmer.gap - FARMER.creepPerSecond * dt);
  farmer.runPhase += dt * (speed / 30);
  farmer.tauntTimer -= dt;
  if (farmer.tauntTimer <= 0) {
    farmer.taunt = FARMER_TAUNTS[Math.floor(farmer.random() * FARMER_TAUNTS.length)];
    farmer.tauntTimer2 = 2.2;
    farmer.tauntTimer = 5 + farmer.random() * 4;
  }
  if (farmer.tauntTimer2 > 0) farmer.tauntTimer2 = Math.max(0, farmer.tauntTimer2 - dt);
  return farmer.gap <= 0;
}

export function resetFarmer(farmer) {
  farmer.gap = FARMER.startGap;
  farmer.taunt = '';
  farmer.tauntTimer = 4;
  farmer.tauntTimer2 = 0;
}
