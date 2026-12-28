// Pure game data definitions for the Borderlands × Melvor Idle vertical-slice prototype.
// Zero DOM dependencies. Shared by live play, offline simulation, and Node tests.

export const SAVE_VERSION = 1;
export const TICK_MS = 100;
export const LOST_LOOT_CAP = 24;
export const MAX_SKILL_LEVEL = 50;

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITIES = {
  common: {
    id: 'common',
    label: 'Common',
    color: '#d4d8de',
    bg: '#2b2f36',
    mult: 1.0,
    tinkerSlots: 0,
    scrapCash: 10,
    scrapParts: 1,
    licensedChance: 0,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Uncommon',
    color: '#46c46e',
    bg: '#1c2f24',
    mult: 1.18,
    tinkerSlots: 0,
    scrapCash: 22,
    scrapParts: 2,
    licensedChance: 0,
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    color: '#3ba4ff',
    bg: '#192a3b',
    mult: 1.38,
    tinkerSlots: 1,
    scrapCash: 55,
    scrapParts: 5,
    licensedChance: 0.24,
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    color: '#c27dff',
    bg: '#2c2038',
    mult: 1.62,
    tinkerSlots: 2, // DDR-002 / DDR-007: Purples remain competitive at endgame
    scrapCash: 120,
    scrapParts: 12,
    licensedChance: 0.48,
  },
  legendary: {
    id: 'legendary',
    label: 'Legendary',
    color: '#ff9624',
    bg: '#382516',
    mult: 1.88,
    tinkerSlots: 1, // DDR-002: Deterministic 1-slot tinker cap on Legendaries
    scrapCash: 320,
    scrapParts: 30,
    licensedChance: 0.65,
  },
};

export const LAYER_ORDER = ['shield', 'armor', 'flesh'];

export const LAYER_META = {
  shield: { id: 'shield', label: 'Shield', color: '#38a9ff', counter: 'shock' },
  armor: { id: 'armor', label: 'Armor', color: '#f4c430', counter: 'corrosive' },
  flesh: { id: 'flesh', label: 'Flesh', color: '#e04747', counter: 'incendiary' },
};

export const ELEMENTS = {
  kinetic: {
    id: 'kinetic',
    label: 'Kinetic',
    short: 'KIN',
    color: '#d8dde5',
    mult: { shield: 1.0, armor: 0.85, flesh: 1.15 },
    dotPct: 0,
    dotDurationSec: 0,
    baseProcChance: 0,
  },
  shock: {
    id: 'shock',
    label: 'Shock',
    short: 'SHK',
    color: '#38a9ff',
    mult: { shield: 2.5, armor: 0.8, flesh: 0.9 },
    dotPct: 0.42,
    dotDurationSec: 4.0,
    baseProcChance: 0.24,
  },
  corrosive: {
    id: 'corrosive',
    label: 'Corrosive',
    short: 'COR',
    color: '#7ed93e',
    mult: { shield: 0.75, armor: 2.5, flesh: 0.85 },
    dotPct: 0.48,
    dotDurationSec: 5.0,
    baseProcChance: 0.24,
  },
  incendiary: {
    id: 'incendiary',
    label: 'Incendiary',
    short: 'INC',
    color: '#ff6438',
    mult: { shield: 0.75, armor: 0.7, flesh: 2.5 },
    dotPct: 0.55,
    dotDurationSec: 4.0,
    baseProcChance: 0.24,
  },
};

export const ELEMENT_ORDER = ['kinetic', 'shock', 'corrosive', 'incendiary'];
export const ELEMENTAL_ONLY = ['shock', 'corrosive', 'incendiary'];

export const MANUFACTURER_ORDER = ['jakobs', 'maliwan', 'torgue', 'vladof'];

