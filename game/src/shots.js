// Ember Clash — deterministic screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a real
// fight looks like and the same seed always gives the same frame.

import { MOVES, ROUND_TIME, STEP } from './config.js';
import { stepCombat } from './combat.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyPads() {
  const pad = { left: false, right: false, up: false, down: false, jab: false, kick: false, uppercut: false, sweep: false, special: false };
  return { p1: { ...pad }, p2: { ...pad }, p1Pressed: { ...pad }, p2Pressed: { ...pad } };
}

/**
 * The autopilot: walk into range, guard sometimes when the foe winds up,
 * pick a move by distance, throw a fireball from far away, jump now and then.
 * It plays both sides, so a staged fight looks like two people fighting.
 */
export function autopilotInputs(world, rng) {
  const out = emptyPads();
  const [a, b] = world.fighters;
  const fighters = [
    { me: a, foe: b, pad: out.p1, pressed: out.p1Pressed },
    { me: b, foe: a, pad: out.p2, pressed: out.p2Pressed },
  ];
  for (const { me, foe, pad, pressed } of fighters) {
    if (me.state === 'ko' || me.state === 'win') continue;
    const dist = Math.abs(foe.x - me.x);
    const closing = foe.x > me.x ? 'right' : 'left';
    const retreating = foe.x > me.x ? 'left' : 'right';
    const foeAttacking = foe.state === 'attack' && foe.attackFrame < MOVES[foe.attack].startup + 2;
    if (foeAttacking && dist < 170 && rng() < 0.4) {
      pad.down = true;
    } else if (dist > 260 && me.meter >= 25 && rng() < 0.012) {
      pressed.special = true;
    } else if (dist > 150) {
      pad[closing] = true;
      if (rng() < 0.004) pressed.up = true;
    } else if (dist > 118) {
      pad[closing] = true;
      if (rng() < 0.05) pressed.kick = true;
      else if (rng() < 0.03) pressed.sweep = true;
    } else if (dist > 70) {
      if (rng() < 0.06) pressed.kick = true;
      else if (rng() < 0.05) pressed.uppercut = true;
      else if (rng() < 0.04) pressed.sweep = true;
      else pad[closing] = true;
    } else {
      const r = rng();
      if (r < 0.09) pressed.jab = true;
      else if (r < 0.13) pressed.kick = true;
      else if (r < 0.16) pressed.uppercut = true;
      else if (r < 0.18) pressed.sweep = true;
      else if (r < 0.20) pad[retreating] = true;
      else if (r < 0.21) pressed.up = true;
    }
    if (me.meter >= 100 && dist > 200 && rng() < 0.02) pressed.special = true;
  }
  return out;
}

function runSteps(world, steps, rng) {
  for (let i = 0; i < steps; i += 1) {
    if (world.phase !== 'fight') break;
    stepCombat(world, autopilotInputs(world, rng));
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen over a fresh rooftop. play: a mid-fight frame after
 * about 13 seconds of real play. end: the deciding round, both fighters on
 * one round each and low health, played until someone is knocked out.
 */
export function stageShot(name, world, seed) {
  const rng = mulberry32(seed || 1);
  world.rng = rng;
  world.reset();
  if (name === 'play') {
    world.phase = 'fight';
    runSteps(world, Math.round(13 / STEP), rng);
    world.shake = 0;
    world.hitstop = 0;
    return 'fight';
  }
  if (name === 'end') {
    world.fighters[0].wins = 1;
    world.fighters[1].wins = 1;
    world.fighters[0].hp = 30;
    world.fighters[1].hp = 30;
    world.fighters[0].meter = 62;
    world.fighters[1].meter = 45;
    world.round = 3;
    world.phase = 'fight';
    runSteps(world, Math.round(40 / STEP), rng);
    world.shake = 0;
    world.hitstop = 0;
    return world.matchWinner ? 'matchEnd' : 'roundEnd';
  }
  return 'title';
}

export function roundTimeSeconds() { return ROUND_TIME; }
