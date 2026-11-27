// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scroll that count as one metre of the escape. */
export const PX_PER_METRE = 52;

/** How far the turkey must run to reach the woods and escape. */
export const GOAL_METRES = 800;

export const TURKEY = {
  x: 300,
  width: 56,
  height: 80,
  slideWidth: 66,
  slideHeight: 36,
  jumpVelocity: 1080,
  gravity: 3000,
  slideSeconds: 0.55,
  invulnerableSeconds: 1.4,
  coyoteSeconds: 0.1,
  jumpBufferSeconds: 0.12,
};

/** Hearts the turkey starts with; a stumble costs one. */
export const HEARTS = 3;

/**
 * The farmer's lead, in metres of gap behind the turkey. A stumble shrinks it hard;
 * it creeps back while the turkey runs clean. At zero the farmer grabs the turkey.
 */
export const LEAD = { start: 18, max: 22, stumbleTo: 6, recoverPerSecond: 1.1, hideBonus: 5, comboBonus: 2 };

export const RUN = {
  baseSpeed: 430,
  speedPerMetre: 0.32,
  maxSpeed: 690,
  /** Seconds between obstacle spawns, shrinking as the run gets longer. */
  spawnInterval: 1.25,
  spawnIntervalMin: 1.0,
  spawnShrinkPerMetre: 0.00045,
  cornInterval: 1.9,
  cornIntervalJitter: 1.1,
};

export const KNIFE = {
  extraSpeed: 330,
  /** First thrown knife appears after this many metres; they get more frequent later. */
  firstAtMetres: 150,
  interval: 5.2,
  intervalMin: 2.6,
  intervalShrinkPerMetre: 0.0022,
  windupSeconds: 0.55,
};

/** Points: corn, golden corn, and every 10 metres survived. */
export const SCORE = { corn: 10, goldenCorn: 50, perTenMetres: 5, comboStep: 5 };

/** The three legs of the escape, each with its own look and hazards. */
export const STAGES = [
  { name: 'THE FARMYARD', from: 0, to: 300, sky: ['#ffd9a0', '#ff9e5e', '#c96f3f'], far: '#8a5a3b', mid: '#6e4a2f', ground: '#a4713d', grass: '#7fae4e' },
  { name: 'THE HAYFIELD', from: 300, to: 620, sky: ['#ffe9b0', '#ffb347', '#d98a2b'], far: '#7a5c33', mid: '#5f4526', ground: '#c99a4a', grass: '#d9b45b' },
  { name: 'THE KITCHEN', from: 620, to: 800, sky: ['#f7e3c2', '#e8b478', '#b97f4e'], far: '#6b4a35', mid: '#54382a', ground: '#8a5a3b', grass: '#b98a5a' },
];

/** How many obstacles, corn and particles can exist at once; pools are allocated once, at boot. */
export const POOL = { obstacles: 48, corn: 40, particles: 160 };

export const PALETTE = {
  panel: 'rgba(43, 24, 12, 0.82)',
  panelEdge: '#ffb347',
  text: '#fff3dc',
  muted: '#e8c99a',
  danger: '#ff5a4e',
  good: '#8be04e',
  turkeyBody: '#7a4a21',
  turkeyBelly: '#a9743f',
  turkeyTail: ['#b4551f', '#d2691e', '#e8a33c', '#8a3d16'],
  turkeyHead: '#5b7fb8',
  turkeyWattle: '#e53b2f',
  turkeyBeak: '#f2a93b',
  farmerShirt: '#c94f38',
  farmerOveralls: '#3f5f8a',
  farmerHat: '#d9a441',
  farmerSkin: '#f0c08a',
  farmerBeard: '#e8e0d0',
  corn: '#f2c94c',
  goldenCorn: '#ffe066',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a22',
  pumpkin: '#e8701a',
  hay: '#e3b95c',
  fence: '#8a5a30',
  oven: '#4a4a52',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const DISPLAY_FONT = '"Georgia", "Times New Roman", serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
