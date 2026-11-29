// Hit sparks, block sparks, dust, floating damage numbers and screen shake.
// Every effect is drawn from a short list the game owns; nothing here loads
// a file, and every particle dies on its own after a few frames.
/** A burst of sparks where a blow lands. `kind` is 'hit', 'block' or 'ko'. */
export function spawnSparks(list, x, y, kind, rng) {
  const count = kind === 'ko' ? 26 : kind === 'hit' ? 20 : 12;
  const colors = kind === 'block'
    ? ['#bfe9ff', '#5fb8ff', '#ffffff']
    : kind === 'ko'
      ? ['#ffd23e', '#ff7a2a', '#ffffff']
      : ['#ffe066', '#ff9a3c', '#ffffff'];
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 1.5 + rng() * (kind === 'ko' ? 7 : 5);
    list.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 10 + Math.floor(rng() * 10),
      maxLife: 20,
      size: 3 + rng() * 4,
      color: colors[i % colors.length],
    });
  }
  // A few long streaks, so the impact reads at a glance.
  for (let i = 0; i < 4; i += 1) {
    const angle = rng() * Math.PI * 2;
    list.push({
      kind: 'streak',
      x, y,
      vx: Math.cos(angle) * 9,
      vy: Math.sin(angle) * 9,
      life: 6,
      maxLife: 6,
      color: '#ffffff',
    });
  }
}

/** Dust where feet land or slide. */
export function spawnDust(list, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    list.push({
      kind: 'dust',
      x: x + (Math.random() - 0.5) * 30,
      y: y - Math.random() * 4,
      vx: (Math.random() - 0.5) * 1.6,
      vy: -0.4 - Math.random() * 0.6,
      life: 14,
      maxLife: 14,
      size: 3 + Math.random() * 4,
      color: 'rgba(190, 160, 120, 0.55)',
    });
  }
}

/** An expanding ring at the impact point, so the blow's contact reads. */
export function spawnRing(list, x, y, color, maxR) {
  list.push({ kind: 'ring', x, y, life: 9, maxLife: 9, size: maxR, color });
}

/** A damage number that floats up from the hit and fades. */
export function spawnDamageNumber(list, x, y, text, color) {
  list.push({ kind: 'text', x, y, vy: -1.2, life: 36, maxLife: 36, text, color });
}

/** Advance every particle one frame; dead ones drop out. */
export function stepParticles(list) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= 1;
    if (p.life <= 0) { list.splice(i, 1); continue; }
    if (p.kind === 'spark' || p.kind === 'streak') {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.vx *= 0.92;
    } else if (p.kind === 'dust') {
      p.x += p.vx;
      p.y += p.vy;
      p.vy -= 0.02;
    } else if (p.kind === 'text') {
      p.y += p.vy;
    }
  }
}

/** Draw every live particle. */
export function drawParticles(ctx, list) {
  for (const p of list) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'streak') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'text') {
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1a0f2e';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'ring') {
      const progress = 1 - p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6 + progress * p.size, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