export const MANUFACTURERS = {
  jakobs: {
    id: 'jakobs',
    name: 'Jakobs',
    short: 'JKB',
    color: '#d4a359',
    tagline: 'High crit & instant ricochet shots',
    gimmickLabel: 'Crit Ricochet (55%)',
    dmgMult: 1.45,
    rpmMult: 0.82,
    magMult: 0.75,
    reloadMult: 0.95,
    critBonus: 0.15,
    critMult: 2.4,
    procMult: 0.8,
    dotMult: 0.9,
    forceElemental: false,
    allowElemental: false,
    ricochetPct: 0.55,
    prefixes: ['Ironwood', 'Deadeye', 'Frontier', 'Outlaw'],
  },
  maliwan: {
    id: 'maliwan',
    name: 'Maliwan',
    short: 'MLW',
    color: '#2bb5c0',
    tagline: 'Guaranteed element, 3x DoT stacks & break burst',
    gimmickLabel: 'Elemental Melt (3x DoT)',
    dmgMult: 0.94,
    rpmMult: 0.98,
    magMult: 1.0,
    reloadMult: 1.08,
    critBonus: 0.02,
    critMult: 1.9,
    procMult: 2.0,
    dotMult: 1.65,
    forceElemental: true,
    allowElemental: true,
    maxDotStacks: 3,
    layerBreakBurstMult: 1.8,
    prefixes: ['Prism', 'Ion', 'Catalyst', 'Aegis'],
  },
  torgue: {
    id: 'torgue',
    name: 'Torgue',
    short: 'TRG',
    color: '#f0a500',
    tagline: 'Sticky gyrojets stack & detonate on reload',
    gimmickLabel: 'Sticky Detonate (+4%/stack)',
    dmgMult: 0.96,
    rpmMult: 0.88,
    magMult: 0.88,
    reloadMult: 1.04,
    critBonus: 0.0,
    critMult: 1.85,
    procMult: 0.95,
    dotMult: 1.0,
    forceElemental: false,
    allowElemental: true,
    elementalChance: 0.4,
    stickyBonusPerStack: 0.04,
    stickyBaseRatio: 0.52,
    prefixes: ['Brimstone', 'Shrapnel', 'Rumble', 'Demolisher'],
  },
  vladof: {
    id: 'vladof',
    name: 'Vladof',
    short: 'VLD',
    color: '#d9534f',
    tagline: 'Blistering RPM, huge mags, spin-up ramp',
    gimmickLabel: 'Spin-Up Barrage (+35% RPM)',
    dmgMult: 0.68,
    rpmMult: 1.65,
    magMult: 2.0,
    reloadMult: 1.15,
    critBonus: 0.0,
    critMult: 1.8,
    procMult: 0.85,
    dotMult: 1.0,
    forceElemental: false,
    allowElemental: true,
    elementalChance: 0.48,
    spinUpMaxBonus: 0.35,
    prefixes: ['Volley', 'Tempest', 'Kodiak', 'Sturm'],
  },
};

export const WEAPON_TYPE_ORDER = ['pistol', 'smg', 'shotgun'];

export const WEAPON_TYPES = {
  pistol: {
    id: 'pistol',
    label: 'Pistol',
    baseDmg: 12.0,
    rpm: 3.6,
    mag: 14,
    reloadSec: 1.35,
    swapSec: 0.3,
    pellets: 1,
    critBase: 0.14,
    accuracy: 0.94,
    names: ['Repeater', 'Revolver', 'Sidearm', 'Handcannon'],
  },
  smg: {
    id: 'smg',
    label: 'SMG',
    baseDmg: 6.4,
    rpm: 7.4,
    mag: 28,
    reloadSec: 1.65,
    swapSec: 0.42,
    pellets: 1,
    critBase: 0.11,
    accuracy: 0.89,
    names: ['Buzzer', 'Ripper', 'Vector', 'Carbine'],
  },
  shotgun: {
    id: 'shotgun',
    label: 'Shotgun',
    baseDmg: 4.5, // per pellet × 6 pellets = 27 base dmg/shot
    rpm: 1.85,
    mag: 6,
    reloadSec: 1.9,
    swapSec: 0.6,
    pellets: 6,
    critBase: 0.10,
    accuracy: 0.84,
    names: ['Scattergun', 'Breacher', 'Thumper', 'Coach Gun'],
  },
};

export const PART_SLOT_ORDER = ['barrel', 'magazine', 'grip', 'accessory'];

