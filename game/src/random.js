// Seeded randomness for Lantern Tide.
//
// The whole lake runs off one mulberry32 stream: weather, which fish is
// curious, how hard it fights. Fix the seed with ?seed=N and the same day
// unfolds again — that is what makes the screenshot poses repeatable and
// lets a player share a lucky morning. A second, independent stream is
// used for scenery (tree placement, star fields) so the shoreline never
// changes just because a fish rolled differently.

export function createRandom(seed) {
  let a = (seed | 0) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  // A soft bell curve in [0, 1): fish weights lean toward the middle of
  // their range, with the occasional whopper out at the tail.
  next.bell = () => (next() + next() + next()) / 3;
  return next;
}

/** Scenery stream: fixed seed, so the lake always looks like itself. */
export const sceneryRandom = () => createRandom(0x1a2b3c4d);
