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
  // The throw: a close-range grab that beats a block outright. Short reach,
  // a clear grab pose, and the defender is launched back on a bigger push.
  throw: {
    name: 'Throw',
    startup: 6, active: 3, recovery: 18,
    range: 46, damage: 10, hitstun: 20, blockstun: 0,
    push: 5, meterGain: 10, hitstop: 6, unblockable: true,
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
    // v4 select-screen fields: body archetype, chest emblem shape, hair
    // style, skirt, brow colour, and the projectile's colour and speed.
    build: 'broad',
    emblemShape: 'flame',
    hairStyle: 'crest',
    skirt: false,
    browColor: '#3d1503',
    projColor: '#ff8a2a',
    projSpeed: 6.5,
    height: 136,
    width: 58,
    walkSpeed: 3.3,
    overrides: {
      jab: { damage: 5 },
      medium: { range: 68, damage: 9 },
      heavy: { range: 96, damage: 14, recovery: 24 },
      special: { name: 'Ember Shot', damage: 10, startup: 16 },
      jumpKick: { damage: 8 },
      throw: { damage: 11 },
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
    build: 'slim',
    emblemShape: 'snow',
    hairStyle: 'ponytail',
    skirt: true,
    browColor: '#0d3d66',
    projColor: '#6fd8ff',
    projSpeed: 7.5,
    height: 130,
    width: 50,
    walkSpeed: 3.7,
    overrides: {
      jab: { startup: 3, recovery: 7, damage: 4 },
      medium: { name: 'Frost Knee', startup: 7, recovery: 12, range: 80, damage: 7 },
      heavy: { name: 'Glacier Drop', startup: 16, recovery: 24, range: 88, damage: 12 },
      special: { name: 'Ice Shard', damage: 8, startup: 14, recovery: 22 },
      jumpKick: { damage: 6 },
      throw: { damage: 9 },
    },
  },
  // BARA, the Stone Peak Brawler: the broad archetype in deep crimson and
  // violet, a topknot, a mountain-peak emblem. The slowest walker, the
  // hardest hitter — his heavy reaches 98 and hits for 16.
  bara: {
    id: 'bara',
    name: 'BARA',
    title: 'Stone Peak Brawler',
    skin: '#a03d6e',
    skinDark: '#5e1a3a',
    trim: '#ff9ad5',
    outline: '#2a0818',
    skinTone: '#e8b88a',
    skinShadow: '#c98a5e',
    hair: '#2a1a2e',
    hairDark: '#120a18',
    hairLight: '#6b4a7a',
    giLight: '#c04a7a',
    giDark: '#6e2140',
    pants: '#3a1a2e',
    pantsDark: '#241019',
    boots: '#1c0a14',
    bootsLight: '#3a2030',
    sash: '#ff5a7a',
    sashDark: '#a02848',
    emblem: '#ffd23e',
    build: 'broad',
    emblemShape: 'peak',
    hairStyle: 'topknot',
    skirt: false,
    browColor: '#1c0a14',
    projColor: '#e040a0',
    projSpeed: 6.0,
    height: 142,
    width: 62,
    walkSpeed: 3.0,
    overrides: {
      jab: { startup: 5, damage: 6 },
      medium: { range: 66, damage: 10 },
      heavy: { range: 98, damage: 16, startup: 16, recovery: 26 },
      special: { name: 'Abyss Orb', damage: 11, startup: 16 },
      jumpKick: { damage: 9 },
      throw: { damage: 12 },
    },
  },
  // KILAT, the Gale Striker: the slim archetype in jade green, spiky hair,
  // a lightning-bolt emblem. The fastest walker, the quickest jab — but
  // every button hits softer than the rest of the roster.
  kilat: {
    id: 'kilat',
    name: 'KILAT',
    title: 'Gale Striker',
    skin: '#2a9d6e',
    skinDark: '#14604a',
    trim: '#c8ffe0',
    outline: '#06281c',
    skinTone: '#f2c9a0',
    skinShadow: '#d99a68',
    hair: '#7ae08a',
    hairDark: '#2a7a4a',
    hairLight: '#d8ffd0',
    giLight: '#5ac89a',
    giDark: '#14604a',
    pants: '#0d3d2e',
    pantsDark: '#082a1e',
    boots: '#08231a',
    bootsLight: '#14503c',
    sash: '#d8ffe0',
    sashDark: '#8ab89a',
    emblem: '#ffffff',
    build: 'slim',
    emblemShape: 'bolt',
    hairStyle: 'spiky',
    skirt: false,
    browColor: '#0d3d2e',
    projColor: '#7ae08a',
    projSpeed: 8.5,
    height: 126,
    width: 48,
    walkSpeed: 4.1,
    overrides: {
      jab: { startup: 3, recovery: 6, damage: 4 },
      medium: { name: 'Gale Knee', startup: 6, recovery: 10, range: 74, damage: 6 },
      heavy: { name: 'Storm Drop', startup: 13, recovery: 20, range: 84, damage: 11 },
      special: { name: 'Gale Blade', damage: 7, startup: 13 },
      jumpKick: { damage: 6 },
      throw: { damage: 8 },
    },
  },
};

/** The roster order on the character-select screen. */
export const ROSTER = ['raka', 'sinta', 'bara', 'kilat'];

/** The finished move table for one fighter: shared data plus its overrides. */
export function movesFor(fighterId) {
  const def = FIGHTER_DEFS[fighterId];
  const out = {};
  for (const [key, move] of Object.entries(MOVES)) {
    out[key] = { ...move, ...(def.overrides[key] || {}) };
  }
  return out;
}
