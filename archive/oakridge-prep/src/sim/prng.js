// Deterministic Mulberry32 PRNG. Zero Math.random() inside /src/sim/.

export function normalizeSeed(seed) {
  const n = Number(seed);
  return Number.isFinite(n) ? (n >>> 0) : 1;
}

export function nextRandom(state) {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function pickOne(state, list) {
  const idx = Math.floor(nextRandom(state) * list.length);
  return list[Math.min(idx, list.length - 1)];
}

export function randomRange(state, min, max) {
  return min + nextRandom(state) * (max - min);
}
