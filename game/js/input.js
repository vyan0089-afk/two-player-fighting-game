// Keyboard input for both players, plus the menu keys. Held keys are read
// every frame; attack and jump keys are edge-triggered, so holding a button
// never fires the same move twice. Arrow keys and space never scroll the page.
// Player 1: A/D move, W jump, S block, F jab, G medium, H heavy, T special, E throw.
// Player 2: arrows move/jump/block, K jab, L medium, ; heavy, ' special, / throw.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', medium: 'KeyG', heavy: 'KeyH', special: 'KeyT', throw: 'KeyE',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', medium: 'KeyL', heavy: 'Semicolon', special: 'Quote', throw: 'Slash',
};

/** Reads the keyboard and hands each frame a fresh pair of player inputs. */
export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // codes that went down since the last frame
    this.menuPressed = new Set();
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.down.add(event.code);
        this.pressed.add(event.code);
        this.menuPressed.add(event.code);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  /** One player's input for this frame, from a key map. */
  player(map) {
    const held = (code) => this.down.has(code);
    const edge = (code) => this.pressed.has(code);
    const input = {
      left: held(map.left),
      right: held(map.right),
      block: held(map.block),
      jump: edge(map.jump),
      jab: edge(map.jab),
      medium: edge(map.medium),
      heavy: edge(map.heavy),
      special: edge(map.special),
      throw: edge(map.throw),
    };
    return input;
  }

  /** True when any of these codes was pressed since the last frame. */
  menuHit(...codes) {
    return codes.some((code) => this.menuPressed.has(code));
  }

  /** Call once per frame, after the game has read this frame's inputs. */
  endFrame() {
    this.pressed.clear();
    this.menuPressed.clear();
  }
}

/** An empty input: no direction, no button. */
export function emptyInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, medium: false, heavy: false, special: false, throw: false };
}

/** Merge a held direction with a one-frame button press (used by the AI). */
export function aiInput({ left, right, jump, block, jab, medium, heavy, special, throw: thr }) {
  return {
    left: !!left, right: !!right, jump: !!jump, block: !!block,
    jab: !!jab, medium: !!medium, heavy: !!heavy, special: !!special, throw: !!thr,
  };
}
