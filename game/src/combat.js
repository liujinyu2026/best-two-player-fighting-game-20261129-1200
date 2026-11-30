// Ember Clash — combat resolution: melee hits, projectiles, hit sparks,
// damage numbers, combos, the round timer and the KO decision.
// One step = one 60fps frame. Hitstop freezes both fighters for a few frames
// after a clean hit, which is what makes a landed blow feel heavy.

import { GROUND_Y, MOVES, ROUND_TIME, STEP } from './config.js';
import { fighterAttackBox, fighterHurtbox, takeHit, updateFighter } from './fighter.js';
import { sfx } from './audio.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawnHitSparks(world, x, y, color, big) {
  const n = big ? 16 : 9;
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = 2 + world.rng() * (big ? 7 : 4.5);
    world.particles.push({
      kind: 'spark', x, y, life: big ? 16 : 11, max: 16,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, color,
    });
  }
  world.particles.push({ kind: 'ring', x, y, life: 10, max: 10, vx: 0, vy: 0, color });
}

function spawnDamageNumber(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 42, max: 42 });
}

function applyMeleeHit(world, attacker, defender) {
  const move = MOVES[attacker.attack];
  const box = fighterAttackBox(attacker);
  if (!box || attacker.attackHasHit) return;
  const hurt = fighterHurtbox(defender);
  if (!boxesOverlap(box, hurt)) return;
  attacker.attackHasHit = true;
  const result = takeHit(defender, move, attacker.x, world);
  const hitX = defender.x - defender.facing * 20;
  const hitY = defender.y - 84;
  if (result === 'blocked') {
    spawnHitSparks(world, hitX, hitY, '#9fe8ff', false);
    return;
  }
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  attacker.combo += 1;
  attacker.comboTimer = 75;
  spawnHitSparks(world, hitX, hitY, attacker.def.accent, move.damage >= 9);
  spawnDamageNumber(world, hitX, hitY - 26, String(move.damage), '#ffffff');
  if (attacker.combo >= 2) {
    spawnDamageNumber(world, defender.x, defender.y - 150, `${attacker.combo} HITS!`, attacker.def.accent);
  }
}

function spawnProjectile(world, owner, superShot) {
  const move = MOVES[superShot ? 'super' : 'fireball'];
  const dir = owner.facing;
  world.projectiles.push({
    x: owner.x + dir * 52, y: owner.y - 88, vx: dir * (superShot ? 8.5 : 6.5),
    damage: move.damage, hitstun: move.hitstun, blockstun: move.blockstun,
    knockback: move.knockback, launch: move.launch, owner,
    super: superShot, life: 240, radius: superShot ? 30 : 18,
    color: owner.def.accent, dark: owner.def.dark,
  });
}

