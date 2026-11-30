// Drawing the fighters and the HUD. Both fighters are drawn as whole
// people — torso, arms, legs, boots, a face and hair — from their state
// (idle, walk, jump, attack, block, hit, down, win), so every pose the game
// can be in has a readable human silhouette: Raka is broad and ember-orange
// with flame hair and a headband, Sinta is slim and ice-blue with long hair
// and a skirt. Their colours and silhouettes are different at a glance.
import { GROUND_Y } from './game.js';
import { arcadeText } from './font.js';
import { Fighter } from './fighter.js';
import { FIGHTER_DEFS, ROSTER } from './moves.js';

/** The clickable speaker icon's box, in canvas coordinates (see main.js). */
export const SPEAKER_RECT = { x: 912, y: 498, w: 40, h: 34 };

/** A tapered filled limb from one point to another, with a dark rim. */
function limbPoly(ctx, x1, y1, x2, y2, w1, w2, color, outline) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
  ctx.lineTo(x2 + (nx * w2) / 2, y2 + (ny * w2) / 2);
  ctx.lineTo(x2 - (nx * w2) / 2, y2 - (ny * w2) / 2);
  ctx.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** A filled circle with a dark rim. */
function blob(ctx, x, y, r, color, outline) {
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A soft shading stroke along one edge of a limb: a line parallel to the
 * limb, offset to one side, in a darker tone — the cheapest readable fold
 * and muscle shading at this scale. `side` picks which edge (+1 / -1).
 */
function limbShade(ctx, x1, y1, x2, y2, w, color, side) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * side;
  const ny = (dx / len) * side;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.5, w * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w * 0.28, y1 + ny * w * 0.28);
  ctx.lineTo(x2 + nx * w * 0.28, y2 + ny * w * 0.28);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A thin stroked curve, for gi folds, hair strands and skirt pleats. */
function foldLine(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A rounded rectangle path, filled by the caller. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerp(a, b, p) {
  return a + (b - a) * p;
}

/**
 * Joint positions for one fighter's current pose, in fighter-local x
 * (front is +dir) and absolute canvas y. Hands, elbows, knees and feet are
 * all placed here so the drawing code below stays pose-agnostic.
 */
function computePose(f, t) {
  const def = f.def;
  const dir = f.facing;
  const h = def.height;
  const feetY = GROUND_Y - f.y;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + f.x) * 2 : 0;
  const crouch = f.state === 'block' || f.state === 'blockstun' ? 7 : 0;
  const hipY = feetY - h * 0.42 + bob * 0.4 + crouch;
  const shoulderY = feetY - h * 0.8 + bob + crouch * 0.7;
  const headY = feetY - h * 0.93 + bob + crouch * 0.5;
  const p = {
    dir, hipY, shoulderY, headY, feetY,
    frontFoot: { x: dir * 16, y: feetY },
    backFoot: { x: -dir * 16, y: feetY },
    frontKnee: { x: dir * 10, y: hipY + 20 },
    backKnee: { x: -dir * 8, y: hipY + 20 },
    frontElbow: { x: dir * 2, y: shoulderY + 18 },
    backElbow: { x: -dir * 6, y: shoulderY + 20 },
    frontHand: { x: dir * 22, y: shoulderY + 22 },
    backHand: { x: dir * 14, y: shoulderY + 32 },
    lean: 0,
  };

  if (f.state === 'walk') {
    const swing = Math.sin(f.walkCycle * 0.4) * 15;
    p.frontFoot.x = dir * 14 + dir * swing;
    p.backFoot.x = -dir * 14 - dir * swing;
    p.frontKnee.x = dir * 8 + dir * swing * 0.5;
    p.backKnee.x = -dir * 8 - dir * swing * 0.5;
    p.lean = dir * 0.06;
  } else if (f.state === 'jump') {
    p.frontFoot = { x: dir * 10, y: hipY + 28 };
    p.backFoot = { x: -dir * 14, y: hipY + 24 };
    p.frontKnee = { x: dir * 16, y: hipY + 8 };
    p.backKnee = { x: -dir * 10, y: hipY + 10 };
    p.frontHand = { x: dir * 20, y: shoulderY + 2 };
    p.backHand = { x: dir * 6, y: shoulderY + 8 };
  } else if (f.state === 'block' || f.state === 'blockstun') {
    // Forearms crossed upright in front: the block reads at a glance.
    p.frontHand = { x: dir * 24, y: shoulderY - 6 };
    p.backHand = { x: dir * 24, y: shoulderY + 16 };
    p.frontElbow = { x: dir * 8, y: shoulderY + 12 };
    p.backElbow = { x: dir * 4, y: shoulderY + 26 };
    p.frontFoot.x = dir * 20;
    p.backFoot.x = -dir * 20;
    if (f.state === 'blockstun') p.lean = -dir * 0.12;
  } else if (f.state === 'hitstun') {
    // Recoiling: head and arms thrown back, chest open.
    p.lean = -dir * 0.22;
    p.frontHand = { x: -dir * 16, y: shoulderY - 18 };
    p.backHand = { x: -dir * 6, y: shoulderY - 8 };
    p.frontElbow = { x: -dir * 6, y: shoulderY + 6 };
    p.backElbow = { x: -dir * 2, y: shoulderY + 12 };
  } else if (f.state === 'win') {
    // Victor's pose: one fist in the air, the other on the hip.
    p.frontHand = { x: dir * 10, y: shoulderY - 46 };
    p.frontElbow = { x: dir * 6, y: shoulderY - 18 };
    p.backHand = { x: -dir * 2, y: hipY + 4 };
    p.backElbow = { x: -dir * 10, y: shoulderY + 14 };
    p.frontFoot.x = dir * 22;
    p.backFoot.x = -dir * 18;
  } else if (f.state === 'attack' && f.attack) {
    const a = f.attack;
    if (a === 'jab') {
      const q = Math.min(1, f.stateT / 4);
      p.frontHand = { x: dir * (18 + q * 36), y: shoulderY + 18 - q * 4 };
      p.frontElbow = { x: dir * (10 + q * 14), y: shoulderY + 14 };
      p.lean = dir * 0.08;
    } else if (a === 'medium') {
      // Rising knee: thigh drives up and forward, shin hangs below it.
      const q = Math.min(1, f.stateT / 8);
      p.frontKnee = { x: dir * (12 + q * 22), y: hipY - q * 24 };
      p.frontFoot = { x: dir * (16 + q * 28), y: hipY + 16 - q * 8 };
      p.lean = dir * 0.1;
    } else if (a === 'heavy') {
      // Overhead smash: both arms swing up, then crash down together.
      const q = Math.min(1, f.stateT / 14);
      const down = q < 0.6 ? (q / 0.6) * 0.15 : 0.15 + ((q - 0.6) / 0.4) * 0.85;
      p.frontHand = { x: dir * (12 + down * 34), y: shoulderY - 36 + down * 60 };
      p.backHand = { x: dir * (20 + down * 30), y: shoulderY - 32 + down * 58 };
      p.frontElbow = { x: dir * 8, y: shoulderY - 16 + down * 26 };
      p.backElbow = { x: dir * 16, y: shoulderY - 12 + down * 24 };
      p.frontFoot.x = dir * 24;
      p.lean = dir * 0.12;
    } else if (a === 'special') {
      // Both palms forward, charging the projectile.
      p.frontHand = { x: dir * 36, y: shoulderY + 20 };
      p.backHand = { x: dir * 36, y: shoulderY + 34 };
      p.frontElbow = { x: dir * 14, y: shoulderY + 16 };
      p.backElbow = { x: dir * 14, y: shoulderY + 30 };
    } else if (a === 'throw') {
      // The grab: both arms reach straight forward, body leaning in.
      const q = Math.min(1, f.stateT / 6);
      p.frontHand = { x: dir * (20 + q * 26), y: shoulderY + 14 };
      p.backHand = { x: dir * (18 + q * 24), y: shoulderY + 28 };
      p.frontElbow = { x: dir * (10 + q * 10), y: shoulderY + 12 };
      p.backElbow = { x: dir * (8 + q * 10), y: shoulderY + 24 };
      p.lean = dir * 0.1;
    } else if (a === 'jumpKick') {
      // Dive kick: front leg driven straight out, arms swept back.
      p.frontKnee = { x: dir * 28, y: hipY + 2 };
      p.frontFoot = { x: dir * 56, y: hipY };
      p.backKnee = { x: -dir * 8, y: hipY + 14 };
      p.backFoot = { x: -dir * 20, y: hipY + 28 };
      p.frontHand = { x: -dir * 14, y: shoulderY + 6 };
      p.backHand = { x: -dir * 20, y: shoulderY + 18 };
      p.lean = dir * 0.15;
    }
  }
  return p;
}

