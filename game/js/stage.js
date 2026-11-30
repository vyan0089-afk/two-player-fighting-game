// The stage: a bamboo bridge at dusk, alive. The sky, sun, mountains and
// bamboo frame the fight; lanterns flicker, petals and leaves drift, clouds
// slide, torches burn on the bridge posts and a river runs below the deck.
// Everything moves from the frame counter and a fixed seed, so a screenshot
// freezes the same living frame every time. The busy detail stays in the
// sky and at the edges, so the two bright fighters stay the clear subject.
import { makeRng } from './rng.js';

const rng = makeRng(20261129);

const embers = [];
for (let i = 0; i < 42; i += 1) {
  embers.push({
    x: rng() * 960,
    y: 60 + rng() * 380,
    r: 1 + rng() * 2.2,
    speed: 0.15 + rng() * 0.35,
    sway: rng() * Math.PI * 2,
    warm: rng() > 0.35,
  });
}

// Cherry-blossom petals and bamboo leaves drifting down through the air.
const drifters = [];
for (let i = 0; i < 34; i += 1) {
  drifters.push({
    x: rng() * 960,
    y: rng() * 460,
    size: 3 + rng() * 4,
    fall: 0.25 + rng() * 0.5,
    sway: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 0.06,
    rot: rng() * Math.PI * 2,
    petal: rng() > 0.35,
  });
}

// Spectators crowding the far side of the bridge: dark silhouettes
// bobbing on the far embankment, a few with raised arms.
const crowd = [];
for (let i = 0; i < 30; i += 1) {
  crowd.push({
    x: 30 + rng() * 900,
    row: i % 2,
    r: 7 + rng() * 3,
    phase: rng() * Math.PI * 2,
    arm: rng() < 0.22,
    shade: ['#1c0b33', '#241040', '#2c1440'][i % 3],
  });
}
const clouds = [
  { x: 120, y: 74, s: 1.1, speed: 0.06 },
  { x: 520, y: 46, s: 0.8, speed: 0.04 },
  { x: 800, y: 110, s: 1.3, speed: 0.05 },
  { x: 340, y: 130, s: 0.7, speed: 0.08 },
];

// Paper lanterns on a rope strung between the bamboo at the top of the scene.
const lanterns = [
  { x: 280, drop: 66, hue: '#ffb347' },
  { x: 480, drop: 80, hue: '#ff8a5c' },
  { x: 690, drop: 68, hue: '#ffd23e' },
];