export const WEAPON_PARTS = {
  barrel: [
    { id: 'brl_heavy', slot: 'barrel', name: 'Heavy Barrel', dmgMult: 1.14, rpmMult: 0.95, reloadMult: 1.0, magMult: 1.0, critAdd: 0.02, procAdd: 0, swapMult: 1.0 },
    { id: 'brl_rapid', slot: 'barrel', name: 'Fluted Barrel', dmgMult: 0.96, rpmMult: 1.16, reloadMult: 1.0, magMult: 1.0, critAdd: 0.0, procAdd: 0.04, swapMult: 1.0 },
    { id: 'brl_precision', slot: 'barrel', name: 'Rifled Barrel', dmgMult: 1.06, rpmMult: 1.0, reloadMult: 1.0, magMult: 1.0, critAdd: 0.07, procAdd: 0, swapMult: 1.0 },
    { id: 'brl_flux', slot: 'barrel', name: 'Flux Barrel', dmgMult: 1.02, rpmMult: 1.04, reloadMult: 1.0, magMult: 1.0, critAdd: 0.0, procAdd: 0.12, swapMult: 1.0 },
  ],
  magazine: [
    { id: 'mag_extended', slot: 'magazine', name: 'Extended Mag', dmgMult: 1.0, rpmMult: 1.0, reloadMult: 1.08, magMult: 1.38, critAdd: 0, procAdd: 0, swapMult: 1.0 },
    { id: 'mag_quick', slot: 'magazine', name: 'Quickload Mag', dmgMult: 1.0, rpmMult: 1.0, reloadMult: 0.74, magMult: 0.92, critAdd: 0, procAdd: 0, swapMult: 1.0 },
    { id: 'mag_drum', slot: 'magazine', name: 'High-Cap Drum', dmgMult: 1.04, rpmMult: 1.05, reloadMult: 1.16, magMult: 1.6, critAdd: 0, procAdd: 0, swapMult: 1.0 },
    { id: 'mag_charged', slot: 'magazine', name: 'Overcharge Mag', dmgMult: 1.09, rpmMult: 1.0, reloadMult: 0.92, magMult: 1.0, critAdd: 0, procAdd: 0.05, swapMult: 1.0 },
  ],
  grip: [
    { id: 'grp_balanced', slot: 'grip', name: 'Balanced Grip', dmgMult: 1.05, rpmMult: 1.04, reloadMult: 0.94, magMult: 1.0, critAdd: 0.02, procAdd: 0, swapMult: 0.9 },
    { id: 'grp_tactical', slot: 'grip', name: 'Tactical Grip', dmgMult: 1.0, rpmMult: 1.0, reloadMult: 0.85, magMult: 1.0, critAdd: 0.03, procAdd: 0, swapMult: 0.72 },
    { id: 'grp_reinforced', slot: 'grip', name: 'Reinforced Grip', dmgMult: 1.12, rpmMult: 0.98, reloadMult: 1.0, magMult: 1.1, critAdd: 0, procAdd: 0, swapMult: 1.0 },
    { id: 'grp_coil', slot: 'grip', name: 'Coil Grip', dmgMult: 1.03, rpmMult: 1.02, reloadMult: 0.95, magMult: 1.0, critAdd: 0, procAdd: 0.1, swapMult: 0.95 },
  ],
  accessory: [
    { id: 'acc_sight', slot: 'accessory', name: 'Holo Sight', dmgMult: 1.0, rpmMult: 1.0, reloadMult: 1.0, magMult: 1.0, critAdd: 0.08, procAdd: 0, swapMult: 0.95 },
    { id: 'acc_compensator', slot: 'accessory', name: 'Muzzle Brake', dmgMult: 1.08, rpmMult: 1.08, reloadMult: 1.0, magMult: 1.0, critAdd: 0, procAdd: 0, swapMult: 1.0 },
    { id: 'acc_sling', slot: 'accessory', name: 'Quick Sling', dmgMult: 1.04, rpmMult: 1.0, reloadMult: 0.86, magMult: 1.0, critAdd: 0, procAdd: 0, swapMult: 0.65 },
    { id: 'acc_injector', slot: 'accessory', name: 'Elem Injector', dmgMult: 1.02, rpmMult: 1.0, reloadMult: 1.0, magMult: 1.0, critAdd: 0, procAdd: 0.15, swapMult: 1.0 },
  ],
};

