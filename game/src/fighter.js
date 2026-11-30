// Ember Clash — a fighter: position, state machine and move execution.
// States: idle, walk, jump, crouch, block, attack, hitstun, blockstun, ko, win.
// An attack runs startup -> active -> recovery; the active frames are when the
// hitbox exists. Hitstun and blockstun lock the fighter out; blocking only works
// while standing still on the ground, facing the opponent.

import { GRAVITY, GROUND_Y, JUMP_SPEED, MAX_HP, MOVES, STAGE_LEFT, STAGE_RIGHT, WALK_SPEED, DASH_SPEED } from './config.js';
import { sfx } from './audio.js';

export function createFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 0, wins: 0,
    state: 'idle', stateFrame: 0,
    attack: null, attackFrame: 0, attackHasHit: false,
    blocking: false, crouching: false, onGround: true,
    walkPhase: 0, dashCooldown: 0, combo: 0, comboTimer: 0,
    flash: 0, launchVy: 0,
  };
}

export function resetFighter(f, x, facing) {
  const wins = f.wins;
  const fresh = createFighter(f.def, x, facing);
  fresh.wins = wins;
  Object.assign(f, fresh);
}

function startAttack(f, key) {
  const move = MOVES[key];
  if (!move) return false;
  if (key === 'fireball' && f.meter < 25) return false;
  if (key === 'super' && f.meter < 100) return false;
  if (key === 'fireball') f.meter -= 25;
  if (key === 'super') f.meter = 0;
  f.attack = key;
  f.attackFrame = 0;
  f.attackHasHit = false;
  f.state = 'attack';
  f.stateFrame = 0;
  f.vx = 0;
  if (key === 'jab') sfx.jab();
  else if (key === 'kick') sfx.kick();
  else if (key === 'uppercut') sfx.uppercut();
  else if (key === 'sweep') sfx.sweep();
  else if (key === 'fireball') sfx.fireball();
  else if (key === 'super') sfx.super();
  return true;
}

function attackTotalFrames(key) {
  const m = MOVES[key];
  return m.startup + m.active + m.recovery;
}

export function attackIsActive(f) {
  if (f.state !== 'attack' || !f.attack) return false;
  const m = MOVES[f.attack];
  return f.attackFrame >= m.startup && f.attackFrame < m.startup + m.active;
}

export function fighterHurtbox(f) {
  const h = f.state === 'attack' && f.attack === 'sweep' ? 78 : f.def.height;
  // A guarding fighter ducks slightly behind the guard, so high hits whiff less often.
  const guard = f.state === 'block' || f.state === 'blockstun' ? 0.82 : 1;
  return { x: f.x - f.def.width / 2, y: f.y - h * guard, w: f.def.width, h: h * guard };
}

export function fighterAttackBox(f) {
  if (!attackIsActive(f)) return null;
  const m = MOVES[f.attack];
  const reach = m.range;
  const x0 = f.facing === 1 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  const h = m.height;
  const y0 = f.attack === 'uppercut' ? f.y - 96 : f.y - (f.attack === 'sweep' ? 34 : 92);
  return { x: x0, y: y0, w: reach, h };
}

/** Apply a hit to `f`. Returns 'hit' or 'blocked'. */
export function takeHit(f, move, fromX, world) {
  const blocked = f.blocking && f.onGround && f.state !== 'attack' && f.state !== 'hitstun';
  if (blocked) {
    f.hp = Math.max(0, f.hp - Math.ceil(move.damage * 0.25));
    f.state = 'blockstun';
    f.stateFrame = 0;
    f.blockstun = move.blockstun;
    f.vx = (f.x < fromX ? -1 : 1) * 2.2;
    f.meter = Math.min(100, f.meter + 4);
    sfx.block();
    world.particles.push({ kind: 'block', x: f.x + (fromX < f.x ? -36 : 36), y: f.y - 80, life: 12, max: 12, vx: 0, vy: 0 });
    return 'blocked';
  }
  f.hp = Math.max(0, f.hp - move.damage);
  f.state = 'hitstun';
  f.stateFrame = 0;
  f.hitstun = move.hitstun;
  f.vx = (f.x < fromX ? -1 : 1) * move.knockback;
  if (move.launch) { f.vy = move.launch; f.onGround = false; }
  f.meter = Math.min(100, f.meter + 6);
  f.flash = 6;
  sfx.hit(move.damage <= 4);
  world.hitstop = move.damage >= 9 ? 6 : 4;
  world.shake = move.damage >= 12 ? 7 : 4;
  return 'hit';
}

