// Wild Expedition biomes for capturing Gen 1 slimes.

export const BIOMES = [
  {
    id: 'sunlit_glade',
    name: 'Sunlit Glade',
    reqRenown: 0,
    reqExpLv: 1,
    cycleBonusSec: 0,
    rareBonus: 0,
    speciesWeights: [
      { id: 'moss', weight: 60 },
      { id: 'dewdrop', weight: 25 },
      { id: 'pebble', weight: 15 },
    ],
    blurb: 'Warm wildflower meadows teeming with gentle Mossback and Dewdrop slimes.',
  },
  {
    id: 'tidal_cove',
    name: 'Tidal Cove',
    reqRenown: 0,
    reqExpLv: 1,
    cycleBonusSec: 2,
    rareBonus: 0.04,
    speciesWeights: [
      { id: 'dewdrop', weight: 60 },
      { id: 'pebble', weight: 25 },
      { id: 'moss', weight: 15 },
    ],
    blurb: 'Breezy coastal rock pools rich in Crystal and Bubble-core Dewdrops.',
  },
  {
    id: 'ember_vents',
    name: 'Ember Vents',
    reqRenown: 20,
    reqExpLv: 3,
    cycleBonusSec: 4,
    rareBonus: 0.09,
    speciesWeights: [
      { id: 'ember', weight: 60 },
      { id: 'pebble', weight: 25 },
      { id: 'dewdrop', weight: 15 },
    ],
    blurb: 'Steaming basalt springs home to fiery Ember slimes and Spark cores.',
  },
  {
    id: 'crystal_grotto',
    name: 'Crystal Grotto',
    reqRenown: 60,
    reqExpLv: 6,
    cycleBonusSec: 6,
    rareBonus: 0.16,
    speciesWeights: [
      { id: 'pebble', weight: 40 },
      { id: 'ember', weight: 30 },
      { id: 'dewdrop', weight: 30 },
    ],
    blurb: 'Luminous amethyst caverns with elevated Rare, Prismatic, and Mythic odds.',
  },
];

export const BIOME_BY_ID = Object.fromEntries(BIOMES.map((b) => [b.id, b]));