export const LICENSED_PARTS = {
  jakobs_ricochet: {
    id: 'jakobs_ricochet',
    manufacturer: 'jakobs',
    label: 'Jakobs Crit-Ricochet',
    short: 'Ricochet',
    color: '#d4a359',
    description: 'Crits ricochet for 40% bonus damage.',
    critAdd: 0.05,
    ricochetPct: 0.4,
  },
  maliwan_capacitor: {
    id: 'maliwan_capacitor',
    manufacturer: 'maliwan',
    label: 'Maliwan Flux Core',
    short: 'Flux Core',
    color: '#2bb5c0',
    description: '+18% proc chance, +35% DoT damage & +1 DoT stack.',
    procAdd: 0.18,
    dotMultAdd: 0.35,
    extraDotStack: 1,
  },
  torgue_sticky: {
    id: 'torgue_sticky',
    manufacturer: 'torgue',
    label: 'Torgue Sticky Mag',
    short: 'Sticky Mag',
    color: '#f0a500',
    description: 'Shots stick gyrojets (+3% scaling/stack) that burst on reload.',
    stickyBaseRatio: 0.35,
    stickyBonusPerStack: 0.03,
  },
  vladof_spinup: {
    id: 'vladof_spinup',
    manufacturer: 'vladof',
    label: 'Vladof Spin-Up',
    short: 'Spin-Up',
    color: '#d9534f',
    description: 'Fire rate ramps up to +25% across each magazine.',
    spinUpMaxBonus: 0.25,
  },
};

export const LICENSED_PART_ORDER = Object.keys(LICENSED_PARTS);

// 8 Red-Text Legendaries (3 dedicated to Foreman Kragg, 5 world drops)
export const LEGENDARY_SPECS = [
  {
    id: 'hellwalker',
    name: 'The Hellwalker',
    source: 'boss',
    sourceLabel: 'Foreman Kragg (Dedicated)',
    manufacturer: 'jakobs',
    type: 'shotgun',
    element: 'incendiary',
    redText: 'So, my demons. Your time has come.',
    effectSummary: '10 pellets, blazing fast reload, guaranteed incendiary burn on crits.',
    pelletsOverride: 10,
    dmgMult: 1.25,
    rpmMult: 1.12,
    reloadMult: 0.72,
    critAdd: 0.08,
    guaranteedCritDot: true,
    magOverride: 2,
  },
  {
    id: 'unkempt_harold',
    name: 'Unkempt Harold',
    source: 'boss',
    sourceLabel: 'Foreman Kragg (Dedicated)',
    manufacturer: 'torgue',
    type: 'pistol',
    element: 'kinetic',
    redText: 'Did I fire six shots, or only five? Three? Seven?',
    effectSummary: 'Fires 5 gyrojet pellets per trigger pull for massive sticky chains.',
    pelletsOverride: 5,
    dmgMult: 0.78,
    rpmMult: 1.0,
    reloadMult: 0.95,
    critAdd: 0.02,
    stickyBaseRatio: 0.62,
  },
  {
    id: 'plasma_coil',
    name: 'Plasma Coil',
    source: 'boss',
    sourceLabel: 'Foreman Kragg (Dedicated)',
    manufacturer: 'maliwan',
    type: 'smg',
    element: 'shock',
    dualElement: 'corrosive',
    redText: 'Do not stare into the discharge cone.',
    effectSummary: 'Dual Shock + Corrosive bolts shred Shields & Armor simultaneously.',
    dmgMult: 1.32,
    rpmMult: 1.16,
    reloadMult: 0.92,
    critAdd: 0.04,
    magOverride: 32,
  },
  {
    id: 'the_monarch',
    name: 'The Monarch',
    source: 'world',
    sourceLabel: 'World Drop (Scarce)',
    manufacturer: 'vladof',
    type: 'smg',
    element: 'kinetic',
    redText: 'The deadly sting of the monarch.',
    effectSummary: 'Fires 4-pellet barrages with +50% max spin-up fire rate.',
    pelletsOverride: 4,
    dmgMult: 0.62,
    rpmMult: 1.1,
    reloadMult: 1.0,
    critAdd: 0.05,
    spinUpMaxBonus: 0.5,
  },
  {
    id: 'the_butcher',
    name: 'The Butcher',
    source: 'world',
    sourceLabel: 'World Drop (Scarce)',
    manufacturer: 'vladof',
    type: 'shotgun',
    element: 'incendiary',
    redText: 'Fresh meat.',
    effectSummary: '55% chance per shot to refund ammo to the magazine—fires forever.',
    dmgMult: 1.05,
    rpmMult: 1.48,
    reloadMult: 0.85,
    critAdd: 0.03,
    magOverride: 10,
    refundMagChance: 0.55,
  },
  {
    id: 'maggie',
    name: 'Maggie',
    source: 'world',
    sourceLabel: 'World Drop (Scarce)',
    manufacturer: 'jakobs',
    type: 'pistol',
    element: 'kinetic',
    redText: "Monty's wife don't take no guff.",
    effectSummary: '6-pellet Jakobs revolver; every crit pellet triggers a ricochet.',
    pelletsOverride: 6,
    dmgMult: 0.44,
    rpmMult: 1.25,
    reloadMult: 0.85,
    critAdd: 0.1,
  },
  {
    id: 'storm_front',
    name: 'Storm Front',
    source: 'world',
    sourceLabel: 'World Drop (Scarce)',
    manufacturer: 'maliwan',
    type: 'pistol',
    element: 'shock',
    redText: 'Sometimes lightning DOES strike twice.',
    effectSummary: 'Every 3rd shot triggers a high-voltage Shock arc (+120% dmg).',
    dmgMult: 1.18,
    rpmMult: 1.15,
    reloadMult: 0.9,
    critAdd: 0.05,
    arcEveryN: 3,
    arcMult: 1.2,
  },
  {
    id: 'flakker',
    name: 'Flakker',
    source: 'world',
    sourceLabel: 'World Drop (Scarce)',
    manufacturer: 'torgue',
    type: 'shotgun',
    element: 'corrosive',
    redText: 'Flak the world.',
    effectSummary: 'Airburst rounds hit Armor & Flesh with bonus corrosive blasts.',
    pelletsOverride: 3,
    dmgMult: 1.18,
    rpmMult: 0.95,
    reloadMult: 0.82,
    critAdd: 0.0,
    airburstArmorMult: 1.45,
  },
];