export function updateFighter(f, pad, pressed, foe, world, rng) {
  f.stateFrame += 1;
  if (f.flash > 0) f.flash -= 1;
  if (f.dashCooldown > 0) f.dashCooldown -= 1;
  if (f.comboTimer > 0) { f.comboTimer -= 1; if (f.comboTimer === 0) f.combo = 0; }
  // Face the opponent while standing.
  if (f.state !== 'ko' && f.state !== 'win' && f.onGround) f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === 'ko' || f.state === 'win') {
    f.vx *= 0.8;
  } else if (f.state === 'hitstun') {
    if (f.stateFrame >= (f.hitstun || 10)) { f.state = 'idle'; f.stateFrame = 0; }
  } else if (f.state === 'blockstun') {
    if (f.stateFrame >= (f.blockstun || 8)) { f.state = 'idle'; f.stateFrame = 0; }
  } else if (f.state === 'attack') {
    f.attackFrame += 1;
    if (f.attackFrame >= attackTotalFrames(f.attack)) {
      f.attack = null;
      f.state = 'idle';
      f.stateFrame = 0;
    }
  } else {
    // Free to act. Holding Down is the guard: it blocks every attack at the cost
    // of a little chip damage, and a sweep still pressures it with long blockstun.
    f.blocking = pad.down && f.onGround;
    f.crouching = false;
    if (pressed.special && (f.meter >= 100 ? startAttack(f, 'super') : startAttack(f, 'fireball'))) {
      // attack started
    } else if (pressed.jab) startAttack(f, 'jab');
    else if (pressed.kick) startAttack(f, 'kick');
    else if (pressed.uppercut) startAttack(f, 'uppercut');
    else if (pressed.sweep) startAttack(f, 'sweep');
    else if (pressed.up && f.onGround) {
      f.vy = JUMP_SPEED;
      f.onGround = false;
      f.state = 'jump';
      f.stateFrame = 0;
      sfx.jump();
    } else if (f.blocking) {
      f.vx = 0;
      f.state = 'block';
    } else if (pad.left || pad.right) {
      const dir = pad.left ? -1 : 1;
      f.vx = dir * WALK_SPEED;
      f.state = 'walk';
      f.walkPhase += 0.22;
      if (pressed.left || pressed.right) {
        // Double-tap a direction to dash.
        if (f.dashCooldown === 0 && world.time - (f.lastTapTime || -99) < 0.28 && (f.lastTapDir || 0) === dir) {
          f.vx = dir * DASH_SPEED;
          f.dashCooldown = 18;
          sfx.dash();
        }
        f.lastTapTime = world.time;
        f.lastTapDir = dir;
      }
    } else {
      f.vx = 0;
      f.state = f.onGround ? 'idle' : 'jump';
    }
  }

  // Physics.
  if (!f.onGround) f.vy += GRAVITY;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; }
  }
  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
  // Fighters cannot pass through each other.
  const push = (f.def.width + foe.def.width) / 2 - 6;
  if (f.onGround && foe.onGround && Math.abs(f.x - foe.x) < push) {
    const mid = (f.x + foe.x) / 2;
    const dir = f.x < foe.x ? -1 : 1;
    f.x = mid + dir * push / 2;
    foe.x = mid - dir * push / 2;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    foe.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, foe.x));
  }
  void rng;
}
