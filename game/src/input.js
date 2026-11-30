// Ember Clash — keyboard and mouse input.
// Player 1 (Kiko, left): A/D move, W jump, S block, F jab, G heavy kick,
// R uppercut, T low sweep, H fireball / super when the meter is full.
// Player 2 (Sora, right): Arrow keys move/jump/block, , jab, . heavy kick,
// / uppercut, ' low sweep, Right Shift fireball / super.
// Mouse: click the on-screen buttons (start, rematch, mute). Enter also starts.

export const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
  jab: ['KeyF'], kick: ['KeyG'], uppercut: ['KeyR'], sweep: ['KeyT'], special: ['KeyH'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  jab: ['Comma'], kick: ['Period'], uppercut: ['Slash'], sweep: ['Quote'], special: ['ShiftRight'],
};

const ALL_CODES = new Set([
  ...Object.values(P1_KEYS).flat(), ...Object.values(P2_KEYS).flat(),
  'Enter', 'Space', 'KeyM', 'KeyP', 'Escape',
]);

function emptyPad() {
  return { left: false, right: false, up: false, down: false, jab: false, kick: false, uppercut: false, sweep: false, special: false };
}

function readPad(keys, down) {
  const pad = emptyPad();
  for (const [action, codes] of Object.entries(keys)) {
    pad[action] = codes.some((c) => down.has(c));
  }
  return pad;
}

/** Edge-triggered presses: a press fires once per keydown, not while held. */
export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: -1, y: -1, clicked: false };
    this.onKeyDown = (e) => {
      if (ALL_CODES.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    this.onBlur = () => { this.down.clear(); };
    this.onMouseMove = (e) => {
      const rect = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (1280 / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (720 / rect.height);
    };
    this.onMouseDown = (e) => {
      this.onMouseMove(e);
      this.mouse.clicked = true;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  /** Current held state for both players, plus one-shot actions. */
  pads() {
    return {
      p1: readPad(P1_KEYS, this.down),
      p2: readPad(P2_KEYS, this.down),
      p1Pressed: readPad(P1_KEYS, this.pressed),
      p2Pressed: readPad(P2_KEYS, this.pressed),
      start: this.pressed.has('Enter') || this.pressed.has('Space'),
      mute: this.pressed.has('KeyM'),
      pause: this.pressed.has('KeyP') || this.pressed.has('Escape'),
    };
  }

  /** A click inside a canvas-space rectangle {x, y, w, h}. */
  clickedIn(rect) {
    if (!this.mouse.clicked) return false;
    return this.mouse.x >= rect.x && this.mouse.x <= rect.x + rect.w
      && this.mouse.y >= rect.y && this.mouse.y <= rect.y + rect.h;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
