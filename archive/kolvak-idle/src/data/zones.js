// Ring 1 Starter Combat Zone: 1 zone with 2 enemy types (1 Flesh, 1 Shielded).

export const STARTER_ZONE = {
  id: 'red_mesa',
  name: 'Red Mesa Outpost',
  subtitle: 'Ring 1 Starter Sector',
  description: 'Two-target proving ground. Compare Valkor crit bursts against Syrinx elemental counters.',
  enemies: [
    {
      id: 'mesa_hound',
      name: 'Mesa Skulk',
      tag: 'Flesh',
      layers: { shield: 0, armor: 0, flesh: 120 },
      attackDamage: 7,
      attackIntervalSec: 2.2,
      creditsMin: 9,
      creditsMax: 15,
      xpReward: 18,
      dropChance: 0.42,
    },
    {
      id: 'relay_stalker',
      name: 'Relay Stalker',
      tag: 'Shielded',
      layers: { shield: 110, armor: 0, flesh: 95 },
      attackDamage: 10,
      attackIntervalSec: 2.1,
      creditsMin: 16,
      creditsMax: 24,
      xpReward: 30,
      dropChance: 0.56,
    },
  ],
};

export const ENEMY_BY_ID = Object.fromEntries(STARTER_ZONE.enemies.map((e) => [e.id, e]));
