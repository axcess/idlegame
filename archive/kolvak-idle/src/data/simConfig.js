// Simulation timing, player defaults, storage key, and safety clamps.

export const SIM_CONFIG = {
  saveVersion: 1,
  storageKey: 'kolvak_idle_ring1_save_v1',
  tickMs: 100,
  defaultSeed: 20261228,
  enemyRespawnSec: 0.8,
  maxOfflineSec: 8 * 3600, // Clamp offline catch-up to prevent tab-wake freeze
  maxOfflineTicksPerCall: 36000, // Safety cap for direct tick simulation (1h @ 100ms)
  inventoryCap: 24,
  combatLogCap: 28,
  player: {
    maxHp: 140,
    maxShield: 60,
    shieldRechargePerSec: 12,
    shieldRechargeDelaySec: 2.8,
    defeatRecoverySec: 1.5,
  },
  starterWeapon: {
    name: 'Frontier Sidearm',
    manufacturer: 'valkor',
    chassis: 'pistol',
    rarity: 'common',
    element: 'kinetic',
  },
  starterSecondaryWeapon: {
    name: 'Phase Sub-Carbine',
    manufacturer: 'syrinx',
    chassis: 'carbine',
    rarity: 'common',
    element: 'shock',
  },
};
