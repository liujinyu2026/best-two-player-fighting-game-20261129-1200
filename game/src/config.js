// Ember Clash — shared constants and the move table.
// Every number here is a design decision: each move has its own reach, speed and
// recovery, so the match-up rewards reading the opponent instead of mashing one button.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 604;
export const STAGE_LEFT = 56;
export const STAGE_RIGHT = 1224;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.4;
export const DASH_SPEED = 9.5;
export const JUMP_SPEED = -16.5;
export const MAX_HP = 100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

// Frames are counted in 60fps steps. startup = frames before the hit lands,
// active = frames the hitbox is live, recovery = frames before you can act again.
export const MOVES = {
  jab:       { name: 'Ember Jab',    startup: 4,  active: 3,  recovery: 8,  range: 78,  damage: 4,  meter: 6,  hitstun: 11, blockstun: 7,  knockback: 2.5, launch: 0,  height: 46 },
  kick:      { name: 'Tail Sweep Kick', startup: 11, active: 4,  recovery: 17, range: 118, damage: 9,  meter: 9,  hitstun: 16, blockstun: 11, knockback: 5,   launch: 0,  height: 40 },
  uppercut:  { name: 'Sky Uppercut', startup: 8,  active: 5,  recovery: 21, range: 66,  damage: 12, meter: 12, hitstun: 20, blockstun: 13, knockback: 3,   launch: -11, height: 84 },
  sweep:     { name: 'Low Sweep',    startup: 9,  active: 4,  recovery: 18, range: 98,  damage: 7,  meter: 8,  hitstun: 18, blockstun: 10, knockback: 4,   launch: 0,  height: 26 },
  fireball:  { name: 'Ember Bolt',   startup: 14, active: 0,  recovery: 22, range: 0,   damage: 8,  meter: -25, hitstun: 14, blockstun: 10, knockback: 4,   launch: 0,  height: 30 },
  super:     { name: 'Foxfire Storm', startup: 18, active: 0,  recovery: 30, range: 0,   damage: 20, meter: -100, hitstun: 24, blockstun: 16, knockback: 8,   launch: -6, height: 44 },
};

// The two fighters: original characters, distinct silhouettes and colours.
export const FIGHTERS = {
  kiko: {
    id: 'kiko',
    name: 'KIKO',
    title: 'the Ember Fox',
    body: '#e8632c',
    dark: '#a83c14',
    light: '#ffb347',
    accent: '#ffd23e',
    belt: '#5b2a86',
    height: 148,
    width: 62,
    walkBob: 3,
    blurb: 'A quick-footed fox spirit. Fast jabs, a long tail kick, and a fireball that loves corners.',
  },
  sora: {
    id: 'sora',
    name: 'SORA',
    title: 'the Storm Crane',
    body: '#e8f2f0',
    dark: '#3f8f8a',
    light: '#9fe8dd',
    accent: '#2ec4b6',
    belt: '#123a5c',
    height: 162,
    width: 56,
    walkBob: 2,
    blurb: 'A tall crane duellist. Longer reach, a rising uppercut, and a storm bolt that cuts the air.',
  },
};

export const STAGE = {
  skyTop: '#2a1745',
  skyMid: '#7a2d5e',
  skyLow: '#e8632c',
  sun: '#ffd23e',
  mountainFar: '#4a2358',
  mountainNear: '#33183f',
  roof: '#241a2e',
  roofEdge: '#ffb347',
  lantern: '#ff5a3c',
  floor: '#1d1426',
};
