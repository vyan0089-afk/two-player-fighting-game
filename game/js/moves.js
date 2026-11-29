// Move data for both fighters. Every move has its own reach and recovery, so
// the match-up is about reading which one the opponent picks: jab is fast and
// short, medium trades speed for reach, heavy reaches farthest and hurts most
// but leaves the attacker open longest, and the special throws a projectile
// that costs meter. Frames are at 60 per second; ranges are in pixels from
// the attacker's front edge; damage is hit points out of 100.
export const MOVES = {
  jab: {
    name: 'Jab',
    startup: 4, active: 3, recovery: 8,
    range: 52, damage: 5, hitstun: 11, blockstun: 7,
    push: 2, meterGain: 6, hitstop: 4,
  },
  medium: {
    name: 'Rising Knee',
    startup: 8, active: 4, recovery: 14,
    range: 70, damage: 8, hitstun: 14, blockstun: 9,
    push: 4, meterGain: 9, hitstop: 5,
  },
  heavy: {
    name: 'Overhead Smash',
    startup: 14, active: 5, recovery: 22,
    range: 92, damage: 13, hitstun: 19, blockstun: 12,
    push: 7, meterGain: 13, hitstop: 8,
  },
  jumpKick: {
    name: 'Dive Kick',
    startup: 5, active: 6, recovery: 10,
    range: 58, damage: 7, hitstun: 12, blockstun: 8,
    push: 3, meterGain: 8, hitstop: 5,
  },
  special: {
    name: 'Ember Shot',
    startup: 16, active: 1, recovery: 24,
    range: 0, damage: 9, hitstun: 15, blockstun: 10,
    push: 4, meterGain: 0, hitstop: 5, meterCost: 30,
  },
};

// Per-fighter tuning on top of the shared table above. Raka hits harder and
// reaches farther with his heavy, but recovers slower; Sinta is quicker on
// every button and her medium reaches farther, at the cost of damage.
export const FIGHTER_DEFS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Ember Brawler',
    skin: '#ff7a2a',
    skinDark: '#c73e00',
    trim: '#ffd23e',
    outline: '#3d0f00',
    // Real-character palette: warm skin, flame hair, dark-red hakama.
    // Shading set for the detailed v3 sprites: light/dark gi, hair
    // highlights, skin shadow, sash shade, boot highlight.
    skinTone: '#f2c9a0',
    skinShadow: '#d99a68',
    hair: '#ff5a1f',
    hairDark: '#c73e00',
    hairLight: '#ffb347',
    giLight: '#ff9a4d',
    giDark: '#c2500a',
    pants: '#7a2410',
    pantsDark: '#571a0a',
    boots: '#33150a',
    bootsLight: '#5a2c14',
    sash: '#ffd23e',
    sashDark: '#b89a1e',
    emblem: '#ffd23e',
    height: 136,
    width: 58,
    walkSpeed: 3.3,
    overrides: {
      jab: { damage: 5 },
      medium: { range: 68, damage: 9 },
      heavy: { range: 96, damage: 14, recovery: 24 },
      special: { name: 'Ember Shot', damage: 10, startup: 16 },
      jumpKick: { damage: 8 },
    },
  },
  sinta: {
    id: 'sinta',
    name: 'SINTA',
    title: 'Frost Striker',
    skin: '#37c8f5',
    skinDark: '#0d6fb8',
    trim: '#d8f6ff',
    outline: '#04263d',
    // Real-character palette: pale skin, ice-blue hair, dark-blue skirt set.
    // Shading set for the detailed v3 sprites (see Raka's comment).
    skinTone: '#ffe3c4',
    skinShadow: '#e0b184',
    hair: '#9fe4ff',
    hairDark: '#37c8f5',
    hairLight: '#eafaff',
    giLight: '#7fd4ff',
    giDark: '#0d6fb8',
    pants: '#0d3d66',
    pantsDark: '#082c4a',
    boots: '#082338',
    bootsLight: '#123c5c',
    sash: '#d8f6ff',
    sashDark: '#9fb8c8',
    emblem: '#ffffff',
    height: 130,
    width: 50,
    walkSpeed: 3.7,
    overrides: {
      jab: { startup: 3, recovery: 7, damage: 4 },
      medium: { name: 'Frost Knee', startup: 7, recovery: 12, range: 80, damage: 7 },
      heavy: { name: 'Glacier Drop', startup: 16, recovery: 24, range: 88, damage: 12 },
      special: { name: 'Ice Shard', damage: 8, startup: 14, recovery: 22 },
      jumpKick: { damage: 6 },
    },
  },
};

/** The finished move table for one fighter: shared data plus its overrides. */
export function movesFor(fighterId) {
  const def = FIGHTER_DEFS[fighterId];
  const out = {};
  for (const [key, move] of Object.entries(MOVES)) {
    out[key] = { ...move, ...(def.overrides[key] || {}) };
  }
  return out;
}