export const LEGENDARY_BY_ID = Object.fromEntries(LEGENDARY_SPECS.map((spec) => [spec.id, spec]));

export const SHIELD_ARCHETYPES = {
  standard: {
    id: 'standard',
    label: 'Standard',
    capMult: 1.0,
    rateMult: 1.0,
    delayMult: 1.0,
    effect: 'Balanced capacity and recharge.',
  },
  nova: {
    id: 'nova',
    label: 'Nova',
    capMult: 0.92,
    rateMult: 0.95,
    delayMult: 1.05,
    effect: 'Unleashes an elemental Nova blast when broken.',
  },
  amp: {
    id: 'amp',
    label: 'Amp',
    capMult: 0.85,
    rateMult: 1.1,
    delayMult: 0.92,
    ampBonus: 0.35,
    effect: '+35% weapon damage while shield is full.',
  },
  turtle: {
    id: 'turtle',
    label: 'Turtle',
    capMult: 1.55,
    rateMult: 0.9,
    delayMult: 1.15,
    effect: '+55% max shield capacity for safer AFK runs.',
  },
};

export const SHIELD_ARCHETYPE_ORDER = ['standard', 'nova', 'amp', 'turtle'];

// Act 1 Zones (fixed-tier campaign per DDR-008)
export const ZONES = [
  {
    id: 'dustbowl',
    name: 'Dustbowl Outskirts',
    tier: 1,
    levelRange: [1, 4],
    levelLabel: 'Lv 1–4',
    summary: 'Flesh-only scavengers. Calm opening zone.',
    unlockText: 'Available immediately',
    layersLabel: ['flesh'],
    isBossZone: false,
    dropChance: 0.56,
    enemies: [
      { id: 'skag_pup', name: 'Skag Pup', level: 1, shield: 0, armor: 0, flesh: 65, atk: 5, atkIntervalSec: 2.0, xp: 24, cash: 16, catalystChance: 0.14 },
      { id: 'bandit_psycho', name: 'Bandit Psycho', level: 2, shield: 0, armor: 0, flesh: 98, atk: 8, atkIntervalSec: 2.1, xp: 36, cash: 24, catalystChance: 0.16 },
      { id: 'dust_marauder', name: 'Dust Marauder', level: 4, shield: 0, armor: 0, flesh: 145, atk: 12, atkIntervalSec: 2.2, xp: 52, cash: 36, catalystChance: 0.18 },
    ],
  },
  {
    id: 'relay_yard',
    name: 'Static Relay Yard',
    tier: 2,
    levelRange: [5, 9],
    levelLabel: 'Lv 5–9',
    summary: 'Shielded raiders. Unlocks Slot 2 & Auto-Scrapper.',
    unlockReq: { prevZoneId: 'dustbowl', prevKills: 8, orCombatLevel: 3 },
    unlockText: '8 Dustbowl kills or Combat Lv 3',
    layersLabel: ['shield', 'flesh'],
    isBossZone: false,
    dropChance: 0.62,
    enemies: [
      { id: 'relay_skag', name: 'Volt Skag', level: 5, shield: 82, armor: 0, flesh: 125, atk: 11, atkIntervalSec: 2.0, xp: 68, cash: 48, catalystChance: 0.2 },
      { id: 'shield_bandit', name: 'Arc Nomad', level: 7, shield: 125, armor: 0, flesh: 180, atk: 15, atkIntervalSec: 2.1, xp: 88, cash: 65, catalystChance: 0.22 },
      { id: 'relay_warden', name: 'Relay Enforcer', level: 9, shield: 170, armor: 0, flesh: 235, atk: 19, atkIntervalSec: 2.0, xp: 114, cash: 86, catalystChance: 0.24 },
    ],
  },
  {
    id: 'foundry',
    name: 'Ironclad Foundry',
    tier: 3,
    levelRange: [10, 14],
    levelLabel: 'Lv 10–14',
    summary: 'Armored mechs & elites. Unlocks Slot 3 & Auto-Swap.',
    unlockReq: { prevZoneId: 'relay_yard', prevKills: 12, orCombatLevel: 6 },
    unlockText: '12 Relay kills or Combat Lv 6',
    layersLabel: ['shield', 'armor', 'flesh'],
    isBossZone: false,
    dropChance: 0.68,
    enemies: [
      { id: 'loader_bot', name: 'Scrap Loader', level: 10, shield: 0, armor: 245, flesh: 165, atk: 19, atkIntervalSec: 2.1, xp: 138, cash: 108, catalystChance: 0.26 },
      { id: 'foundry_brute', name: 'Slag Brute', level: 12, shield: 110, armor: 320, flesh: 230, atk: 24, atkIntervalSec: 2.2, xp: 172, cash: 138, catalystChance: 0.28 },
      { id: 'heavy_mech', name: 'Foundry Strider', level: 14, shield: 160, armor: 410, flesh: 280, atk: 29, atkIntervalSec: 2.0, xp: 215, cash: 176, catalystChance: 0.3 },
    ],
  },
  {
    id: 'kragg_boss',
    name: 'Foreman Kragg',
    tier: 4,
    levelRange: [15, 15],
    levelLabel: 'Lv 15 Boss',
    summary: 'Dedicated boss arena. Drops Hellwalker, Harold, or Plasma Coil.',
    unlockReq: { prevZoneId: 'foundry', prevKills: 12, orCombatLevel: 9 },
    unlockText: '12 Foundry kills or Combat Lv 9',
    layersLabel: ['shield', 'armor', 'flesh'],
    isBossZone: true,
    dropChance: 1.0,
    bossDropCount: 2,
    dedicatedPool: ['hellwalker', 'unkempt_harold', 'plasma_coil'],
    dedicatedChance: 0.1,
    enemies: [
      { id: 'foreman_kragg', name: 'Foreman Kragg, Foundry Warden', level: 15, shield: 640, armor: 920, flesh: 820, atk: 38, atkIntervalSec: 1.9, xp: 620, cash: 520, catalystChance: 0.72, isBoss: true },
    ],
  },
];

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z]));

