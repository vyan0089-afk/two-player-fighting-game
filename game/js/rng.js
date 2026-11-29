// A tiny seeded random generator (mulberry32) so screenshot scenes and the
// CPU autopilot play the same way every time for a fixed seed, while a real
// match seeds from the clock. Nothing here touches the network or the DOM.
/** Make a random function that returns numbers in [0, 1) from a 32-bit seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `items` using `rng`, weighted by each entry's `weight`. */
export function pickWeighted(rng, items) {
  let total = 0;
  for (const item of items) total += item.weight;
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.value;
  }
  return items[items.length - 1].value;
}