function updateProjectiles(world) {
  const [a, b] = world.fighters;
  for (const p of world.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    // A projectile dies on the first fighter it touches (never its owner).
    for (const f of [a, b]) {
      if (f === p.owner || f.hp <= 0) continue;
      const hurt = fighterHurtbox(f);
      const near = Math.abs(p.x - f.x) < f.def.width / 2 + p.radius
        && p.y > hurt.y - 6 && p.y < hurt.y + hurt.h + 6;
      if (near) {
        const result = takeHit(f, { damage: p.damage, hitstun: p.hitstun, blockstun: p.blockstun, knockback: p.knockback, launch: p.launch }, p.owner.x, world);
        if (result === 'hit') {
          p.owner.combo += 1;
          p.owner.comboTimer = 75;
          spawnHitSparks(world, f.x - f.facing * 18, p.y, p.color, p.super);
          spawnDamageNumber(world, f.x, p.y - 34, String(p.damage), '#ffffff');
        } else {
          spawnHitSparks(world, f.x - f.facing * 18, p.y, '#9fe8ff', false);
        }
        p.life = 0;
        break;
      }
    }
    // Two projectiles cancel each other out.
    for (const q of world.projectiles) {
      if (q !== p && q.life > 0 && Math.abs(q.x - p.x) < p.radius + q.radius && Math.abs(q.y - p.y) < 40) {
        spawnHitSparks(world, (p.x + q.x) / 2, (p.y + q.y) / 2, '#ffffff', true);
        p.life = 0;
        q.life = 0;
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > -80 && p.x < 1360);
}

function updateParticles(world) {
  for (const p of world.particles) {
    p.life -= 1;
    p.x += p.vx || 0;
    p.y += p.vy || 0;
    if (p.vy !== undefined) p.vy += 0.12;
    if (p.vx !== undefined) p.vx *= 0.94;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) { f.life -= 1; f.y -= 0.9; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

/** One combat step. `inputs` is { p1, p2, p1Pressed, p2Pressed } from input.js. */
export function stepCombat(world, inputs) {
  const [a, b] = world.fighters;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    updateParticles(world);
    return;
  }
  world.time += STEP;
  if (world.phase !== 'fight') {
    stepAftermath(world);
    return;
  }
  if (world.phase === 'fight') {
    world.timer -= STEP;
    if (world.timer <= 0) {
      world.timer = 0;
      endRound(world, null);
      return;
    }
  }
  const { p1, p2, p1Pressed, p2Pressed } = inputs;
  updateFighter(a, p1, p1Pressed, b, world, world.rng);
  updateFighter(b, p2, p2Pressed, a, world, world.rng);
  // Fireballs are born when the startup of a fireball/super finishes.
  for (const f of [a, b]) {
    if (f.state === 'attack' && (f.attack === 'fireball' || f.attack === 'super')
      && f.attackFrame === MOVES[f.attack].startup && !f.projectileSpawned) {
      f.projectileSpawned = true;
      spawnProjectile(world, f, f.attack === 'super');
    }
    if (f.state !== 'attack') f.projectileSpawned = false;
  }
  applyMeleeHit(world, a, b);
  applyMeleeHit(world, b, a);
  updateProjectiles(world);
  updateParticles(world);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.7);
  // KO check.
  if (world.phase === 'fight' && (a.hp <= 0 || b.hp <= 0)) {
    endRound(world, a.hp <= 0 && b.hp <= 0 ? null : (a.hp > 0 ? a : b));
  }
}

/** Close the round: award the win, play the KO sound, move to the end screen. */
export function endRound(world, winner) {
  const [a, b] = world.fighters;
  if (world.phase !== 'fight') return;
  world.phase = 'roundEnd';
  world.phaseTime = 0;
  if (winner === null) {
    // Time up (or a double KO): the healthier fighter takes it; a dead tie is a draw.
    if (a.hp === b.hp) { world.roundWinner = null; }
    else { world.roundWinner = a.hp > b.hp ? a : b; }
  } else {
    world.roundWinner = winner;
    const loser = winner === a ? b : a;
    loser.state = 'ko';
    loser.stateFrame = 0;
    loser.vy = -7;
    loser.onGround = false;
    sfx.ko();
    world.shake = 10;
    world.hitstop = 10;
  }
  if (world.roundWinner) {
    world.roundWinner.wins += 1;
    world.roundWinner.state = 'win';
    world.roundWinner.stateFrame = 0;
    sfx.win();
  }
  world.matchWinner = world.roundWinner && world.roundWinner.wins >= 2 ? world.roundWinner : null;
}

/** After the round ends: particles settle, the loser falls, nobody can act. */
export function stepAftermath(world) {
  world.time += STEP;
  world.phaseTime += STEP;
  for (const f of world.fighters) {
    f.stateFrame += 1;
    if (f.flash > 0) f.flash -= 1;
    if (!f.onGround) f.vy += GRAVITY;
    f.x += f.vx * 0.8;
    f.y += f.vy;
    if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; }
    f.x = Math.max(56, Math.min(1224, f.x));
  }
  updateParticles(world);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.5);
}

export function groundY() { return GROUND_Y; }