export const MAYHEM_TIERS = [
  { level: 0, label: 'M0 (Standard)', hpMult: 1.0, dmgMult: 1.0, xpMult: 1.0, cashMult: 1.0, lootBonus: 0, dedicatedBonus: 0, worldLegMult: 1.0 },
  { level: 1, label: 'Mayhem 1', hpMult: 1.8, dmgMult: 1.35, xpMult: 1.6, cashMult: 1.7, lootBonus: 0.15, dedicatedBonus: 0.04, worldLegMult: 1.35 },
  { level: 2, label: 'Mayhem 2', hpMult: 3.1, dmgMult: 1.75, xpMult: 2.4, cashMult: 2.6, lootBonus: 0.3, dedicatedBonus: 0.08, worldLegMult: 1.8 },
  { level: 3, label: 'Mayhem 3', hpMult: 5.0, dmgMult: 2.25, xpMult: 3.5, cashMult: 4.0, lootBonus: 0.45, dedicatedBonus: 0.12, worldLegMult: 2.4 },
];

// Scavenging Nodes (DDR-004: sole source of raw Alloys)
export const SCAVENGING_NODES = [
  {
    id: 'rust_pile',
    name: 'Wreckage Scrap Pile',
    levelReq: 1,
    intervalSec: 2.6,
    xp: 22,
    output: 'scrapAlloy',
    outputLabel: 'Scrap Alloy',
    outputQty: 2,
    cashBonus: 6,
  },
  {
    id: 'convoy_hull',
    name: 'Armored Convoy Hull',
    levelReq: 5,
    intervalSec: 3.2,
    xp: 48,
    output: 'hardenedAlloy',
    outputLabel: 'Hardened Alloy',
    outputQty: 2,
    cashBonus: 14,
  },
  {
    id: 'vault_debris',
    name: 'Pre-War Vault Relay',
    levelReq: 10,
    intervalSec: 3.8,
    xp: 92,
    output: 'eridianAlloy',
    outputLabel: 'Eridian Alloy',
    outputQty: 1,
    cashBonus: 28,
  },
];

