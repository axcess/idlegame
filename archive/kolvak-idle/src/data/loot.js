// Ring 1 Loot rarities, weapon chassis, and named Red-Text Uniques for the Collection Log.

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITIES = {
  common: {
    id: 'common',
    label: 'Common',
    statMult: 1.0,
    dropWeight: 54,
    sellValue: 12,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Uncommon',
    statMult: 1.18,
    dropWeight: 28,
    sellValue: 28,
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    statMult: 1.38,
    dropWeight: 13,
    sellValue: 64,
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    statMult: 1.62,
    dropWeight: 5,
    sellValue: 145,
  },
  legendary: {
    id: 'legendary',
    label: 'Unique',
    statMult: 1.85,
    dropWeight: 0, // Rolled via dedicated transparent Collection Log odds
    sellValue: 320,
  },
};

export const CHASSIS_ORDER = ['pistol', 'carbine', 'scattergun'];

export const WEAPON_CHASSIS = {
  pistol: {
    id: 'pistol',
    label: 'Sidearm',
    baseDamage: 14,
    fireRate: 1.6,
    magSize: 8,
    reloadSec: 1.6,
    pellets: 1,
    baseCritChance: 0.14,
    names: ['Revolver', 'Repeater', 'Handcannon'],
  },
  carbine: {
    id: 'carbine',
    label: 'Carbine',
    baseDamage: 8.5,
    fireRate: 3.0,
    magSize: 18,
    reloadSec: 1.9,
    pellets: 1,
    baseCritChance: 0.1,
    names: ['Carbine', 'Pulse Rifle', 'Sub-Carbine'],
  },
  scattergun: {
    id: 'scattergun',
    label: 'Scattergun',
    baseDamage: 4.8,
    fireRate: 1.05,
    magSize: 4,
    reloadSec: 2.1,
    pellets: 4,
    baseCritChance: 0.09,
    names: ['Coach Gun', 'Breacher', 'Scattergun'],
  },
};

export const ROLL_VARIANCE = {
  damageMin: 0.92,
  damageMax: 1.1,
  fireRateMin: 0.95,
  fireRateMax: 1.08,
};

// 3 named Ring 1 Uniques with transparent OSRS-style drop odds.
export const NAMED_UNIQUES = [
  {
    id: 'iron_verdict',
    name: 'Iron Verdict',
    manufacturer: 'valkor',
    chassis: 'pistol',
    element: 'kinetic',
    dropDenominator: 48,
    sourceEnemyId: 'mesa_hound',
    redText: 'First round settles the argument.',
    specialSummary: 'First shot of every magazine is a guaranteed Crit and triggers double Deadeye shave.',
    special: {
      firstShotGuaranteedCrit: true,
      firstShotDoubleShave: true,
    },
    damageMult: 1.15,
    magOverride: 6,
  },
  {
    id: 'arc_needle',
    name: 'Arc Needle',
    manufacturer: 'syrinx',
    chassis: 'carbine',
    element: 'shock',
    dualElement: 'fire',
    dropDenominator: 64,
    sourceEnemyId: 'relay_stalker',
    redText: 'Strip the wire, ignite the casing.',
    specialSummary: 'Alternates Shock and Fire rounds—shreds Shields and burns Flesh without swapping.',
    special: {
      dualElement: 'fire',
    },
    damageMult: 1.12,
    fireRateMult: 1.1,
  },
  {
    id: 'cinder_coach',
    name: 'Cinder Coach',
    manufacturer: 'valkor',
    chassis: 'scattergun',
    element: 'fire',
    dropDenominator: 96,
    sourceEnemyId: null, // Drops from any starter-zone enemy
    redText: 'Buckshot cooked at the foundry.',
    specialSummary: 'Rare elemental Valkor scattergun; Fire crits ignite Flesh for 100% burn proc.',
    special: {
      critGuaranteedDot: true,
    },
    damageMult: 1.1,
    pelletsOverride: 5,
    magOverride: 2,
  },
];

export const NAMED_UNIQUE_BY_ID = Object.fromEntries(NAMED_UNIQUES.map((u) => [u.id, u]));
