// Pure data definitions for Oozepark modular slimes, behavioral Gel Bodies,
// floating Core Inclusions, Temperaments, Rarity tiers, Red-Text Mutations, and Pedigree Combos.

export const SPECIES = [
  // 4 Wild Base Species
  {
    id: 'dewdrop',
    name: 'Dewdrop Slime',
    shortName: 'Dewdrop',
    tier: 1,
    isHybrid: false,
    preferredHabitats: ['tidepool', 'meadow'],
    baseAppeal: 14,
    palette: { main: '#69c6e8', light: '#c9f1ff', dark: '#2a7fa3', accent: '#ffffff' },
    codexPerk: '+6% Park Ticket Revenue',
    codexEffect: { ticketMult: 0.06 },
    blurb: 'Cool, shimmering tidepool jelly that ripples when visitors wave.',
  },
  {
    id: 'moss',
    name: 'Mossback Slime',
    shortName: 'Mossback',
    tier: 1,
    isHybrid: false,
    preferredHabitats: ['meadow'],
    baseAppeal: 15,
    palette: { main: '#6ec486', light: '#ccf2d6', dark: '#2d7a47', accent: '#f6d56b' },
    codexPerk: '+8% Slime Maturity Speed',
    codexEffect: { maturityMult: 0.08 },
    blurb: 'Gentle sunlit meadow slime with twin sprouts swaying on its crown.',
  },
  {
    id: 'ember',
    name: 'Ember Slime',
    shortName: 'Ember',
    tier: 1,
    isHybrid: false,
    preferredHabitats: ['geothermal'],
    baseAppeal: 18,
    palette: { main: '#f28444', light: '#ffd4ad', dark: '#b34319', accent: '#ffe77a' },
    codexPerk: '+6% Rare+ Roll Chance',
    codexEffect: { rareBonus: 0.06 },
    blurb: 'Cozy hearth-warm slime that crackles softly like campfire embers.',
  },
  {
    id: 'pebble',
    name: 'Pebble Slime',
    shortName: 'Pebble',
    tier: 1,
    isHybrid: false,
    preferredHabitats: ['cavern', 'meadow'],
    baseAppeal: 17,
    palette: { main: '#9b95b8', light: '#dedbf0', dark: '#544e73', accent: '#7ce0d6' },
    codexPerk: '-10% Enclosure Upkeep',
    codexEffect: { upkeepReduction: 0.1 },
    blurb: 'Sturdy mineral slime speckled with pastel quartz flecks.',
  },

  // 4 Discoverable Pedigree Hybrids
  {
    id: 'steamcore',
    name: 'Steamcore Slime',
    shortName: 'Steamcore',
    tier: 2,
    isHybrid: true,
    preferredHabitats: ['geothermal', 'tidepool'],
    baseAppeal: 32,
    palette: { main: '#e59a7a', light: '#fff0e6', dark: '#9e4c36', accent: '#8ee3f5' },
    codexPerk: '+12% Visitor Turnout',
    codexEffect: { visitorMult: 0.12 },
    blurb: 'Emits warm tea-kettle mist clouds that delight chilly morning crowds.',
  },
  {
    id: 'terrarium',
    name: 'Terrarium Slime',
    shortName: 'Terrarium',
    tier: 2,
    isHybrid: true,
    preferredHabitats: ['meadow', 'cavern'],
    baseAppeal: 31,
    palette: { main: '#5bb89a', light: '#d6f7ea', dark: '#276b57', accent: '#f7c96d' },
    codexPerk: '+10% All Enclosure Happiness',
    codexEffect: { happinessBonus: 10 },
    blurb: 'Carries a living miniature moss garden safely inside its clear dome.',
  },
  {
    id: 'magma_glass',
    name: 'Magma Glass Slime',
    shortName: 'Magma Glass',
    tier: 2,
    isHybrid: true,
    preferredHabitats: ['geothermal', 'cavern'],
    baseAppeal: 36,
    palette: { main: '#8a5d9e', light: '#e8d0f2', dark: '#462657', accent: '#ff9e4a' },
    codexPerk: '+15% Patron Commission Renown',
    codexEffect: { renownMult: 0.15 },
    blurb: 'Volcanic obsidian sheen veined with glowing amber ribbons.',
  },
  {
    id: 'lotus_pond',
    name: 'Lotus Pond Slime',
    shortName: 'Lotus Pond',
    tier: 2,
    isHybrid: true,
    preferredHabitats: ['tidepool', 'meadow'],
    baseAppeal: 34,
    palette: { main: '#7cc7b5', light: '#e3faf4', dark: '#2d7a69', accent: '#f598b3' },
    codexPerk: '+12% Patron Commission Gold',
    codexEffect: { commissionGoldMult: 0.12 },
    blurb: 'Crowned with a floating pink blossom that perfumes the whole pen.',
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

// Order-independent Monster Rancher / DQM Pedigree Combos
export const PEDIGREE_COMBOS = [
  { parents: ['ember', 'dewdrop'], result: 'steamcore', hint: 'Warm vapor curls between fire and water...' },
  { parents: ['moss', 'pebble'], result: 'terrarium', hint: 'Tiny roots cling lovingly to mineral stone...' },
  { parents: ['ember', 'pebble'], result: 'magma_glass', hint: 'Intense heat fuses stone into gleaming glass...' },
  { parents: ['dewdrop', 'moss'], result: 'lotus_pond', hint: 'Clear pond ripples awaken a hidden blossom...' },
];

export function findPedigreeCombo(speciesA, speciesB) {
  for (const combo of PEDIGREE_COMBOS) {
    const [a, b] = combo.parents;
    if ((speciesA === a && speciesB === b) || (speciesA === b && speciesB === a)) {
      return combo;
    }
  }
  return null;
}

// Borderlands-style Behavioral Gel Bodies (change how Enclosures play!)
export const GEL_BODIES = [
  {
    id: 'pudding',
    name: 'Pudding Gel',
    short: 'Pudding',
    weight: 34,
    appealMult: 1.0,
    behaviorLabel: 'Souvenir Blobs (+$4 Gift Gold / Park Hr)',
    giftGoldBonus: 4,
  },
  {
    id: 'honey',
    name: 'Honey Gel',
    short: 'Honey',
    weight: 26,
    appealMult: 1.08,
    behaviorLabel: 'Sweet Aura (+25% Appeal & Maturity to pen neighbors)',
    neighborAppealBonus: 0.25,
    neighborMaturityBonus: 0.25,
  },
  {
    id: 'cloud',
    name: 'Cloud Gel',
    short: 'Cloud',
    weight: 22,
    appealMult: 1.05,
    behaviorLabel: 'Feather Float (0 escape risk & calms Bouncy neighbors)',
    calmsNeighbors: true,
  },
  {
    id: 'crystal',
    name: 'Crystal Gel',
    short: 'Crystal',
    weight: 18,
    appealMult: 1.15,
    behaviorLabel: 'Prism Refract (+50% Appeal to Ember / Spark neighbors)',
    refractsLight: true,
  },
];

export const GEL_BY_ID = Object.fromEntries(GEL_BODIES.map((g) => [g.id, g]));

// Visible Floating Core Inclusions
export const CORES = [
  { id: 'bubble', name: 'Bubble Cluster', short: 'Bubble', weight: 32, appealBonus: 2, perk: '+2 Base Appeal' },
  { id: 'flower', name: 'Pressed Flower', short: 'Flower', weight: 26, appealBonus: 4, perk: '+5% Pen Happiness', happinessBonus: 5 },
  { id: 'spark', name: 'Lightning Spark', short: 'Spark', weight: 20, appealBonus: 6, perk: 'Refracts with Crystal Gel (+50%)' },
  { id: 'fossil', name: 'Amber Fossil', short: 'Fossil', weight: 14, appealBonus: 8, perk: '+10% Breeding Mutation Odds', mutationBonus: 0.1 },
  { id: 'crown', name: 'Tiny Crown', short: 'Crown', weight: 8, appealBonus: 14, perk: '+15% Ticket Value', ticketBonus: 0.15 },
];

export const CORE_BY_ID = Object.fromEntries(CORES.map((c) => [c.id, c]));

// DinoPark Tycoon Temperaments
export const TEMPERAMENTS = [
  { id: 'docile', name: 'Docile', weight: 34, appealMult: 1.0, happinessBonus: 10, mutationBonus: 0, escapeRisk: 0, note: '+10% Happiness' },
  { id: 'showoff', name: 'Showoff', weight: 26, appealMult: 1.25, happinessBonus: 0, mutationBonus: 0, escapeRisk: 0, note: '+25% Exhibit Appeal' },
  { id: 'shy', name: 'Shy', weight: 22, appealMult: 0.95, happinessBonus: 5, mutationBonus: 0.15, escapeRisk: 0, note: '+15% Synthesis Mutation' },
  { id: 'bouncy', name: 'Bouncy', weight: 18, appealMult: 1.18, happinessBonus: 0, mutationBonus: 0.05, escapeRisk: 0.16, note: '+18% Appeal; needs Lv 2 Fence or Cloud neighbor' },
];

export const TEMPERAMENT_BY_ID = Object.fromEntries(TEMPERAMENTS.map((t) => [t.id, t]));

// Rarity Tiers
export const RARITIES = [
  { id: 'common', name: 'Common', rank: 0, weight: 54, appealMult: 1.0, rehomeGold: 12, color: '#7a6f64' },
  { id: 'uncommon', name: 'Uncommon', rank: 1, weight: 27, appealMult: 1.22, rehomeGold: 24, color: '#2b7a53' },
  { id: 'rare', name: 'Rare', rank: 2, weight: 13, appealMult: 1.5, rehomeGold: 48, color: '#3b63d6' },
  { id: 'prismatic', name: 'Prismatic', rank: 3, weight: 4.8, appealMult: 1.95, rehomeGold: 95, color: '#9c4cc7' },
  { id: 'mythic', name: 'Mythic', rank: 4, weight: 1.2, appealMult: 2.6, rehomeGold: 180, color: '#d97736' },
];

export const RARITY_BY_ID = Object.fromEntries(RARITIES.map((r) => [r.id, r]));

// Borderlands-style Red-Text Signature Mutations (roll on Rare+ slimes)
export const SIGNATURE_MUTATIONS = [
  {
    id: 'midas_puddle',
    name: 'Puddle of Midas',
    redText: '"Everything it squishes turns slightly shinier."',
    effectLabel: '+$8 bonus coins per Park Hour when Happiness >= 90%',
    minRarityRank: 2,
    midasGold: 8,
  },
  {
    id: 'echo_jelly',
    name: 'Echo Jelly',
    redText: '"Imitation is the squishiest form of flattery."',
    effectLabel: '+35% Appeal if sharing a pen with another slime',
    minRarityRank: 2,
    echoAppealMult: 0.35,
  },
  {
    id: 'starlight_core',
    name: 'Starlight Core',
    redText: '"Glows softly even at high noon."',
    effectLabel: '+20% Synthesis Mutation Odds when used as a parent',
    minRarityRank: 2,
    mutationBonus: 0.2,
  },
  {
    id: 'crowd_magnet',
    name: 'Crowd Magnet',
    redText: '"Wait, did it just wave back at me?!"',
    effectLabel: '+20% Visitor Turnout across the sanctuary',
    minRarityRank: 3,
    visitorBonus: 0.2,
  },
  {
    id: 'royal_jelly',
    name: 'Royal Pedigree',
    redText: '"Born to headline the Grand Pavilion."',
    effectLabel: '+40% Appeal & +25% Maturity gain',
    minRarityRank: 3,
    appealBonus: 0.4,
    maturityBonus: 0.25,
  },
  {
    id: 'rainbow_prism',
    name: 'Prismatic Heart',
    redText: '"Seven habitats in one tiny drop."',
    effectLabel: 'Always 100% happy in ANY habitat',
    minRarityRank: 2,
    anyHabitat: true,
  },
];

export const MUTATION_BY_ID = Object.fromEntries(SIGNATURE_MUTATIONS.map((m) => [m.id, m]));

export const DEFAULT_SLIME_NAMES = [
  'Mochi', 'Puddle', 'Bloop', 'Pip', 'Wisp', 'Nori', 'Cinder', 'Pebblet',
  'Misty', 'Clover', 'Sunny', 'Fizz', 'Lumi', 'Bramble', 'Tide', 'Truffle',
  'Sprout', 'Glimmer', 'Koko', 'Sora', 'Yuzu', 'Pebbles', 'Nectar', 'Plum',
];
