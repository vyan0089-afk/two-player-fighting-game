// The CPU opponent: a simple readable brain that walks into range, picks a
// move by weight, sometimes blocks an incoming attack and sometimes backs off
// when hurt. It thinks once every few frames, so its play looks human-paced
// rather than frame-perfect, and a seeded RNG makes its choices repeatable.
import { emptyInput } from './input.js';
import { pickWeighted } from './rng.js';

/** A CPU controller for one fighter. Call decide() once per frame. */
export class CpuBrain {
  constructor(rng, skill = 0.7) {
    this.rng = rng;
    this.skill = skill; // 0..1: how often it makes the sharp choice
    this.thinkT = 0;
    this.plan = emptyInput();
    this.planT = 0;
  }

  /** This frame's input for `me` against `foe`. */
  decide(me, foe) {
    this.thinkT += 1;
    this.planT -= 1;
    let fresh = false;
    if (this.planT <= 0 || this.thinkT % 6 === 0) {
      this.plan = this.think(me, foe);
      this.planT = 5 + Math.floor(this.rng() * 7);
      fresh = true;
    }
    // Buttons fire only on the frame the plan is made; held directions persist.
    const out = { ...this.plan };
    if (!fresh) {
      out.jump = false;
      out.jab = false;
      out.medium = false;
      out.heavy = false;
      out.special = false;
    }
    return out;
  }

  think(me, foe) {
    const out = emptyInput();
    if (me.busy || me.hp <= 0) return out;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';

    // Foe is mid-swing and close: sometimes hold block, sometimes jump away.
    if (foe.state === 'attack' && dist < 130 && this.rng() < 0.45 * this.skill) {
      out.block = true;
      return out;
    }
    // A fireball is coming and we are far: jump it, or block it.
    if (foe.state === 'attack' && foe.attack === 'special' && dist > 200 && this.rng() < 0.6) {
      out.jump = true;
      return out;
    }
    // Hurt and cornered: back off and breathe.
    if (me.hp < 30 && dist < 90 && this.rng() < 0.5) {
      out[away] = true;
      return out;
    }
    // Out of reach: walk in, occasionally hopping over a projectile.
    if (dist > 92) {
      out[toward] = true;
      if (this.rng() < 0.06) out.jump = true;
      return out;
    }
    // In range: pick a move. Heavy is rare because it is slow; the special
    // only fires when the meter can pay for it; the throw only up close,
    // where it beats a block.
    const options = [
      { value: 'jab', weight: 40 },
      { value: 'medium', weight: 34 },
      { value: 'heavy', weight: 14 },
      { value: 'special', weight: me.meter >= 30 ? 12 : 0 },
      { value: 'throw', weight: dist < 70 ? 10 : 0 },
    ];
    const move = pickWeighted(this.rng, options);
    if (move) out[move] = true;
    return out;
  }
}
