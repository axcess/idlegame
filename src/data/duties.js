// Melvor-style 1-Active-Focus Sanctuary Duties (Lv 1..99).

export const DUTY_ORDER = ['expedition', 'care', 'research'];

export const DUTIES = {
  expedition: {
    id: 'expedition',
    name: 'Wild Expedition',
    baseCycleSec: 20,
    xpPerCycle: 24,
    description: 'Explore your chosen biome to capture wild Gen 1 slimes with modular traits.',
  },
  care: {
    id: 'care',
    name: 'Habitat Care',
    baseCycleSec: 15,
    xpPerCycle: 20,
    description: 'Craft Slime Snacks (+Appeal & +Mutation odds), recall runaways, and boost Maturity.',
  },
  research: {
    id: 'research',
    name: 'Synthesis Study',
    baseCycleSec: 24,
    xpPerCycle: 28,
    description: 'Raise Synthesis Mastery for higher mutation odds and stronger Gen N+1 offspring.',
  },
};

export function xpForDutyLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(35 * Math.pow(level - 1, 1.55));
}

export function dutyLevelFromXp(xp) {
  let lv = 1;
  while (lv < 99 && xp >= xpForDutyLevel(lv + 1)) {
    lv += 1;
  }
  return lv;
}
