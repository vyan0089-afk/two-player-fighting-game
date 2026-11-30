// The arcade display type for Ember Duel v4: bold condensed capitals with
// a thick dark outline, a yellow-to-orange gradient fill and a hard drop
// shadow, drawn on canvas from the system font stack. The look is the
// classic arcade fighter style — heavy, slanted, high-contrast — drawn
// entirely in code: no font file is loaded and nothing is copied from any
// commercial game.
export const ARCADE_FONT = '"Arial Black", "Liberation Sans", "DejaVu Sans", sans-serif';

/**
 * Draw display text in the arcade style. `x, y` is the text position
 * (baseline), `size` the cap height in pixels. Options: `align`
 * ('center' by default), `skew` (forward lean, default -0.07), `outline`
 * (dark rim colour), `lineWidth` (rim thickness, default size * 0.13),
 * `stops` (gradient stops, default yellow -> gold -> orange).
 */
export function arcadeText(ctx, text, x, y, size, opts = {}) {
  const {
    align = 'center',
    skew = -0.07,
    outline = '#20080a',
    lineWidth = null,
    stops = null,
  } = opts;
  ctx.save();
  ctx.translate(x, y);
  // A forward lean, like hand-lettered arcade marquees.
  ctx.transform(1, 0, skew, 1, 0, 0);
  ctx.font = `900 ${size}px ${ARCADE_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth || Math.max(3, size * 0.13);
  ctx.strokeStyle = outline;
  // Hard shadow: offset down, no blur, so the letters punch off the stage.
  ctx.shadowColor = 'rgba(10, 2, 20, 0.6)';
  ctx.shadowOffsetY = Math.max(2, size * 0.07);
  ctx.shadowBlur = 0;
  ctx.strokeText(text, 0, 0);
  ctx.shadowColor = 'transparent';
  const grad = ctx.createLinearGradient(0, -size * 0.9, 0, size * 0.12);
  const useStops = stops || [[0, '#fff3a0'], [0.45, '#ffd23e'], [1, '#ff7a1f']];
  for (const [at, color] of useStops) grad.addColorStop(at, color);
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
