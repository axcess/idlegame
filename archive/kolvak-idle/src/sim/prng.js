// Deterministic Mulberry32 PRNG. No Math.random() anywhere in /src/sim/.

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

export function randomRange(state, min, max) {
  return min + nextRandom(state) * (max - min);
}

export function randomInt(state, min, max) {
  return Math.floor(randomRange(state, min, max + 1));
}

export function pickOne(state, list) {
  const idx = Math.floor(nextRandom(state) * list.length);
  return list[Math.min(idx, list.length - 1)];
}

export function pickWeighted(state, entries) {
  let total = 0;
  for (const entry of entries) total += entry.weight;
  let roll = nextRandom(state) * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.value;
  }
  return entries[entries.length - 1].value;
}