/** Draw one leg: thigh, shin and a boot, with fold shading and a lit toe. */
function drawLeg(ctx, pose, hip, knee, foot, pants, boots, out, wide, def) {
  const thighW = wide ? 18 : 14;
  limbPoly(ctx, hip.x, hip.y, knee.x, knee.y, thighW, 12, pants, out);
  limbPoly(ctx, knee.x, knee.y, foot.x, foot.y, 12, 10, pants, out);
  limbShade(ctx, hip.x, hip.y, knee.x, knee.y, thighW, def.pantsDark, 1);
  limbShade(ctx, knee.x, knee.y, foot.x, foot.y, 12, def.pantsDark, 1);
  ctx.fillStyle = out;
  ctx.beginPath();
  ctx.ellipse(foot.x + pose.dir * 3, foot.y - 3, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boots;
  ctx.beginPath();
  ctx.ellipse(foot.x + pose.dir * 3, foot.y - 3, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boot shine on the toe and a sole line under it.
  ctx.fillStyle = def.bootsLight;
  ctx.beginPath();
  ctx.ellipse(foot.x + pose.dir * 6, foot.y - 5, 3.5, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = out;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(foot.x - 5, foot.y - 0.5);
  ctx.lineTo(foot.x + 11, foot.y - 0.5);
  ctx.stroke();
}

/** Draw one arm: sleeved upper arm, bare forearm, fist, with shading. */
function drawArm(ctx, pose, shoulder, elbow, hand, sleeve, skinTone, out, def) {
  limbPoly(ctx, shoulder.x, shoulder.y, elbow.x, elbow.y, 12, 10, sleeve, out);
  limbPoly(ctx, elbow.x, elbow.y, hand.x, hand.y, 10, 8, skinTone, out);
  limbShade(ctx, shoulder.x, shoulder.y, elbow.x, elbow.y, 12, def.giDark, 1);
  limbShade(ctx, elbow.x, elbow.y, hand.x, hand.y, 10, def.skinShadow, -1);
  blob(ctx, hand.x, hand.y, 7.5, skinTone, out);
  // Knuckle highlight so the fist reads as a fist, not a ball.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.arc(hand.x - 2, hand.y - 3, 2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one fighter. `t` is the global frame, for idle bob and hair sway.
 * The fighter's feet are at (f.x, GROUND_Y - f.y).
 */
export function drawFighter(ctx, f, t) {
  const def = f.def;
  const feetY = GROUND_Y - f.y;
  const h = def.height;
  const dir = f.facing;
  const out = def.outline;
  const skinTone = def.skinTone;
  const wide = def.build === 'broad';

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 6, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko' || f.state === 'down') {
    drawDownFighter(ctx, f, t);
    return;
  }

  const pose = computePose(f, t);
  const hip = { x: 0, y: pose.hipY };
  const shoulder = { x: 0, y: pose.shoulderY };
  const headY = pose.headY;
  const headR = h * 0.115;
  const torsoW = wide ? 36 : 27;

  ctx.save();
  ctx.translate(f.x, 0);
  ctx.rotate(pose.lean);

  // Back leg, then back arm, so the front limbs overlap them.
  drawLeg(ctx, pose, hip, pose.backKnee, pose.backFoot, def.pants, def.boots, out, wide, def);
  drawArm(ctx, pose, shoulder, pose.backElbow, pose.backHand, def.skin, skinTone, out, def);

  // Torso: a gi top with a vertical light gradient, fold lines, a V-neck,
  // a two-tone chest emblem, and a sash belt with a knot and hanging ends.
  const torsoGrad = ctx.createLinearGradient(0, pose.shoulderY, 0, pose.hipY);
  torsoGrad.addColorStop(0, def.giLight);
  torsoGrad.addColorStop(0.55, def.skin);
  torsoGrad.addColorStop(1, def.giDark);
  ctx.fillStyle = out;
  roundRect(ctx, -torsoW / 2 - 2, pose.shoulderY, torsoW + 4, pose.hipY - pose.shoulderY + 6, 9);
  ctx.fill();
  ctx.fillStyle = torsoGrad;
  roundRect(ctx, -torsoW / 2, pose.shoulderY, torsoW, pose.hipY - pose.shoulderY + 4, 8);
  ctx.fill();
  // Gi folds: two soft vertical creases and the wrap-over line.
  foldLine(ctx, [[-torsoW * 0.22, pose.shoulderY + 8], [-torsoW * 0.18, pose.shoulderY + 26], [-torsoW * 0.24, pose.hipY - 4]], def.skinDark, 1.5);
  foldLine(ctx, [[torsoW * 0.24, pose.shoulderY + 10], [torsoW * 0.2, pose.shoulderY + 28], [torsoW * 0.26, pose.hipY - 4]], def.skinDark, 1.5);
  foldLine(ctx, [[-6, pose.shoulderY + 16], [dir * (torsoW / 2 - 4), pose.hipY - 8]], def.skinDark, 1.5);
  // V-neck opening.
  ctx.fillStyle = def.skinDark;
  ctx.beginPath();
  ctx.moveTo(-7, pose.shoulderY + 2);
  ctx.lineTo(7, pose.shoulderY + 2);
  ctx.lineTo(0, pose.shoulderY + 16);
  ctx.closePath();
  ctx.fill();
  // Chest emblem: a two-tone flame, a six-arm snowflake, a mountain peak
  // or a lightning bolt, by the fighter's emblem shape.
  if (def.emblemShape === 'flame') {
    ctx.fillStyle = def.emblem;
    ctx.beginPath();
    ctx.moveTo(0, pose.shoulderY + 24);
    ctx.quadraticCurveTo(8, pose.shoulderY + 32, 5, pose.shoulderY + 39);
    ctx.quadraticCurveTo(0, pose.shoulderY + 42, -5, pose.shoulderY + 39);
    ctx.quadraticCurveTo(-8, pose.shoulderY + 32, 0, pose.shoulderY + 24);
    ctx.fill();
    ctx.strokeStyle = def.skinDark;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(0, pose.shoulderY + 30);
    ctx.quadraticCurveTo(4, pose.shoulderY + 35, 2, pose.shoulderY + 38);
    ctx.quadraticCurveTo(0, pose.shoulderY + 40, -2, pose.shoulderY + 38);
    ctx.quadraticCurveTo(-4, pose.shoulderY + 35, 0, pose.shoulderY + 30);
    ctx.fill();
  } else if (def.emblemShape === 'snow') {
    ctx.strokeStyle = def.emblem;
    ctx.lineWidth = 2;
    for (let s = 0; s < 6; s += 1) {
      const ang = (s * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(ang) * 6, pose.shoulderY + 32 - Math.sin(ang) * 6);
      ctx.lineTo(Math.cos(ang) * 6, pose.shoulderY + 32 + Math.sin(ang) * 6);
      ctx.stroke();
      // Small branch ticks near each arm's tip.
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 4, pose.shoulderY + 32 + Math.sin(ang) * 4);
      ctx.lineTo(Math.cos(ang) * 4 - Math.cos(ang + 0.6) * 2.5, pose.shoulderY + 32 + Math.sin(ang) * 4 - Math.sin(ang + 0.6) * 2.5);
      ctx.moveTo(Math.cos(ang) * 4, pose.shoulderY + 32 + Math.sin(ang) * 4);
      ctx.lineTo(Math.cos(ang) * 4 - Math.cos(ang - 0.6) * 2.5, pose.shoulderY + 32 + Math.sin(ang) * 4 - Math.sin(ang - 0.6) * 2.5);
      ctx.stroke();
      ctx.lineWidth = 2;
    }
    ctx.fillStyle = def.emblem;
    ctx.beginPath();
    ctx.arc(0, pose.shoulderY + 32, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.emblemShape === 'peak') {
    // A mountain peak: a dark triangle with a snow cap.
    ctx.fillStyle = def.emblem;
    ctx.beginPath();
    ctx.moveTo(0, pose.shoulderY + 22);
    ctx.lineTo(9, pose.shoulderY + 40);
    ctx.lineTo(-9, pose.shoulderY + 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.skinDark;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, pose.shoulderY + 22);
    ctx.lineTo(4, pose.shoulderY + 29);
    ctx.lineTo(-4, pose.shoulderY + 29);
    ctx.closePath();
    ctx.fill();
  } else if (def.emblemShape === 'bolt') {
    // A lightning bolt: a jagged polygon in the emblem colour.
    ctx.fillStyle = def.emblem;
    ctx.beginPath();
    ctx.moveTo(2, pose.shoulderY + 22);
    ctx.lineTo(-5, pose.shoulderY + 33);
    ctx.lineTo(-1, pose.shoulderY + 33);
    ctx.lineTo(-4, pose.shoulderY + 41);
    ctx.lineTo(5, pose.shoulderY + 30);
    ctx.lineTo(1, pose.shoulderY + 30);
    ctx.lineTo(6, pose.shoulderY + 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.skinDark;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Sash belt: shaded band, a knot at the front, two hanging ends.
  const sashGrad = ctx.createLinearGradient(0, pose.hipY - 6, 0, pose.hipY + 1);
  sashGrad.addColorStop(0, def.sash);
  sashGrad.addColorStop(1, def.sashDark);
  ctx.fillStyle = sashGrad;
  ctx.fillRect(-torsoW / 2, pose.hipY - 6, torsoW, 7);
  ctx.strokeStyle = out;
  ctx.lineWidth = 1;
  ctx.strokeRect(-torsoW / 2, pose.hipY - 6, torsoW, 7);
  const knotX = dir * (torsoW / 2 - 2);
  ctx.fillStyle = def.sash;
  roundRect(ctx, knotX - 4, pose.hipY - 7, 8, 8, 2);
  ctx.fill();
  ctx.strokeStyle = out;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = def.sashDark;
  ctx.fillRect(knotX - 2, pose.hipY + 1, 4, 9 + Math.sin(t * 0.1) * 1.5);
  ctx.fillRect(knotX + 3, pose.hipY + 1, 3, 7);
  // Sinta's skirt flare over her leggings, with pleats and a lit hem.
  if (def.skirt) {
    ctx.fillStyle = def.pants;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2, pose.hipY - 4);
    ctx.lineTo(torsoW / 2, pose.hipY - 4);
    ctx.lineTo(torsoW / 2 + 9, pose.hipY + 16);
    ctx.lineTo(-torsoW / 2 - 9, pose.hipY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = out;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    foldLine(ctx, [[-torsoW * 0.2, pose.hipY - 2], [-torsoW * 0.28, pose.hipY + 14]], def.pantsDark, 1.5);
    foldLine(ctx, [[torsoW * 0.2, pose.hipY - 2], [torsoW * 0.28, pose.hipY + 14]], def.pantsDark, 1.5);
    ctx.strokeStyle = def.giLight;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2 - 8, pose.hipY + 15);
    ctx.lineTo(torsoW / 2 + 8, pose.hipY + 15);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Front leg and front arm.
  drawLeg(ctx, pose, hip, pose.frontKnee, pose.frontFoot, def.pants, def.boots, out, wide, def);
  drawArm(ctx, pose, shoulder, pose.frontElbow, pose.frontHand, def.skin, skinTone, out, def);

  // Special glow at the palms while charging a projectile.
  if (f.state === 'attack' && f.attack === 'special') {
    const glow = ctx.createRadialGradient(dir * 40, pose.shoulderY + 27, 2, dir * 40, pose.shoulderY + 27, 20);
    glow.addColorStop(0, def.projColor);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dir * 40, pose.shoulderY + 27, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hair behind the head (a ponytail's long hair flows down the back).
  const sway = Math.sin(t * 0.12 + f.x) * 5;
  if (def.hairStyle === 'ponytail') {
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.moveTo(-dir * 4, headY - headR + 2);
    ctx.quadraticCurveTo(-dir * (headR + 16), headY + 6 + sway, -dir * (headR + 8), headY + headR + 34 + sway);
    ctx.quadraticCurveTo(-dir * (headR - 2), headY + headR + 18, -dir * 2, headY + headR - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = out;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // A lit strand down the back hair so it is not one flat slab.
    ctx.strokeStyle = def.hairLight;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-dir * (headR + 4), headY + 2 + sway * 0.5);
    ctx.quadraticCurveTo(-dir * (headR + 10), headY + headR * 0.6, -dir * (headR + 6), headY + headR + 26 + sway);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Head: a face that looks toward the opponent, with shading, glints
  // and a jaw line so it reads as a face even at screenshot scale.
  blob(ctx, 0, headY, headR, skinTone, out);
  // Soft cheek shading on the front side, and a jaw shadow under the chin.
  ctx.fillStyle = def.skinShadow;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.ellipse(dir * 7, headY + 3, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = def.skinShadow;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, headY + 1, headR - 2.5, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Nose: a small front-facing line.
  ctx.strokeStyle = def.skinShadow;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(dir * 7, headY);
  ctx.lineTo(dir * 5.5, headY + 3.5);
  ctx.stroke();
  // Eyes with a white glint each.
  ctx.fillStyle = '#1a1025';
  ctx.beginPath();
  ctx.ellipse(dir * 4 - 3.5, headY - 1, 2.2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(dir * 4 + 3.5, headY - 1, 2.2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(dir * 4 - 4.2, headY - 2, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(dir * 4 + 2.8, headY - 2, 0.9, 0, Math.PI * 2);
  ctx.fill();
  // Eyelashes on the outer corner of each eye, for the ponytail fighter.
  if (def.hairStyle === 'ponytail') {
    ctx.strokeStyle = '#1a1025';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dir * 4 - 5.5, headY - 3.5);
    ctx.lineTo(dir * 4 - 7.5, headY - 5.5);
    ctx.moveTo(dir * 4 + 5.5, headY - 3.5);
    ctx.lineTo(dir * 4 + 7.5, headY - 5.5);
    ctx.stroke();
  }
  // Eyebrows, angled: determined for the broad fighters, arched for the slim.
  ctx.strokeStyle = def.browColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dir * 4 - 6, headY - 7);
  ctx.lineTo(dir * 4 - 1, headY - (def.build === 'broad' ? 9 : 8));
  ctx.moveTo(dir * 4 + 1, headY - (def.build === 'broad' ? 9 : 8));
  ctx.lineTo(dir * 4 + 6, headY - 7);
  ctx.stroke();
  // Mouth: a firm line, or an open shout with teeth while attacking.
  ctx.strokeStyle = '#7a3a20';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (f.state === 'attack') {
    ctx.arc(dir * 3, headY + 5, 3, 0, Math.PI);
    ctx.fillStyle = '#7a3a20';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dir * 3 - 2.5, headY + 4.2, 5, 1.4);
  } else {
    ctx.moveTo(dir * 3 - 3, headY + 6);
    ctx.lineTo(dir * 3 + 3, headY + 6);
    ctx.stroke();
  }

  // Hair on top of the head, shaded with a light tip on every spike.
  if (def.hairStyle === 'crest') {
    // Flame crest: five spikes of hair, ember orange shading to gold tips.
    for (let i = -2; i <= 2; i += 1) {
      const spikeH = 12 + (2 - Math.abs(i)) * 5;
      const spikeGrad = ctx.createLinearGradient(0, headY - headR - spikeH, 0, headY - headR + 5);
      spikeGrad.addColorStop(0, def.hairLight);
      spikeGrad.addColorStop(1, def.hair);
      ctx.fillStyle = spikeGrad;
      ctx.beginPath();
      ctx.moveTo(i * 6 - 4, headY - headR + 5);
      ctx.lineTo(i * 6 + dir * 2, headY - headR - spikeH);
      ctx.lineTo(i * 6 + 4, headY - headR + 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = out;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Two bright highlight strokes across the crest.
    ctx.strokeStyle = def.hairLight;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, headY - headR - 6);
    ctx.lineTo(-2, headY - headR - 12);
    ctx.moveTo(2, headY - headR - 10);
    ctx.lineTo(8, headY - headR - 5);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Headband with a knot and two tails flowing behind.
    const bandGrad = ctx.createLinearGradient(0, headY - headR + 3, 0, headY - headR + 7);
    bandGrad.addColorStop(0, def.sash);
    bandGrad.addColorStop(1, def.sashDark);
    ctx.fillStyle = bandGrad;
    ctx.fillRect(-headR, headY - headR + 3, headR * 2, 4);
    ctx.strokeStyle = out;
    ctx.lineWidth = 1;
    ctx.strokeRect(-headR, headY - headR + 3, headR * 2, 4);
    const tailSway = Math.sin(t * 0.14 + f.x) * 4;
    ctx.strokeStyle = def.sash;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * headR, headY - headR + 5);
    ctx.quadraticCurveTo(-dir * (headR + 14), headY - headR + 10 + tailSway, -dir * (headR + 24), headY - headR + 18 + tailSway);
    ctx.stroke();
    ctx.strokeStyle = def.sashDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-dir * headR, headY - headR + 8);
    ctx.quadraticCurveTo(-dir * (headR + 14), headY - headR + 13 + tailSway, -dir * (headR + 24), headY - headR + 21 + tailSway);
    ctx.stroke();
  } else if (def.hairStyle === 'ponytail') {
    // Ice hair: a shaded cap over the crown, strand-lined bangs, and a
    // layered ponytail with a highlight strand and a tie band.
    const capGrad = ctx.createLinearGradient(0, headY - headR - 4, 0, headY + 2);
    capGrad.addColorStop(0, def.hairLight);
    capGrad.addColorStop(1, def.hair);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, headY - 3, headR + 2, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.strokeStyle = out;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(-headR - 1, headY - headR + 4);
    ctx.lineTo(-headR * 0.4, headY - headR + 10);
    ctx.lineTo(0, headY - headR + 4);
    ctx.lineTo(headR * 0.4, headY - headR + 10);
    ctx.lineTo(headR + 1, headY - headR + 4);
    ctx.lineTo(headR + 1, headY - headR - 2);
    ctx.lineTo(-headR - 1, headY - headR - 2);
    ctx.closePath();
    ctx.fill();
    // Bang strands.
    foldLine(ctx, [[-headR * 0.55, headY - headR + 3], [-headR * 0.45, headY - headR + 9]], def.hairDark, 1.2);
    foldLine(ctx, [[headR * 0.15, headY - headR + 3], [headR * 0.25, headY - headR + 9]], def.hairDark, 1.2);
    // Ponytail: a darker back layer, then the lit front layer, then a tie.
    ctx.fillStyle = def.hairDark;
    ctx.beginPath();
    ctx.moveTo(-dir * 6, headY - headR + 2);
    ctx.quadraticCurveTo(-dir * (headR + 24), headY - 2 + sway, -dir * (headR + 34), headY + headR + 10 + sway * 1.4);
    ctx.quadraticCurveTo(-dir * (headR + 18), headY + headR + 6, -dir * 10, headY - headR + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(-dir * 6, headY - headR + 2);
    ctx.quadraticCurveTo(-dir * (headR + 20), headY - 4 + sway, -dir * (headR + 30), headY + headR + 6 + sway * 1.4);
    ctx.quadraticCurveTo(-dir * (headR + 16), headY + headR + 2, -dir * 10, headY - headR + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = out;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = def.hairLight;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-dir * (headR + 8), headY - 2 + sway);
    ctx.quadraticCurveTo(-dir * (headR + 18), headY + headR * 0.4 + sway, -dir * (headR + 26), headY + headR + 2 + sway);
    ctx.stroke();
    ctx.globalAlpha = 1;
    blob(ctx, -dir * 8, headY - headR + 4, 3.5, '#ffffff', out);
  } else if (def.hairStyle === 'topknot') {
    // A topknot: a dark bun on the crown with three short spikes at the
    // front, shaded like the crest but lower and heavier.
    ctx.fillStyle = def.hairDark;
    ctx.beginPath();
    ctx.arc(0, headY - headR - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = out;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = def.hairLight;
    ctx.beginPath();
    ctx.arc(-2, headY - headR - 6, 3, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -1; i <= 1; i += 1) {
      const spikeGrad = ctx.createLinearGradient(0, headY - headR - 8, 0, headY - headR + 5);
      spikeGrad.addColorStop(0, def.hairLight);
      spikeGrad.addColorStop(1, def.hair);
      ctx.fillStyle = spikeGrad;
      ctx.beginPath();
      ctx.moveTo(i * 7 - 4, headY - headR + 5);
      ctx.lineTo(i * 7 + dir * 2, headY - headR - 8);
      ctx.lineTo(i * 7 + 4, headY - headR + 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = out;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (def.hairStyle === 'spiky') {
    // Swept-back spikes: five lean spikes combed toward the back, with a
    // bright edge on each tip.
    for (let i = -2; i <= 2; i += 1) {
      const spikeH = 10 + (2 - Math.abs(i)) * 4;
      const spikeGrad = ctx.createLinearGradient(0, headY - headR - spikeH, 0, headY - headR + 5);
      spikeGrad.addColorStop(0, def.hairLight);
      spikeGrad.addColorStop(1, def.hair);
      ctx.fillStyle = spikeGrad;
      ctx.beginPath();
      ctx.moveTo(i * 6 - 4, headY - headR + 5);
      ctx.lineTo(i * 6 - dir * 6, headY - headR - spikeH);
      ctx.lineTo(i * 6 + 4, headY - headR + 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = out;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.strokeStyle = def.hairLight;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, headY - headR - 4);
    ctx.lineTo(-2, headY - headR - 10);
    ctx.moveTo(2, headY - headR - 8);
    ctx.lineTo(8, headY - headR - 3);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Player tag above the head.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = f.tag === 'P1' ? '#ffd23e' : '#9fe4ff';
  ctx.fillText(f.tag || '', f.x, feetY - h - 30);
}

/** A fighter lying flat on the bridge, knocked out: whole body, not a line. */
function drawDownFighter(ctx, f, t) {
  const def = f.def;
  const out = def.outline;
  const dir = f.facing;
  const y = GROUND_Y - 12;
  ctx.save();
  ctx.translate(f.x, y);
  ctx.rotate(dir * 0.03);
  // Legs stretched out, boots on.
  limbPoly(ctx, 6, -2, 46, 2, 13, 10, def.pants, out);
  limbPoly(ctx, 2, 4, 42, 8, 12, 10, def.pants, out);
  blob(ctx, 48, 3, 6, def.boots, out);
  blob(ctx, 44, 9, 6, def.boots, out);
  // Torso in the gi, shaded top to bottom, sash belt with a knot across it.
  const downGrad = ctx.createLinearGradient(0, -13, 0, 9);
  downGrad.addColorStop(0, def.giLight);
  downGrad.addColorStop(1, def.giDark);
  ctx.fillStyle = out;
  roundRect(ctx, -34, -13, 42, 22, 8);
  ctx.fill();
  ctx.fillStyle = downGrad;
  roundRect(ctx, -32, -11, 40, 20, 7);
  ctx.fill();
  ctx.fillStyle = def.sash;
  ctx.fillRect(-12, -11, 7, 20);
  ctx.fillStyle = def.sashDark;
  ctx.fillRect(-12, -11, 7, 4);
  // Knot at the belt's front edge.
  ctx.fillStyle = def.sash;
  ctx.beginPath();
  ctx.arc(-8, -1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = out;
  ctx.lineWidth = 1;
  ctx.stroke();
  // One arm folded across the chest.
  limbPoly(ctx, -28, -6, -6, 2, 10, 8, def.skinTone, out);
  blob(ctx, -4, 3, 6.5, def.skinTone, out);
  // Head with hair spread on the planks, eyes closed.
  blob(ctx, -44, -6, 13, def.skinTone, out);
  if (def.hairStyle === 'crest') {
    ctx.fillStyle = def.hair;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-52 + i * 7, -14);
      ctx.lineTo(-48 + i * 7, -26 - Math.abs(i) * -3);
      ctx.lineTo(-42 + i * 7, -14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = def.hairLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-50, -18);
    ctx.lineTo(-46, -24);
    ctx.stroke();
  } else if (def.hairStyle === 'topknot') {
    ctx.fillStyle = def.hairDark;
    ctx.beginPath();
    ctx.arc(-48, -18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.hair;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-52 + i * 7, -14);
      ctx.lineTo(-48 + i * 7, -22);
      ctx.lineTo(-42 + i * 7, -14);
      ctx.closePath();
      ctx.fill();
    }
  } else if (def.hairStyle === 'spiky') {
    ctx.fillStyle = def.hair;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-54 + i * 6, -12);
      ctx.lineTo(-58 + i * 6, -24);
      ctx.lineTo(-48 + i * 6, -12);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.ellipse(-56, -2, 14, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.hairLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-64, -6);
    ctx.quadraticCurveTo(-58, -10, -50, -7);
    ctx.stroke();
  }
  ctx.strokeStyle = '#1a1025';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-49, -8);
  ctx.lineTo(-44, -8);
  ctx.moveTo(-40, -8);
  ctx.lineTo(-35, -8);
  ctx.stroke();
  if (def.hairStyle === 'ponytail') {
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-49, -8);
    ctx.lineTo(-51, -11);
    ctx.moveTo(-40, -8);
    ctx.lineTo(-42, -11);
    ctx.stroke();
  }
  ctx.restore();
  // Player tag above the fallen fighter.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = f.tag === 'P1' ? '#ffd23e' : '#9fe4ff';
  ctx.fillText(f.tag || '', f.x, GROUND_Y - f.def.height - 30);
}

/** The speaker icon at the bottom-right: waves while sound is on, an X when muted. */
export function drawSpeaker(ctx, muted, volume) {
  const r = SPEAKER_RECT;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 9, 31, 0.65)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const cx = r.x + 14;
  const cy = r.y + r.h / 2;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy - 4);
  ctx.lineTo(cx - 1, cy - 4);
  ctx.lineTo(cx + 4, cy - 9);
  ctx.lineTo(cx + 4, cy + 9);
  ctx.lineTo(cx - 1, cy + 4);
  ctx.lineTo(cx - 6, cy + 4);
  ctx.closePath();
  ctx.fill();
  if (muted) {
    ctx.strokeStyle = '#ff5a5a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 6);
    ctx.lineTo(cx + 18, cy + 6);
    ctx.moveTo(cx + 18, cy - 6);
    ctx.lineTo(cx + 8, cy + 6);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    for (let w = 0; w < 2; w += 1) {
      ctx.beginPath();
      ctx.arc(cx + 6, cy, 5 + w * 5, -0.9, 0.9);
      ctx.stroke();
    }
    // Volume bars.
    ctx.fillStyle = '#ffd23e';
    const bars = Math.round(volume * 3);
    for (let b = 0; b < 3; b += 1) {
      ctx.globalAlpha = b < bars ? 1 : 0.3;
      ctx.fillRect(r.x + 28 + b * 3, r.y + r.h - 8 - b * 2, 2, 4 + b * 2);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/**
 * The HUD: health bars with names and a red damage lag, round pips, the
 * timer in the middle, and meter bars that pay for specials.
 */
export function drawHUD(ctx, game) {
  const [a, b] = game.fighters;
  bar(ctx, 36, 26, 380, 22, a, false);
  bar(ctx, 960 - 36 - 380, 26, 380, 22, b, true);
  // Names, in the arcade display type: warm gradient for P1, cool for P2.
  arcadeText(ctx, a.def.name, 36, 68, 20, { align: 'left' });
  arcadeText(ctx, b.def.name, 960 - 36, 68, 20, {
    align: 'right',
    stops: [[0, '#eafaff'], [0.45, '#9fe4ff'], [1, '#37c8f5']],
  });
  // Round pips: first to two.
  for (let i = 0; i < 2; i += 1) {
    pip(ctx, 52 + i * 22, 84, i < a.roundsWon, '#ff7a2a');
    pip(ctx, 960 - 52 - i * 22, 84, i < b.roundsWon, '#37c8f5');
  }
  // Timer, in the arcade display type.
  ctx.fillStyle = '#1a0f2e';
  ctx.beginPath();
  ctx.arc(480, 44, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  arcadeText(ctx, String(game.timerSeconds), 480, 54, 30);
  // Meter bars.
  meter(ctx, 36, 96, 200, 8, a);
  meter(ctx, 960 - 36 - 200, 96, 200, 8, b);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb37a';
  ctx.fillText('SPECIAL [T]', 36, 116);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8e4ff';
  ctx.fillText("SPECIAL [']", 960 - 36, 116);
  drawSpeaker(ctx, game.sounds.muted, game.sounds.volume);
}

/**
 * The combo counter: a big arcade "N HITS" on the side of the fighter
 * landing the chain, while the window is still open.
 */
export function drawCombo(ctx, game) {
  for (let i = 0; i < 2; i += 1) {
    const c = game.combos[i];
    if (c.count < 2 || c.timer <= 0) continue;
    const x = i === 0 ? 150 : 810;
    ctx.globalAlpha = Math.min(1, c.timer / 15);
    arcadeText(ctx, `${c.count} HITS`, x, 152, 34);
    ctx.globalAlpha = 1;
  }
}

/**
 * The character-select screen: four portrait panels across the stage, P1
 * and P2 cursors, a lock-in stamp each, and three stat bars per fighter
 * (power, speed, reach) read straight from the move table.
 */
export function drawSelect(ctx, game, t) {
  const s = game.select;
  ctx.fillStyle = 'rgba(10, 4, 20, 0.55)';
  ctx.fillRect(0, 0, 960, 540);
  arcadeText(ctx, 'CHOOSE YOUR FIGHTER', 480, 66, 40);
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('P1: A / D to move, F to lock in    ·    P2: ← / → to move, K to lock in', 480, 94);
  const panelW = 210;
  const gap = 20;
  const x0 = (960 - (panelW * 4 + gap * 3)) / 2;
  ROSTER.forEach((id, i) => {
    const def = FIGHTER_DEFS[id];
    const x = x0 + i * (panelW + gap);
    const y = 116;
    const h = 304;
    // Panel.
    ctx.fillStyle = 'rgba(20, 9, 31, 0.88)';
    ctx.fillRect(x, y, panelW, h);
    ctx.strokeStyle = '#5a3a6e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, panelW, h);
    // Portrait: the fighter's own sprite, scaled down, feet on the panel floor.
    const temp = new Fighter(def, 0, 1);
    temp.state = 'idle';
    temp.stateT = t;
    ctx.save();
    ctx.translate(x + panelW / 2, -72);
    ctx.scale(0.8, 0.8);
    drawFighter(ctx, temp, t);
    ctx.restore();
    // Name and title.
    arcadeText(ctx, def.name, x + panelW / 2, 322, 22);
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(def.title, x + panelW / 2, 344);
    // Stat bars: power from the heavy's damage, speed from the walk speed,
    // reach from the heavy's range.
    const heavy = def.overrides.heavy || {};
    statBar(ctx, x + 16, 356, panelW - 32, 'PWR', ((heavy.damage || 13) - 10) / 7);
    statBar(ctx, x + 16, 370, panelW - 32, 'SPD', (def.walkSpeed - 2.8) / 1.5);
    statBar(ctx, x + 16, 384, panelW - 32, 'RNG', ((heavy.range || 92) - 80) / 22);
    // Cursor frames and tags.
    if (s.p1 === i) {
      ctx.strokeStyle = '#ff7a2a';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 3, y + 3, panelW - 6, h - 6);
      arcadeText(ctx, 'P1', x + panelW / 2, y + 30, 16);
    }
    if (s.p2 === i) {
      ctx.strokeStyle = '#37c8f5';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 7, y + 7, panelW - 14, h - 14);
      arcadeText(ctx, 'P2', x + panelW / 2, y + 52, 16);
    }
    // Lock-in stamp along the panel's foot.
    const locked = (s.p1 === i && s.p1Lock) || (s.p2 === i && s.p2Lock);
    if (locked) {
      const who = (s.p1 === i && s.p1Lock) && (s.p2 === i && s.p2Lock) ? 'P1 + P2 LOCKED' : s.p1 === i && s.p1Lock ? 'P1 LOCKED' : 'P2 LOCKED';
      arcadeText(ctx, who, x + panelW / 2, 412, 15);
    }
  });
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(s.vsCpu ? 'Player 1 picks — the CPU picks after you lock in' : 'Both players lock in to start the match', 480, 452);
}

/** One select-screen stat bar: a label and a filled bar for a 0..1 value. */
function statBar(ctx, x, y, w, label, value) {
  const v = Math.max(0.08, Math.min(1, value));
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(label, x, y + 8);
  ctx.fillStyle = '#2a1540';
  ctx.fillRect(x + 34, y, w - 34, 8);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(x + 34, y, (w - 34) * v, 8);
}

/** One health bar: dark frame, red lag where damage just landed, live bar. */
function bar(ctx, x, y, w, h, f, flip) {
  ctx.fillStyle = '#12081f';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#5b1030';
  ctx.fillRect(x, y, w, h);
  const lagW = (f.displayHp / 100) * w;
  ctx.fillStyle = '#e33';
  if (flip) ctx.fillRect(x + w - lagW, y, lagW, h);
  else ctx.fillRect(x, y, lagW, h);
  const hpW = (f.hp / 100) * w;
  ctx.fillStyle = f.hp > 30 ? f.def.skin : '#ff4040';
  if (flip) ctx.fillRect(x + w - hpW, y, hpW, h);
  else ctx.fillRect(x, y, hpW, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

/** One round pip: filled when the fighter has won that round. */
function pip(ctx, x, y, won, color) {
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = won ? color : '#2a1540';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** One meter bar: fills as the fighter lands hits; 30 pays for a special. */
function meter(ctx, x, y, w, h, f) {
  ctx.fillStyle = '#12081f';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2a10';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = f.meter >= 30 ? '#ffd23e' : '#8a6a2a';
  ctx.fillRect(x, y, (f.meter / 100) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y - 2);
  ctx.lineTo(x + w * 0.3, y + h + 2);
  ctx.stroke();
}
