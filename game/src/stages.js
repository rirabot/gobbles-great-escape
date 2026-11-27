// The three stages of the escape, plus the Freedom Forest at the end: each one
// has its own palette, props, hazards and pace, so the run visibly changes as
// Gobble gets further from the farm.

export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    banner: 'THE FARMYARD — RUN, GOBBLE, RUN!',
    fromMetres: 0,
    skyTop: '#ff9a3d',
    skyBottom: '#ffd9a0',
    sun: '#fff3c4',
    ground: '#8a5a2e',
    groundDark: '#6b4423',
    hill: '#7fae4c',
    hillDark: '#5d8a38',
    speed: 330,
    spawnInterval: 0.98,
    /** Spawn weights: hay, fence, pin, branch, knife, oven. */
    weights: [0.42, 0.3, 0.18, 0.1, 0, 0],
  },
  {
    id: 'cornfield',
    name: 'THE CORNFIELD',
    banner: 'THE CORNFIELD — STAY LOW, STAY FAST!',
    fromMetres: 400,
    skyTop: '#e86a2a',
    skyBottom: '#ffb347',
    sun: '#ffe9a8',
    ground: '#6e4a22',
    groundDark: '#54371a',
    hill: '#c98a2e',
    hillDark: '#a86e1f',
    speed: 372,
    spawnInterval: 0.88,
    weights: [0.3, 0.24, 0.2, 0.16, 0.1, 0],
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    banner: 'THE KITCHEN — THE OVEN IS WAITING!',
    fromMetres: 900,
    skyTop: '#7a2d12',
    skyBottom: '#c65a1e',
    sun: '#ffd94d',
    ground: '#4a2c14',
    groundDark: '#38200e',
    hill: '#8a5a2e',
    hillDark: '#6b4423',
    speed: 414,
    spawnInterval: 0.78,
    weights: [0.12, 0.16, 0.18, 0.14, 0.22, 0.18],
  },
  {
    id: 'forest',
    name: 'FREEDOM FOREST',
    banner: 'FREEDOM FOREST — ALMOST THERE!',
    fromMetres: 1400,
    skyTop: '#2a6b4f',
    skyBottom: '#ffd9a0',
    sun: '#fff3c4',
    ground: '#4a6b2e',
    groundDark: '#38511f',
    hill: '#2f7a4a',
    hillDark: '#236138',
    speed: 440,
    spawnInterval: 0.72,
    weights: [0.2, 0.2, 0.2, 0.2, 0.1, 0.1],
  },
];

/** The stage Gobble is in at `distanceMetres`. */
export function stageForDistance(distanceMetres) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distanceMetres >= STAGES[i].fromMetres) index = i;
  }
  return { stage: STAGES[index], index };
}

/** Metres until the next stage (Infinity past the last one). */
export function metresToNextStage(distanceMetres) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distanceMetres < STAGES[i].fromMetres) return STAGES[i].fromMetres - distanceMetres;
  }
  return Infinity;
}
