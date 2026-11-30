// Ember Clash — the game loop and screen flow.
// Screens: title -> intro (ROUND n, FIGHT!) -> fight -> roundEnd -> next round
// or matchEnd. A ?shot=start|play|end&seed=1 URL stages a deterministic scene
// and freezes it, so screenshots are real renders of the game's own code.

import { FIGHTERS, ROUND_TIME, STEP } from './config.js';
import { createFighter, resetFighter } from './fighter.js';
import { stepAftermath, stepCombat } from './combat.js';
import { drawWorld, BUTTONS } from './render.js';
import { Input } from './input.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import { mulberry32, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export function createWorld() {
  const world = {
    fighters: [
      createFighter(FIGHTERS.kiko, 430, 1),
      createFighter(FIGHTERS.sora, 850, -1),
    ],
    projectiles: [],
    particles: [],
    floaters: [],
    time: 0,
    timer: ROUND_TIME,
    round: 1,
    phase: 'fight',
    phaseTime: 0,
    hitstop: 0,
    shake: 0,
    roundWinner: null,
    matchWinner: null,
    rng: Math.random,
  };
  world.reset = function reset() {
    this.fighters[0] = createFighter(FIGHTERS.kiko, 430, 1);
    this.fighters[1] = createFighter(FIGHTERS.sora, 850, -1);
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.time = 0;
    this.timer = ROUND_TIME;
    this.round = 1;
    this.phase = 'fight';
    this.phaseTime = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.matchWinner = null;
  };
  return world;
}

const world = createWorld();
const input = new Input();
input.attach(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1') || 1;
let screen = 'title';
let frozen = false;
let introTimer = 0;
let roundEndTimer = 0;

if (shotName) {
  world.rng = mulberry32(shotSeed);
  screen = stageShot(shotName, world, shotSeed);
  frozen = true;
}

function startRound() {
  for (const [i, f] of world.fighters.entries()) {
    resetFighter(f, i === 0 ? 430 : 850, i === 0 ? 1 : -1);
  }
  world.projectiles = [];
  world.particles = [];
  world.floaters = [];
  world.timer = ROUND_TIME;
  world.phase = 'fight';
  world.phaseTime = 0;
  world.hitstop = 0;
  world.shake = 0;
  world.roundWinner = null;
  world.matchWinner = null;
  screen = 'intro';
  introTimer = 0;
  sfx.round();
}

function startMatch() {
  world.fighters[0].wins = 0;
  world.fighters[1].wins = 0;
  world.round = 1;
  startRound();
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

let lastAnnounced = '';
function announceScreen() {
  const [a, b] = world.fighters;
  let text = '';
  if (screen === 'title') text = 'Ember Clash title screen. Press Enter or click Start Fight.';
  else if (screen === 'intro') text = `Round ${world.round}. Fight!`;
  else if (screen === 'fight') text = `Round ${world.round}. ${a.def.name} ${a.hp} health, ${b.def.name} ${b.hp} health.`;
  else if (screen === 'roundEnd') text = world.roundWinner ? `${world.roundWinner.def.name} takes round ${world.round}.` : `Round ${world.round} is a draw.`;
  else if (screen === 'matchEnd') text = world.matchWinner ? `${world.matchWinner.def.name} wins the match.` : 'The match is a draw.';
  else if (screen === 'paused') text = 'Paused.';
  if (text !== lastAnnounced) { lastAnnounced = text; announce(text); }
}

let accumulator = 0;
let lastTime = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;
  const pads = input.pads();
  if (pads.mute) toggleMute();

  if (!frozen) {
    if (screen === 'title') {
      if (pads.start || input.clickedIn(BUTTONS.start)) {
        unlockAudio();
        sfx.select();
        startMatch();
      }
    } else if (screen === 'intro') {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        introTimer += 1;
        world.time += STEP;
      }
      if (introTimer >= 95) screen = 'fight';
    } else if (screen === 'fight') {
      if (pads.pause) {
        screen = 'paused';
      } else {
        accumulator += dt;
        let steps = 0;
        while (accumulator >= STEP && steps < 5) {
          accumulator -= STEP;
          steps += 1;
          stepCombat(world, pads);
        }
        if (world.phase === 'roundEnd') {
          screen = 'roundEnd';
          roundEndTimer = 0;
        }
      }
    } else if (screen === 'roundEnd') {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        roundEndTimer += 1;
        stepAftermath(world);
      }
      if (roundEndTimer >= 150) {
        if (world.matchWinner) screen = 'matchEnd';
        else if (world.roundWinner === null) { world.round += 1; startRound(); }
        else { world.round += 1; startRound(); }
      }
    } else if (screen === 'matchEnd') {
      if (pads.start || input.clickedIn(BUTTONS.again)) {
        unlockAudio();
        sfx.select();
        startMatch();
      }
    } else if (screen === 'paused') {
      if (pads.pause || pads.start) screen = 'fight';
    }
  }
  // Keep the KO loser falling and the sparks fading on the end screens.
  if (frozen && (screen === 'roundEnd' || screen === 'matchEnd')) {
    // Frozen on purpose: the screenshot frame must not drift.
  }
  drawWorld(ctx, world, screen, input.mouse);
  announceScreen();
  input.endFrame();
}

requestAnimationFrame(frame);
