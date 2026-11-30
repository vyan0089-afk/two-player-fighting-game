// One fighter: position, health, meter and the state machine that drives
// every pose the renderer draws. States are idle, walk, jump, attack,
// hitstun, blockstun, block, down and win. An attack runs startup, active and
// recovery frames; only its active frames can land a hit, and only once.
import { movesFor } from './moves.js';

export const GRAVITY = 0.9;
export const JUMP_SPEED = -13.5;
export const STAGE_LEFT = 56;
export const STAGE_RIGHT = 904;

/** A fighter standing on the bridge, ready to be driven by input or by AI. */
export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.moves = movesFor(def.id);
    this.x = x;
    this.y = 0; // height above the ground; 0 means feet on the bridge
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = 100;
    this.meter = 50; // both fighters open with half a bar, so a special is near
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateT = 0; // frames spent in the current state
    this.attack = null; // move key when state is 'attack'
    this.attackHasHit = false;
    this.blocking = false;
    this.walkCycle = 0;
    this.displayHp = 100; // the health bar chases this down slowly, for the red lag
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get onGround() { return this.y <= 0; }
  get busy() { return this.state === 'attack' || this.state === 'hitstun' || this.state === 'blockstun' || this.state === 'down' || this.state === 'ko'; }

  reset(x, facing) {
    this.x = x;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.meter = 50;
    this.displayHp = 100;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.attackHasHit = false;
    this.blocking = false;
  }

  /** The body box, in stage coordinates: feet at (x, groundY - y). */
  bodyBox(groundY) {
    const h = this.state === 'block' || this.state === 'down' || this.state === 'ko' ? this.height * 0.66 : this.height;
    return {
      x: this.x - this.width / 2,
      y: groundY - this.y - h,
      w: this.width,
      h,
    };
  }

  /** The strike box while an attack is in its active frames, else null. */
  strikeBox(groundY) {
    if (this.state !== 'attack' || !this.attack) return null;
    const move = this.moves[this.attack];
    const frame = this.stateT;
    if (frame < move.startup || frame >= move.startup + move.active) return null;
    const front = this.x + (this.facing * this.width) / 2;
    const top = groundY - this.y - this.height * 0.92;
    return {
      x: this.facing === 1 ? front : front - move.range,
      y: top,
      w: move.range,
      h: this.height * 0.62,
    };
  }

  startAttack(key) {
    const move = this.moves[key];
    if (!move) return false;
    if (key === 'special' && this.meter < move.meterCost) return false;
    if (key === 'special') this.meter -= move.meterCost;
    this.state = 'attack';
    this.stateT = 0;
    this.attack = key;
    this.attackHasHit = false;
    this.vx = 0;
    return true;
  }

  takeHit(move, attacker, blocked) {
    if (blocked) {
      this.hp = Math.max(1, this.hp - 1); // chip damage only, never a kill
      this.state = 'blockstun';
      this.stateT = 0;
      this.vx = attacker.facing * 1.5;
    } else {
      this.hp = Math.max(0, this.hp - move.damage);
      this.state = this.hp <= 0 ? 'ko' : 'hitstun';
      this.stateT = 0;
      this.vx = attacker.facing * move.push;
      if (this.hp <= 0) this.vy = 0;
    }
  }

  /** Advance one frame from a held input: {left, right, jump, block, jab, medium, heavy, special, throw}. */
  step(input, groundY) {
    this.stateT += 1;
    if (this.hp > this.displayHp) this.displayHp = this.hp;
    else if (this.displayHp > this.hp) this.displayHp = Math.max(this.hp, this.displayHp - 0.35);

    switch (this.state) {
      case 'ko':
      case 'down':
        this.vx *= 0.8;
        this.x += this.vx;
        break;
      case 'hitstun': {
        const move = this.attack ? this.moves[this.attack] : null;
        const stun = this.lastHitstun || 12;
        this.vx *= 0.86;
        this.x += this.vx;
        if (this.stateT >= stun) { this.state = 'idle'; this.stateT = 0; }
        break;
      }
      case 'blockstun': {
        const stun = this.lastBlockstun || 8;
        this.vx *= 0.86;
        this.x += this.vx;
        if (this.stateT >= stun) { this.state = 'idle'; this.stateT = 0; }
        break;
      }
      case 'attack': {
        const move = this.moves[this.attack];
        if (this.stateT >= move.startup + move.active + move.recovery) {
          this.state = this.onGround ? 'idle' : 'jump';
          this.stateT = 0;
          this.attack = null;
        }
        break;
      }
      default: {
        // Idle, walk, jump or block: free to move and to start a new move.
        this.blocking = false;
        if (!this.onGround) {
          this.vy += GRAVITY;
          this.y += this.vy;
          if (this.y <= 0) { this.y = 0; this.vy = 0; this.state = 'idle'; this.stateT = 0; this.landed = true; }
        } else if (input.block) {
          this.state = 'block';
          this.blocking = true;
          this.vx = 0;
        } else {
          this.state = 'idle';
          const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          if (dir !== 0) {
            this.state = 'walk';
            this.walkCycle += 1;
            this.x += dir * this.def.walkSpeed;
          }
          if (input.jump) {
            this.vy = JUMP_SPEED;
            this.y += this.vy;
            this.state = 'jump';
            this.stateT = 0;
          } else if (input.jab) this.startAttack('jab');
          else if (input.medium) this.startAttack('medium');
          else if (input.heavy) this.startAttack('heavy');
          else if (input.special) this.startAttack('special');
          else if (input.throw) this.startAttack('throw');
        }
        if (this.state === 'jump' && input.jab && !this.attack) {
          this.startAttack('jumpKick');
        }
        break;
      }
    }
    if (this.state === 'jump' && this.onGround && this.vy === 0 && this.stateT > 1) {
      this.state = 'idle';
      this.stateT = 0;
    }
    this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x));
  }
}