export const SCAVENGING_NODE_BY_ID = Object.fromEntries(SCAVENGING_NODES.map((n) => [n.id, n]));

export const MASTERY_POOL_CHECKPOINTS = [
  { pct: 0.1, label: '10%', bonus: '+5% Scavenging XP' },
  { pct: 0.25, label: '25%', bonus: '-8% Node Interval' },
  { pct: 0.5, label: '50%', bonus: '+15% Double Alloy Chance' },
  { pct: 0.95, label: '95%', bonus: '+25% Alloy Yield' },
];

// Gunsmithing Base Frame Forging recipes
export const FORGE_RECIPES = [
  { id: 'forge_pistol', name: 'Forged Pistol Frame', type: 'pistol', levelReq: 1, xp: 40, alloy: 'scrapAlloy', qty: 6, parts: 3, guaranteedMinRarity: 'uncommon' },
  { id: 'forge_smg', name: 'Forged SMG Frame', type: 'smg', levelReq: 3, xp: 68, alloy: 'scrapAlloy', qty: 10, parts: 5, guaranteedMinRarity: 'uncommon' },
  { id: 'forge_shotgun', name: 'Forged Shotgun Frame', type: 'shotgun', levelReq: 6, xp: 105, alloy: 'hardenedAlloy', qty: 8, parts: 8, guaranteedMinRarity: 'rare' },
  { id: 'forge_masterwork', name: 'Masterwork Frame', type: 'random', levelReq: 10, xp: 185, alloy: 'eridianAlloy', qty: 6, parts: 18, guaranteedMinRarity: 'epic' },
];

