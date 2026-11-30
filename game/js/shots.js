// Screenshot scenes behind ?shot=cover|fight|block|ko. Each one plays the
// real rules forward from a fresh match, steered by a short script, so the
// frame is what a real game looks like and the same scene always gives the
// same frame. The staged frame is then frozen: the screenshot is a render of
// the game's own code, not a composite.
import { emptyInput } from './input.js';
import { makeRng } from './rng.js';

/**
 * Set `game` to the named scene and freeze it. Any other name is the cover.
 * Returns the scene name that was staged.
 */
export function stageShot(name, game) {
  game.rng = makeRng(20261129);
  game.brains[0].rng = game.rng;
  game.brains[1].rng = game.rng;
  if (name === 'fight') return stageFight(game);
  if (name === 'block') return stageBlock(game);
  if (name === 'ko') return stageKo(game);
  return stageCover(game);
}

/** The title screen, both fighters posed, after a few seconds of idle bob. */
function stageCover(game) {
  game.screen = 'title';
  game.screenT = 0;
  for (let i = 0; i < 150; i += 1) game.step(null);
  // Bring the pair toward the centre so the two detailed fighters read as
  // one group on the cover, clear of the control cards at the edges.
  game.fighters[0].x = 390;
  game.fighters[1].x = 570;
  game.frozen = true;
  return 'cover';
}

/** Mid-fight: Bara lands a 3-hit combo on Kilat — jab, jab, heavy — sparks flying, hitstop frozen. */
function stageFight(game) {
  game.pickFighters('bara', 'kilat');
  game.startMatch(false, true);
  game.beginFight();
  const [a, b] = game.fighters;
  a.hp = 78; a.displayHp = 78;
  b.hp = 64; b.displayHp = 64;
  game.timerFrames = 42 * 60;
  let phase = 0;
  game.script = (frame) => {
    const i1 = emptyInput();
    const i2 = emptyInput();
    const dist = Math.abs(b.x - a.x);
    if (a.state === 'idle' || a.state === 'walk') {
      if (dist > 62) i1.right = true;
      else if (phase === 0) { i1.jab = true; phase = 1; }
      else if (phase === 1) { i1.jab = true; phase = 2; }
      else if (phase === 2) { i1.heavy = true; phase = 3; }
    }
    if ((b.state === 'idle' || b.state === 'walk') && dist > 100) i2.left = true;
    return [i1, i2];
  };
  for (let i = 0; i < 500 && !(phase === 3 && game.hitstop > 0); i += 1) game.step(null);
  game.script = null;
  game.hitstop = 6;
  game.timerFrames = 42 * 60;
  a.hp = 78; a.displayHp = 78;
  b.hp = 64; b.displayHp = 64;
  game.frozen = true;
  return 'fight';
}

/** A blocked hit: Sinta holds her guard as Raka's knee lands, blue block spark. */
function stageBlock(game) {
  game.startMatch(false, true);
  game.beginFight();
  const [a, b] = game.fighters;
  a.hp = 88; a.displayHp = 88;
  b.hp = 71; b.displayHp = 71;
  game.timerFrames = 35 * 60;
  const blocksBefore = game.stats.blocks;
  game.script = () => {
    const i1 = emptyInput();
    const i2 = emptyInput();
    i2.block = true;
    const dist = Math.abs(b.x - a.x);
    if (a.state === 'idle' || a.state === 'walk') {
      if (dist > 85) i1.right = true;
      else i1.medium = true;
    }
    return [i1, i2];
  };
  for (let i = 0; i < 400 && game.stats.blocks === blocksBefore; i += 1) game.step(null);
  game.script = null;
  game.hitstop = 4;
  game.timerFrames = 35 * 60;
  a.hp = 88; a.displayHp = 88;
  b.hp = 71; b.displayHp = 71;
  game.frozen = true;
  return 'block';
}

/** The end of a round: Sinta knocked out flat, K.O. banner, Raka victorious. */
function stageKo(game) {
  game.startMatch(false, true);
  const [a, b] = game.fighters;
  a.roundsWon = 1;
  game.beginFight();
  b.hp = 6; b.displayHp = 6;
  a.hp = 91; a.displayHp = 91;
  game.timerFrames = 18 * 60;
  game.script = () => {
    const i1 = emptyInput();
    const i2 = emptyInput();
    const dist = Math.abs(b.x - a.x);
    if (a.state === 'idle' || a.state === 'walk') {
      if (dist > 95) i1.right = true;
      else i1.heavy = true;
    }
    return [i1, i2];
  };
  for (let i = 0; i < 600 && game.screen !== 'roundEnd'; i += 1) game.step(null);
  game.script = null;
  game.frozen = true;
  return 'ko';
}
