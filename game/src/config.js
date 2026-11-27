// Gobble's Great Escape — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Pixels of scroll per metre of escape distance. */
export const PX_PER_METRE = 16;

/** Distance (metres) where Gobble reaches the Freedom Forest and escapes. */
export const ESCAPE_DISTANCE = 1500;

export const TURKEY = {
  x: 300,
  width: 84,
  height: 96,
  slideHeight: 40,
  // The hitbox is narrower than the visual feathers, so a jump that looks
  // like it clears really does clear — but just as tall, so low branches
  // still force a slide.
  hitX: 10,
  hitWidth: 64,
  hitHeight: 96,
  jumpVelocity: 1080,
  gravity: 1800,
  slideSeconds: 0.7,
  invulnerable: 1.3,
};

export const FARMER = {
  width: 116,
  height: 158,
  startGap: 170,
  maxGap: 230,
  hitGain: 45,
  creepPerSecond: 1.8,
  drumstickPush: 55,
  nearMissPush: 6,
};

export const LIVES = 3;

export const OBSTACLE = {
  minGapSeconds: 0.62,
  baseInterval: 0.95,
  intervalPerStage: -0.07,
  minInterval: 0.55,
};

export const PICKUP = {
  cornPoints: 10,
  drumstickPoints: 50,
  nearMissPoints: 25,
  cornInterval: 1.7,
  drumstickInterval: 9,
};

/** How many obstacles, pickups and particles can exist at once; pools are allocated once. */
export const POOL_SIZE = 96;
export const PARTICLE_POOL = 160;
export const POPUP_POOL = 8;

/** Autumn palette: warm oranges and reds, deep greens, cream — Thanksgiving morning. */
export const PALETTE = {
  backdrop: '#2b1608',
  text: '#fff7e8',
  cream: '#ffe9c4',
  muted: '#f3c98f',
  panel: '#3a1e0bd9',
  panelEdge: '#ffb347',
  danger: '#ff5340',
  gold: '#ffc93c',
  heart: '#ff5a6e',
  heartEmpty: '#5a3a28',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#c65a1e', '#e07b24', '#f2a33c', '#d2691e', '#a84a12'],
  turkeyHead: '#f6e3c8',
  turkeyBeak: '#ff9f1c',
  turkeyWattle: '#e5383b',
  bandana: '#e5383b',
  farmerHat: '#7a5a2e',
  farmerShirt: '#4a7c59',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#f2c89b',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a22',
  corn: '#ffd94d',
  cornHusk: '#7fae4c',
  drumstick: '#c98a4b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best escape distance is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-great-escape.best';