// Chem-Lab Rep Kit Permanent Upgrades (DDR-003: Cooldown + Charge, no overnight starvation)
export const REP_KIT_TIERS = [
  { tier: 1, name: 'Field Patch Kit', healPct: 0.4, cooldownSec: 12.0, maxCharges: 2, bonusDr: 0, costBio: 0, costCash: 0, xp: 0 },
  { tier: 2, name: 'Trauma Injector', healPct: 0.48, cooldownSec: 10.5, maxCharges: 2, bonusDr: 0.05, costBio: 4, costCash: 180, xp: 65 },
  { tier: 3, name: 'Hyper-Med Rep Kit', healPct: 0.55, cooldownSec: 9.0, maxCharges: 3, bonusDr: 0.08, costBio: 10, costCash: 650, xp: 120 },
  { tier: 4, name: 'Siren-Grade Stabilizer', healPct: 0.62, cooldownSec: 7.5, maxCharges: 3, bonusDr: 0.12, costBio: 22, costCash: 1800, xp: 200 },
  { tier: 5, name: 'Vault Phoenix Rep Kit', healPct: 0.72, cooldownSec: 6.0, maxCharges: 4, bonusDr: 0.16, costBio: 42, costCash: 4200, xp: 340 },
];

// Optional Boss Stims (finite burst consumables, never required for normal AFK farming)
export const STIMS = [
  {
    id: 'adrenaline',
    name: 'Overdrive Adrenaline',
    effect: '+30% Fire Rate & +20% Crit Dmg for 60s',
    durationSec: 60,
    costBio: 3,
    costCash: 120,
    xp: 45,
    rpmMult: 1.3,
    critDmgAdd: 0.2,
    drAdd: 0,
  },
  {
    id: 'aegis',
    name: 'Aegis Serum',
    effect: '+25% Damage Reduction & +50% Shield Recharge for 60s',
    durationSec: 60,
    costBio: 4,
    costCash: 160,
    xp: 55,
    rpmMult: 1.0,
    critDmgAdd: 0,
    drAdd: 0.25,
    shieldRegenMult: 1.5,
  },
];

export const STIM_BY_ID = Object.fromEntries(STIMS.map((s) => [s.id, s]));

export const ACTION_SKILL = {
  id: 'overclock_volley',
  name: 'Overclock Volley',
  cooldownSec: 25,
  durationSec: 5,
  rpmMult: 1.45,
  dmgMult: 1.25,
  description: '+45% Fire Rate & +25% Damage for 5s (25s CD).',
};

export const FFYL_CONFIG = {
  cooldownSec: 60,
  durationSec: 6,
  rpmMult: 1.5,
  secondWindHpPct: 0.45,
  secondWindShieldPct: 0.5,
};

export const BIO_VAT_CONFIG = {
  growSec: 30,
  sporeOutputQty: 3,
  ambientOutputQty: 1,
  xpPerHarvest: 28,
};

export const AUTO_SWAP_OPTIONS = [
  { id: 'auto_layer', label: 'Auto-Match Active Layer' },
  { id: 'custom', label: 'Custom Slot Per Layer' },
  { id: 'manual', label: 'Locked to Active Slot' },
];

export const MATERIAL_LABELS = {
  scrapAlloy: 'Scrap Alloy',
  hardenedAlloy: 'Hardened Alloy',
  eridianAlloy: 'Eridian Alloy',
  salvageLeads: 'Salvage Leads',
  alienSpores: 'Alien Spores',
  bioReagents: 'Bio-Reagents',
  salvageParts: 'Salvage Parts',
};

export function xpForLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(80 * Math.pow(level - 1, 1.85) + 120 * (level - 1));
}

export function levelFromXp(xp) {
  const safeXp = Number.isFinite(xp) && xp > 0 ? xp : 0;
  let lv = 1;
  while (lv < MAX_SKILL_LEVEL && safeXp >= xpForLevel(lv + 1)) {
    lv += 1;
  }
  return lv;
}

export function getMasteryPoolPct(state) {
  const maxPool = SCAVENGING_NODES.length * 100 * 100;
  const val = Number.isFinite(state.skills.scavenging.masteryPool) ? state.skills.scavenging.masteryPool : 0;
  return Math.max(0, Math.min(1, val / maxPool));
}

export function getMasteryPoolBonus(state) {
  const pct = getMasteryPoolPct(state);
  return {
    xpMult: pct >= 0.1 ? 1.05 : 1.0,
    intervalMult: pct >= 0.25 ? 0.92 : 1.0,
    doubleChance: pct >= 0.5 ? 0.15 : 0.0,
    yieldMult: pct >= 0.95 ? 1.25 : 1.0,
    pct,
  };
}
