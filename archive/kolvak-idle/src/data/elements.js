// Elemental definitions and layer multipliers (Fire vs Flesh, Shock vs Shield, Corrosive vs Armor).

export const LAYER_ORDER = ['shield', 'armor', 'flesh'];

export const LAYER_META = {
  shield: { id: 'shield', label: 'Shield', counter: 'shock' },
  armor: { id: 'armor', label: 'Armor', counter: 'corrosive' },
  flesh: { id: 'flesh', label: 'Flesh', counter: 'fire' },
};

export const ELEMENTS = {
  kinetic: {
    id: 'kinetic',
    label: 'Kinetic',
    short: 'KIN',
    multipliers: { shield: 0.9, armor: 0.85, flesh: 1.15 },
    dotRatio: 0,
    dotDurationSec: 0,
    baseProcChance: 0,
  },
  fire: {
    id: 'fire',
    label: 'Fire',
    short: 'FIR',
    multipliers: { shield: 0.75, armor: 0.7, flesh: 2.0 },
    dotRatio: 0.45,
    dotDurationSec: 4.0,
    baseProcChance: 0.25,
  },
  shock: {
    id: 'shock',
    label: 'Shock',
    short: 'SHK',
    multipliers: { shield: 2.25, armor: 0.8, flesh: 0.9 },
    dotRatio: 0.38,
    dotDurationSec: 3.5,
    baseProcChance: 0.25,
  },
  corrosive: {
    id: 'corrosive',
    label: 'Corrosive',
    short: 'COR',
    multipliers: { shield: 0.75, armor: 2.25, flesh: 0.85 },
    dotRatio: 0.42,
    dotDurationSec: 4.5,
    baseProcChance: 0.25,
  },
};

export const ELEMENTAL_POOL = ['fire', 'shock', 'corrosive'];
