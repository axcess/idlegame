// Core tuning constants for Oozepark Ring 1 MVP.

export const SIM_CONFIG = {
  storageKey: 'oozepark_ring1_save_v1',
  tickMs: 200,
  parkHourSec: 10,          // Visitors pay & enclosures mature every 10s
  maxOfflineSec: 12 * 3600, // Clamp offline catch-up to 12 hours
  starterGold: 180,
  starterSnacks: 4,
  maxNurseryCapacity: 24,
  maxMaturityLevel: 5,
  maturityXpPerParkHour: 12,
  maturityThresholds: [0, 20, 50, 95, 160], // Lv 1..5
  codexDiscoveryRenown: 20,
  strainNamingRenown: 12,
  snackAppealBoost: 0.25,
  snackMutationBoost: 0.14,
  defaultSeed: 20261229,
};

export const TICKET_TIERS = [
  { id: 'bargain', label: 'Bargain', price: 6, demandMult: 1.35, minAppeal: 0, note: 'High turnout, budget tickets' },
  { id: 'fair', label: 'Fair', price: 10, demandMult: 1.0, minAppeal: 40, note: 'Balanced crowds & happy guests' },
  { id: 'premium', label: 'Premium', price: 16, demandMult: 0.78, minAppeal: 160, note: 'Best once hybrids are on display' },
  { id: 'vip', label: 'VIP', price: 24, demandMult: 0.58, minAppeal: 280, note: 'Collectors & renowned sanctuaries' },
];

export const TICKET_BY_ID = Object.fromEntries(TICKET_TIERS.map((t) => [t.id, t]));

export const RENOWN_TIERS = [
  { id: 'local', title: 'Local Keeper', minRenown: 0, visitorBonus: 1.0 },
  { id: 'regional', title: 'Regional Breeder', minRenown: 45, visitorBonus: 1.2 },
  { id: 'royal', title: 'Royal Sanctuarist', minRenown: 120, visitorBonus: 1.45 },
  { id: 'mythic', title: 'Mythic Pedigree Master', minRenown: 240, visitorBonus: 1.75 },
];

export function getRenownTier(renown) {
  let current = RENOWN_TIERS[0];
  for (const tier of RENOWN_TIERS) {
    if (renown >= tier.minRenown) current = tier;
  }
  return current;
}
