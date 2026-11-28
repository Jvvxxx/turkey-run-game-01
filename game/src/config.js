// Gobble Run — every tunable number in one place. No other file hard-codes a
// speed, a size or a stage boundary: change the feel here, nowhere else.

export const VIEW = { w: 960, h: 540 };
export const GROUND_Y = 470;
export const TURKEY_X = 180;

export const PHYSICS = {
  gravity: 1900,
  jumpVelocity: -820,
  jumpCut: 0.45, // releasing jump early keeps this share of upward speed
  slideTime: 0.85, // seconds one slide lasts; holding slide refreshes it
  runSpeedStart: 250,
  runSpeedMax: 540,
  speedPerFoot: 0.09, // extra px/s per foot travelled
};

export const RUN = {
  escapeDistance: 3000, // feet to the woods: reaching it wins
  startLives: 3,
  stumbleInvuln: 1.4, // seconds the turkey cannot be hit again
  farmerStartGap: 300, // px behind the turkey when the run starts
  farmerCatchGap: 0, // gap at or below this means the farmer grabs the turkey
  stumbleClosesGap: 130, // px the farmer gains on every stumble
  cornOpensGap: 55, // px the farmer loses when the turkey grabs corn
  gapDriftPerSec: 6, // px/s the turkey slowly pulls away on its own
  cornScore: 50,
  pumpkinScore: 150,
  footScore: 1,
};

// The run crosses three places; each stage recolours the scene and tightens
// the spawn table. The oven only appears in the kitchen.
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    sky: ['#ffd98a', '#ffedb8'],
    ground: '#8a5a2b',
    grass: '#7da23c',
    accent: '#c96f2e',
    spawn: { hay: 5, fence: 4, branch: 2, knife: 2, corn: 5, pumpkin: 1 },
  },
  {
    name: 'The Barn',
    from: 1000,
    sky: ['#f2a35e', '#f7c489'],
    ground: '#6e4520',
    grass: '#8a7a2f',
    accent: '#a34d1f',
    spawn: { hay: 5, fence: 4, branch: 3, knife: 3, corn: 4, pumpkin: 1 },
  },
  {
    name: 'The Kitchen',
    from: 2000,
    sky: ['#3a2a4d', '#6b3f5e'],
    ground: '#4a2c1e',
    grass: '#5c4030',
    accent: '#e07b39',
    spawn: { hay: 4, fence: 3, branch: 3, knife: 4, oven: 2, corn: 4, pumpkin: 1 },
  },
];

export const OBSTACLES = {
  hay: { w: 48, h: 52, jump: true, label: 'hay bale' },
  fence: { w: 30, h: 66, jump: true, label: 'fence' },
  branch: { w: 64, h: 34, slide: true, label: 'low branch' },
  knife: { w: 26, h: 56, fall: true, label: 'carving knife' },
  oven: { w: 74, h: 96, jump: true, label: 'hot oven' },
};
