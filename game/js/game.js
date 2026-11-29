// Ember Duel's game: screens, rounds, the timer, projectiles, hit resolution
// and hitstop. Two fighters share one screen; the first to two rounds takes
// the match. A round ends by KO or by the 60-second timer.
import { Fighter, STAGE_LEFT, STAGE_RIGHT } from './fighter.js';
import { FIGHTER_DEFS } from './moves.js';
import { drawStage } from './stage.js';
import { spawnSparks, spawnRing, spawnDust, spawnDamageNumber, stepParticles, drawParticles } from './particles.js';
import { drawFighter, drawHUD, drawSpeaker } from './render.js';
import { SoundBoard } from './audio.js';
import { CpuBrain } from './ai.js';
import { emptyInput } from './input.js';
import { makeRng } from './rng.js';

export const GROUND_Y = 452;
export const ROUND_TIME = 60; // seconds on the clock
export const WIN_ROUNDS = 2; // first to two rounds takes the match

/** The whole match, from the title screen to the winner's pose. */
export class Game {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rng = makeRng(opts.seed || ((Date.now() % 2147483647) + 1));
    this.sounds = new SoundBoard();
    this.fighters = [
      new Fighter(FIGHTER_DEFS.raka, 300, 1),
      new Fighter(FIGHTER_DEFS.sinta, 660, -1),
    ];
    this.fighters[0].tag = 'P1';
    this.fighters[1].tag = 'P2';
    this.brains = [new CpuBrain(this.rng, 0.72), new CpuBrain(this.rng, 0.68)];
    this.screen = 'title';
    this.vsCpu = !!opts.vsCpu;
    this.demo = !!opts.demo;
    this.frame = 0;
    this.round = 1;
    this.timerFrames = ROUND_TIME * 60;
    this.projectiles = [];
    this.particles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.announce = null;
    this.screenT = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.stats = { hits: 0, blocks: 0, projectiles: 0, roundsEnded: 0 };
    this.frozen = false; // screenshot staging: draw the same frame forever
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }

  /** Start a fresh match: wins cleared, round one begins. */
  startMatch(vsCpu, demo) {
    this.vsCpu = !!vsCpu;
    this.demo = !!demo;
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.matchWinner = null;
    this.round = 1;
    this.startRound();
  }

  /** Set both fighters at their marks and open the round with an announcement. */
  startRound() {
    const [a, b] = this.fighters;
    a.reset(300, 1);
    b.reset(660, -1);
    this.projectiles = [];
    this.particles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.timerFrames = ROUND_TIME * 60;
    this.screen = 'intro';
    this.screenT = 0;
    this.announce = { text: `ROUND ${this.round}`, sub: '', t: 0, dur: 70 };
    this.roundWinner = null;
  }

  /** Skip the intro (used by screenshot staging) and open the fight at once. */
  beginFight() {
    this.screen = 'fight';
    this.screenT = 0;
    this.announce = { text: 'FIGHT!', sub: '', t: 0, dur: 28 };
    this.sounds.bell();
  }

  /** One frame of the game. `kb` is the Keyboard, or null for demo brains. */
  step(kb) {
    if (this.frozen) return;
    this.frame += 1;
    this.screenT += 1;
    // Sound controls work on every screen: M mutes, - / = turn volume down/up.
    if (kb) {
      if (kb.menuHit('KeyM')) this.sounds.toggleMute();
      if (kb.menuHit('Minus')) this.sounds.adjustVolume(-0.1);
      if (kb.menuHit('Equal')) this.sounds.adjustVolume(0.1);
    }
    if (this.announce) {
      this.announce.t += 1;
      if (this.announce.t >= this.announce.dur) this.announce = null;
    }
    if (this.shake > 0) this.shake -= 1;

    if (this.screen === 'title') {
      this.stepTitle(kb);
      return;
    }
    if (this.screen === 'intro') {
      if (this.screenT === 70) this.beginFight();
      this.idleFighters();
      return;
    }
    if (this.screen === 'roundEnd') {
      stepParticles(this.particles);
      this.idleFighters();
      if (this.screenT >= 115) this.afterRoundEnd();
      return;
    }
    if (this.screen === 'matchEnd') {
      stepParticles(this.particles);
      this.idleFighters();
      if (kb) {
        if (kb.menuHit('KeyR')) this.startMatch(this.vsCpu, this.demo);
        else if (kb.menuHit('Enter')) { this.screen = 'title'; this.screenT = 0; }
      }
      return;
    }

    // Fight screen.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      stepParticles(this.particles);
      return;
    }
    const [in1, in2] = this.inputsForFrame(kb);
    this.stepFight(in1, in2);
  }

  /** Title screen: ENTER starts 2 players, 1 starts vs CPU, D runs the demo. */
  stepTitle(kb) {
    if (!kb) return;
    if (kb.menuHit('Enter')) { this.sounds.unlock(); this.startMatch(false, false); }
    else if (kb.menuHit('Digit1')) { this.sounds.unlock(); this.startMatch(true, false); }
    else if (kb.menuHit('KeyD')) { this.sounds.unlock(); this.startMatch(false, true); }
  }

  /** Title and between-round poses: fighters idle, facing each other. */
  idleFighters() {
    const [a, b] = this.fighters;
    for (const f of this.fighters) {
      if (f.state === 'ko' || f.state === 'down') continue;
      if (f.state !== 'win') { f.state = 'idle'; f.stateT += 1; }
    }
    a.facing = a.x < b.x ? 1 : -1;
    b.facing = b.x < a.x ? 1 : -1;
  }

  /** This frame's inputs: keyboard for humans, brains for CPU and demo. */
  inputsForFrame(kb) {
    if (this.script) return this.script(this.frame);
    const [a, b] = this.fighters;
    let in1 = emptyInput();
    let in2 = emptyInput();
    if (kb) {
      const { P1_KEYS, P2_KEYS } = Game.keys;
      in1 = kb.player(P1_KEYS);
      if (this.vsCpu) in2 = this.brains[1].decide(b, a);
      else in2 = kb.player(P2_KEYS);
    }
    if (this.demo) {
      in1 = this.brains[0].decide(a, b);
      in2 = this.brains[1].decide(b, a);
    }
    return [in1, in2];
  }

  /** One fight frame: fighters, projectiles, hits, timer, round end. */
  stepFight(in1, in2) {
    const [a, b] = this.fighters;
    this.faceEachOther();
    a.step(in1, GROUND_Y);
    b.step(in2, GROUND_Y);
    this.pushApart();
    this.stepProjectiles();
    this.resolveHits(a, b);
    this.resolveHits(b, a);
    stepParticles(this.particles);
    this.timerFrames -= 1;
    if (this.timerFrames <= 0) {
      this.endRound(a.hp === b.hp ? null : a.hp > b.hp ? a : b, false);
    }
  }

  faceEachOther() {
    const [a, b] = this.fighters;
    for (const f of this.fighters) {
      if (f.state === 'idle' || f.state === 'walk' || f.state === 'block') {
        f.facing = f === a ? (a.x < b.x ? 1 : -1) : (b.x < a.x ? 1 : -1);
      }
    }
  }

  /** Bodies cannot pass through each other; shove them apart when they meet. */
  pushApart() {
    const [a, b] = this.fighters;
    if (!a.onGround || !b.onGround) return;
    const minDist = (a.width + b.width) / 2 + 2;
    const dx = b.x - a.x;
    if (Math.abs(dx) < minDist) {
      const push = (minDist - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      a.x = Math.max(STAGE_LEFT, a.x - push * dir);
      b.x = Math.min(STAGE_RIGHT, b.x + push * dir);
    }
  }

  /** Fireballs and ice shards: travel, clash, and hit or get blocked. */
  stepProjectiles() {
    const [a, b] = this.fighters;
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.life -= 1;
      if (p.life <= 0 || p.x < 20 || p.x > 940) { this.projectiles.splice(i, 1); continue; }
      // Clash: two opposing projectiles destroy each other in a spark.
      let clashed = false;
      for (let j = this.projectiles.length - 1; j >= 0; j -= 1) {
        const q = this.projectiles[j];
        if (q !== p && q.owner !== p.owner && Math.abs(q.x - p.x) < 24 && Math.abs(q.y - p.y) < 30) {
          spawnSparks(this.particles, (p.x + q.x) / 2, p.y, 'hit', this.rng);
          this.projectiles.splice(Math.max(i, j), 1);
          this.projectiles.splice(Math.min(i, j), 1);
          clashed = true;
          break;
        }
      }
      if (clashed) continue;
      const target = p.owner === a ? b : a;
      if (target.state === 'ko' || target.state === 'down') continue;
      const box = target.bodyBox(GROUND_Y);
      if (p.x > box.x - 8 && p.x < box.x + box.w + 8 && p.y > box.y && p.y < box.y + box.h) {
        const blocked = target.blocking && this.facesAttacker(target, p.owner);
        target.lastHitstun = p.move.hitstun;
        target.lastBlockstun = p.move.blockstun;
        target.takeHit(p.move, p.owner, blocked);
        spawnSparks(this.particles, p.x, p.y, blocked ? 'block' : 'hit', this.rng);
        spawnDamageNumber(this.particles, p.x, box.y - 8, blocked ? 'BLOCK' : `-${p.move.damage}`, blocked ? '#9fe4ff' : '#ffd23e');
        if (blocked) { this.stats.blocks += 1; this.sounds.block(); this.hitstop = 2; }
        else {
          this.stats.hits += 1;
          this.sounds.hit(false);
          this.hitstop = p.move.hitstop;
          p.owner.meter = Math.min(100, p.owner.meter + 6);
          if (target.hp <= 0) this.endRound(p.owner, true);
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  /** One attacker's active frames against one defender's body. */
  resolveHits(attacker, defender) {
    if (attacker.state !== 'attack' || !attacker.attack) return;
    const move = attacker.moves[attacker.attack];
    if (attacker.attackHasHit) return;
    // The special throws its projectile at the end of startup, once.
    if (attacker.attack === 'special') {
      if (attacker.stateT === move.startup) {
        attacker.attackHasHit = true;
        this.throwProjectile(attacker, move);
      }
      return;
    }
    const box = attacker.strikeBox(GROUND_Y);
    if (!box) return;
    if (defender.state === 'ko' || defender.state === 'down') return;
    const body = defender.bodyBox(GROUND_Y);
    const overlap = box.x < body.x + body.w && box.x + box.w > body.x && box.y < body.y + body.h && box.y + box.h > body.y;
    if (!overlap) return;
    attacker.attackHasHit = true;
    const blocked = defender.blocking && this.facesAttacker(defender, attacker);
    const contactX = defender.facing === 1 ? body.x : body.x + body.w;
    defender.lastHitstun = move.hitstun;
    defender.lastBlockstun = move.blockstun;
    defender.takeHit(move, attacker, blocked);
    spawnSparks(this.particles, contactX, box.y + box.h * 0.4, blocked ? 'block' : 'hit', this.rng);
    spawnRing(this.particles, contactX, box.y + box.h * 0.4, blocked ? '#9fe4ff' : '#ffd23e', blocked ? 22 : 16 + move.damage * 2);
    spawnDamageNumber(this.particles, contactX, box.y - 6, blocked ? 'BLOCK' : `-${move.damage}`, blocked ? '#9fe4ff' : '#ffd23e');
    if (blocked) {
      this.stats.blocks += 1;
      this.sounds.block();
      this.hitstop = 2;
    } else {
      this.stats.hits += 1;
      this.sounds.hit(attacker.attack === 'heavy');
      this.hitstop = move.hitstop;
      if (attacker.attack === 'heavy') this.shake = 7;
      attacker.meter = Math.min(100, attacker.meter + move.meterGain);
      if (defender.hp <= 0) this.endRound(attacker, true);
    }
  }

  /** Does `defender` face `attacker`? Only then does a block hold. */
  facesAttacker(defender, attacker) {
    return (defender.x < attacker.x && defender.facing === 1) || (defender.x > attacker.x && defender.facing === -1);
  }

  /** Launch a fireball or ice shard from the attacker's palms. */
  throwProjectile(attacker, move) {
    const y = GROUND_Y - attacker.height * 0.72;
    const x = attacker.x + attacker.facing * (attacker.width / 2 + 14);
    this.projectiles.push({
      x, y,
      vx: attacker.facing * (attacker.def.id === 'raka' ? 6.5 : 7.5),
      owner: attacker,
      move,
      color: attacker.def.id === 'raka' ? '#ff8a2a' : '#6fd8ff',
      r: 11,
      life: 200,
    });
    this.stats.projectiles += 1;
    this.sounds.special();
  }

  /** Close the round: banner, winner's pose, then the next round or the match. */
  endRound(winner, byKo) {
    if (this.screen !== 'fight') return;
    this.screen = 'roundEnd';
    this.screenT = 0;
    this.stats.roundsEnded += 1;
    this.roundWinner = winner;
    if (winner) {
      const loser = winner === this.fighters[0] ? this.fighters[1] : this.fighters[0];
      if (byKo) { loser.state = 'ko'; loser.stateT = 0; }
      winner.state = 'win';
      winner.stateT = 0;
      this.announce = { text: byKo ? 'K.O.!' : 'TIME UP', sub: `${winner.def.name} takes the round`, t: 0, dur: 110 };
      if (byKo) this.sounds.ko();
    } else {
      this.announce = { text: 'DRAW', sub: 'No one takes the round', t: 0, dur: 110 };
    }
  }

  /** After the round banner: award the round, or open the match end. */
  afterRoundEnd() {
    const winner = this.roundWinner;
    if (winner) {
      winner.roundsWon += 1;
      if (winner.roundsWon >= WIN_ROUNDS) {
        this.matchWinner = winner;
        this.screen = 'matchEnd';
        this.screenT = 0;
        this.announce = { text: `${winner.def.name} WINS!`, sub: 'Champion of the bridge', t: 0, dur: 400 };
        return;
      }
      this.round += 1;
    }
    this.startRound();
  }

  /** Draw everything: stage, projectiles, fighters, particles, HUD, banners. */
  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);
    }
    drawStage(ctx, this.frame);
    for (const p of this.projectiles) {
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 10);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, p.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The attacker draws on top, so the blow reads instead of hiding behind
    // the defender it just landed on.
    const ordered = [...this.fighters].sort(
      (f1, f2) => (f1.state === 'attack' ? 1 : 0) - (f2.state === 'attack' ? 1 : 0),
    );
    for (const f of ordered) drawFighter(ctx, f, this.frame);
    drawParticles(ctx, this.particles);
    ctx.restore();

    if (this.screen === 'title') {
      this.drawTitle(ctx);
      return;
    }
    drawHUD(ctx, this);
    if (this.screen === 'matchEnd') {
      ctx.fillStyle = 'rgba(10, 4, 20, 0.45)';
      ctx.fillRect(0, 0, 960, 540);
      if (this.announce) this.drawAnnounce(ctx);
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Press R for a rematch  ·  Enter for the title screen', 480, 360);
      return;
    }
    if (this.announce) this.drawAnnounce(ctx);
  }

  /** The big centre banner: round calls, FIGHT!, K.O. and the winner. */
  drawAnnounce(ctx) {
    const a = this.announce;
    const pop = 1 + 0.35 * Math.max(0, 1 - a.t / 8);
    ctx.save();
    ctx.translate(480, 210);
    ctx.scale(pop, pop);
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1a0f2e';
    ctx.strokeText(a.text, 0, 0);
    ctx.fillStyle = a.text === 'K.O.!' ? '#ff4040' : a.text === 'FIGHT!' ? '#ffd23e' : '#ffffff';
    ctx.fillText(a.text, 0, 0);
    if (a.sub) {
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(a.sub, 0, 34);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(a.sub, 0, 34);
    }
    ctx.restore();
  }

  /** The title screen: the game's name, both fighters posed, the controls. */
  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(10, 4, 20, 0.55)';
    ctx.fillRect(0, 0, 960, 540);
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1a0f2e';
    ctx.strokeText('EMBER DUEL', 480, 120);
    const grad = ctx.createLinearGradient(380, 70, 580, 120);
    grad.addColorStop(0, '#ff7a2a');
    grad.addColorStop(1, '#37c8f5');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER DUEL', 480, 120);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('RAKA the Ember Brawler  vs  SINTA the Frost Striker', 480, 158);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('First to two rounds takes the match. Every move has its own reach and recovery — read your rival.', 480, 186);

    // Control cards, clear of the two posed fighters.
    controlCard(ctx, 24, 396, 236, 118, 'PLAYER 1 — RAKA', ['A/D move · W jump · S block', 'F jab · G medium', 'H heavy · T fireball']);
    controlCard(ctx, 700, 396, 236, 118, 'PLAYER 2 — SINTA', ['←/→ move · ↑ jump · ↓ block', 'K jab · L medium', "; heavy · ' ice shard"]);
    // Mode and music lines sit in the clear band above the fighters' heads
    // (their hair reaches y~287), not across them.
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1a0f2e';
    ctx.strokeText('ENTER — 2 players      1 — vs CPU      D — demo', 480, 244);
    ctx.fillText('ENTER — 2 players      1 — vs CPU      D — demo', 480, 244);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.lineWidth = 4;
    ctx.strokeText('♪ Taiko fight music starts on your first key  ·  M mute  ·  - / = volume', 480, 272);
    ctx.fillText('♪ Taiko fight music starts on your first key  ·  M mute  ·  - / = volume', 480, 272);
    drawSpeaker(ctx, this.sounds.muted, this.sounds.volume);
  }
}

// Key maps, attached here so the keyboard module stays free of game specifics.
Game.keys = {
  P1_KEYS: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', medium: 'KeyG', heavy: 'KeyH', special: 'KeyT',
  },
  P2_KEYS: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', medium: 'KeyL', heavy: 'Semicolon', special: 'Quote',
  },
};

/** One control card on the title screen. `lines` are the key rows, top to bottom. */
function controlCard(ctx, x, y, w, h, title, lines) {
  ctx.fillStyle = 'rgba(20, 9, 31, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(title, x + w / 2, y + 24);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 50 + i * 22));
}
