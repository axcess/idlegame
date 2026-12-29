// Deterministic Mulberry32 PRNG for Oozepark. Zero Math.random() in /src/sim/.

export function nextRand(state) {
  let t = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(state, min, max) {
  return min + Math.floor(nextRand(state) * (max - min + 1));
}

export function pickOne(state, list) {
  if (!list || list.length === 0) return null;
  return list[Math.floor(nextRand(state) * list.length)];
}

export function pickWeighted(state, entries) {
  const total = entries.reduce((sum, e) => sum + Math.max(0, e.weight), 0);
  if (total <= 0) return entries[0] || null;
  let roll = nextRand(state) * total;
  for (const entry of entries) {
    roll -= Math.max(0, entry.weight);
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1];
}