/** Draw the whole stage behind the fighters, plus everything that moves. */
export function drawStage(ctx, t) {
  // Dusk sky: a hot, saturated arcade sunset — deep violet, magenta,
  // blazing orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, '#1c0b3d');
  sky.addColorStop(0.45, '#6e1f5e');
  sky.addColorStop(0.75, '#e04a1f');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 460);

  // Drifting clouds, lit pink by the sunset.
  for (const c of clouds) {
    const cx = ((c.x + t * c.speed) % 1120) - 80;
    ctx.fillStyle = 'rgba(232, 138, 122, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 62 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * c.s, c.y + 5, 38 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36 * c.s, c.y + 5, 40 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 150, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, c.y - 6 * c.s, 46 * c.s, 9 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Low sun and its glow, bigger and hotter than the dusk it sets in.
  const glow = ctx.createRadialGradient(700, 330, 8, 700, 330, 190);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
  glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(500, 140, 400, 400);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(700, 330, 58, 0, Math.PI * 2);
  ctx.fill();
  // A thin cloud crossing the sun's face.
  ctx.fillStyle = 'rgba(232, 138, 122, 0.35)';
  ctx.beginPath();
  ctx.ellipse(700 + Math.sin(t * 0.004) * 8, 322, 70, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Distant mountain ridges, warmed by the sunset.
  ctx.fillStyle = '#452052';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.lineTo(140, 268);
  ctx.lineTo(260, 352);
  ctx.lineTo(400, 292);
  ctx.lineTo(560, 380);
  ctx.lineTo(960, 380);
  ctx.lineTo(960, 460);
  ctx.lineTo(0, 460);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33184a';
  ctx.beginPath();
  ctx.moveTo(0, 410);
  ctx.lineTo(220, 330);
  ctx.lineTo(380, 396);
  ctx.lineTo(620, 336);
  ctx.lineTo(820, 402);
  ctx.lineTo(960, 360);
  ctx.lineTo(960, 460);
  ctx.lineTo(0, 460);
  ctx.closePath();
  ctx.fill();

  // The far embankment, then the crowd packed along it: silhouettes
  // bobbing and cheering behind the bridge, a few arms in the air.
  ctx.fillStyle = '#1c0b33';
  ctx.fillRect(0, 380, 960, 24);
  ctx.fillStyle = 'rgba(255, 150, 80, 0.25)';
  ctx.fillRect(0, 380, 960, 2);
  for (const c of crowd) {
    const baseY = c.row === 0 ? 384 : 396;
    const bob = Math.sin(t * 0.05 + c.phase) * 2;
    const cy = baseY + bob;
    ctx.fillStyle = c.shade;
    ctx.beginPath();
    ctx.arc(c.x, cy - 14, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(c.x, cy + 2, c.r + 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (c.arm) {
      ctx.strokeStyle = c.shade;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x + c.r * 0.6, cy - 2);
      ctx.lineTo(c.x + c.r + 8, cy - 20 + Math.sin(t * 0.09 + c.phase) * 4);
      ctx.stroke();
    }
  }

  // Market stalls at the far edges: striped awnings, a counter of goods
  // and a hanging lantern each, drawn before the bamboo so the stalks
  // stand in front of them.
  for (const sx of [6, 842]) {
    const w = 112;
    // Striped awning.
    for (let s = 0; s < 5; s += 1) {
      ctx.fillStyle = s % 2 === 0 ? '#c23a2e' : '#ffe9c4';
      ctx.beginPath();
      ctx.moveTo(sx + (s * w) / 5, 296);
      ctx.lineTo(sx + ((s + 1) * w) / 5, 296);
      ctx.lineTo(sx + ((s + 1) * w) / 5 - 6, 326);
      ctx.lineTo(sx + (s * w) / 5 - 6, 326);
      ctx.closePath();
      ctx.fill();
    }
    // Counter and goods.
    ctx.fillStyle = '#4a2c17';
    ctx.fillRect(sx + 8, 360, w - 16, 32);
    ctx.fillStyle = '#6a4a28';
    ctx.fillRect(sx + 8, 360, w - 16, 5);
    const goods = ['#ff7a2a', '#7ae08a', '#ffd23e', '#ff5a7a', '#9fe4ff'];
    for (let g = 0; g < 5; g += 1) {
      ctx.fillStyle = goods[g];
      ctx.beginPath();
      ctx.arc(sx + 20 + g * 18, 356, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // A small lantern hanging under the awning.
    const lg = ctx.createRadialGradient(sx + w / 2, 340, 2, sx + w / 2, 340, 22);
    lg.addColorStop(0, 'rgba(255, 180, 80, 0.55)');
    lg.addColorStop(1, 'rgba(255, 180, 80, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(sx + w / 2, 340, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(sx + w / 2, 340, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The river below the bridge: dark water, a shimmering sun path, flow lines.
  const water = ctx.createLinearGradient(0, 396, 0, 452);
  water.addColorStop(0, '#3a1c50');
  water.addColorStop(1, '#1c0f38');
  ctx.fillStyle = water;
  ctx.fillRect(0, 396, 960, 56);
  // Sun's reflection: a wavering column of light on the water.
  for (let i = 0; i < 12; i += 1) {
    const wob = Math.sin(t * 0.06 + i * 1.3) * 7;
    ctx.fillStyle = `rgba(255, 190, 90, ${0.28 - i * 0.018})`;
    ctx.fillRect(700 - 26 + wob + i * 0.6, 400 + i * 4, 52 - i * 2.4, 2.4);
  }
  // Flow lines drifting downstream.
  ctx.strokeStyle = 'rgba(180, 200, 255, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i += 1) {
    const fy = 402 + i * 5.5;
    const off = (t * (0.4 + i * 0.06)) % 120;
    ctx.beginPath();
    ctx.moveTo(40 + off - 120, fy);
    ctx.lineTo(110 + off - 120, fy);
    ctx.moveTo(420 + off - 120, fy + 2);
    ctx.lineTo(500 + off - 120, fy + 2);
    ctx.moveTo(780 + off - 120, fy);
    ctx.lineTo(850 + off - 120, fy);
    ctx.stroke();
  }
  // Low mist over the water.
  ctx.fillStyle = 'rgba(220, 200, 255, 0.06)';
  ctx.fillRect(0, 428, 960, 10);
  ctx.fillRect(0, 442, 960, 8);

  // Rope railing along the back edge of the bridge, with posts.
  ctx.strokeStyle = '#6a4a28';
  ctx.lineWidth = 4;
  for (const px of [0, 240, 480, 720, 960]) {
    ctx.beginPath();
    ctx.moveTo(px, 452);
    ctx.lineTo(px, 414);
    ctx.stroke();
    ctx.fillStyle = '#3a2110';
    ctx.fillRect(px - 3, 410, 6, 8);
  }
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 416);
  ctx.quadraticCurveTo(240, 428, 480, 416);
  ctx.quadraticCurveTo(720, 428, 960, 416);
  ctx.stroke();

  // Bamboo stalks framing the bridge.
  ctx.strokeStyle = '#12250f';
  ctx.lineCap = 'round';
  for (const [bx, lean, h] of [[28, 14, 300], [64, -10, 360], [908, -16, 320], [940, 10, 280]]) {
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(bx, 470);
    ctx.quadraticCurveTo(bx + lean, 470 - h * 0.6, bx + lean * 2, 470 - h);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1d3a17';
    for (let s = 1; s <= 3; s += 1) {
      const y = 470 - (h * s) / 4;
      ctx.beginPath();
      ctx.moveTo(bx - 8 + (lean * s) / 2, y);
      ctx.lineTo(bx + 8 + (lean * s) / 2, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#12250f';
    // Leaves at the top of each stalk.
    ctx.fillStyle = '#1d3a17';
    for (let l = 0; l < 4; l += 1) {
      const lx = bx + lean * 2 + (l - 1.5) * 16;
      const ly = 470 - h + (l % 2) * 10;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 16, 5, (l - 1.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lantern rope across the top, with three glowing paper lanterns.
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 26);
  ctx.quadraticCurveTo(480, 52, 840, 28);
  ctx.stroke();
  for (let i = 0; i < lanterns.length; i += 1) {
    const L = lanterns[i];
    const flick = 0.8 + 0.2 * Math.sin(t * 0.13 + i * 2.1);
    const topY = 30 + (L.drop - 30) * 0.5;
    const cy = 30 + L.drop;
    // Warm glow, brighter now that the sunset runs hotter.
    const lg = ctx.createRadialGradient(L.x, cy, 4, L.x, cy, 46);
    lg.addColorStop(0, `rgba(255, 180, 80, ${0.62 * flick})`);
    lg.addColorStop(1, 'rgba(255, 180, 80, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(L.x, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    // String and lantern body.
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.x, topY);
    ctx.lineTo(L.x, cy - 14);
    ctx.stroke();
    ctx.fillStyle = L.hue;
    ctx.beginPath();
    ctx.ellipse(L.x, cy, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a2c00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(L.x, cy, 15, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(L.x - 13, cy - 8);
    ctx.lineTo(L.x + 13, cy - 8);
    ctx.moveTo(L.x - 15, cy);
    ctx.lineTo(L.x + 15, cy);
    ctx.moveTo(L.x - 13, cy + 8);
    ctx.lineTo(L.x + 13, cy + 8);
    ctx.stroke();
    // Tassel.
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.x, cy + 18);
    ctx.lineTo(L.x + Math.sin(t * 0.1 + i) * 3, cy + 27);
    ctx.stroke();
  }

  // Wooden bridge planks the fighters stand on.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(0, 452, 960, 88);
  ctx.fillStyle = '#5d3a20';
  for (let x = 0; x < 960; x += 48) {
    ctx.fillRect(x + 2, 452, 44, 88);
    ctx.fillStyle = '#3a2110';
    ctx.fillRect(x + 2, 452, 44, 4);
    ctx.fillStyle = '#5d3a20';
  }
  // Warm lantern light pooling on the planks.
  for (const L of lanterns) {
    const lg = ctx.createRadialGradient(L.x, 470, 4, L.x, 470, 90);
    lg.addColorStop(0, 'rgba(255, 170, 70, 0.13)');
    lg.addColorStop(1, 'rgba(255, 170, 70, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(L.x - 90, 452, 180, 88);
  }
  // Rope rails along the front edge.
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(480, 486, 960, 470);
  ctx.stroke();

  // Torches on the bridge posts, flames flickering.
  for (const [tx, seed] of [[64, 0], [896, 2.4]]) {
    ctx.fillStyle = '#2c1a0c';
    ctx.fillRect(tx - 4, 420, 8, 34);
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(tx - 7, 414, 14, 8);
    const fl = 1 + 0.22 * Math.sin(t * 0.31 + seed) + 0.1 * Math.sin(t * 0.53 + seed);
    const tg = ctx.createRadialGradient(tx, 402, 2, tx, 402, 34);
    tg.addColorStop(0, 'rgba(255, 200, 90, 0.75)');
    tg.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(tx, 402, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a1f';
    ctx.beginPath();
    ctx.moveTo(tx - 8, 414);
    ctx.quadraticCurveTo(tx - 10 * fl, 398, tx, 388 - 6 * fl);
    ctx.quadraticCurveTo(tx + 10 * fl, 398, tx + 8, 414);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(tx - 4, 414);
    ctx.quadraticCurveTo(tx - 5 * fl, 402, tx, 396 - 4 * fl);
    ctx.quadraticCurveTo(tx + 5 * fl, 402, tx + 4, 414);
    ctx.closePath();
    ctx.fill();
    // Rising torch sparks.
    for (let s = 0; s < 3; s += 1) {
      const sy = 392 - ((t * 0.7 + s * 17 + seed * 10) % 46);
      ctx.fillStyle = 'rgba(255, 190, 80, 0.8)';
      ctx.beginPath();
      ctx.arc(tx + Math.sin(t * 0.1 + s * 2 + seed) * 5, sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Drifting petals and leaves, frozen mid-air in a screenshot.
  for (const d of drifters) {
    const y = (d.y + t * d.fall) % 480;
    const x = d.x + Math.sin(t * 0.015 + d.sway) * 18;
    const rot = d.rot + t * d.spin;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    if (d.petal) {
      ctx.fillStyle = 'rgba(255, 183, 201, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, d.size, d.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(120, 200, 90, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, 0, d.size * 1.3, d.size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Drifting embers and fireflies.
  for (const e of embers) {
    const y = e.y - ((t * e.speed) % 420);
    const x = e.x + Math.sin(t * 0.01 + e.sway) * 8;
    ctx.fillStyle = e.warm ? 'rgba(255, 170, 60, 0.85)' : 'rgba(180, 230, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(x, y < 40 ? y + 420 : y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
