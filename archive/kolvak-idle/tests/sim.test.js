import { describe, it, expect } from 'vitest';
import { ELEMENTS } from '../src/data/elements.js';
import { SIM_CONFIG } from '../src/data/simConfig.js';
import {
  createInitialState,
  selectEnemy,
  equipWeapon,
  setAutoSellRarity,
  simulateOfflineTicks,
  serializeState,
  deserializeState,
} from '../src/sim/state.js';
import { stepCombatTick, applyElementalDamage } from '../src/sim/combat.js';
import { buildWeaponFromSpec, processDroppedWeapon } from '../src/sim/loot.js';

describe('Kolvak Idle — Ring 1 Simulation', () => {
  it('runs deterministically with identical seeded PRNG state', () => {
    const a = createInitialState(1337);
    const b = createInitialState(1337);

    for (let i = 0; i < 600; i += 1) {
      stepCombatTick(a, SIM_CONFIG.tickMs, true);
      stepCombatTick(b, SIM_CONFIG.tickMs, true);
    }

    expect(a.stats.killsTotal).toBeGreaterThan(0);
    expect(a.stats.killsTotal).toBe(b.stats.killsTotal);
    expect(a.credits).toBe(b.credits);
    expect(a.rngState).toBe(b.rngState);
    expect(a.inventory.map((w) => w.name)).toEqual(b.inventory.map((w) => w.name));
  });

  it('applies elemental rock-paper-scissors multipliers and overflows Shield -> Armor -> Flesh', () => {
    const state = createInitialState(10);
    const enemy = {
      id: 'dummy',
      name: 'Dummy',
      tag: 'Test',
      shieldMax: 90,
      shield: 90, // Shock 2.25x -> 40 raw breaks shield
      armorMax: 80,
      armor: 80,  // Shock 0.8x -> remaining 60 raw deals 48 -> 32 left
      fleshMax: 100,
      flesh: 100,
      dots: [],
    };

    applyElementalDamage(state, enemy, 100, 'shock', null, 'direct', true);
    expect(enemy.shield).toBe(0);
    expect(enemy.armor).toBeCloseTo(32, 2);
    expect(enemy.flesh).toBe(100);
    expect(ELEMENTS.fire.multipliers.flesh).toBe(2.0);
    expect(ELEMENTS.shock.multipliers.shield).toBe(2.25);
    expect(ELEMENTS.corrosive.multipliers.armor).toBe(2.25);
  });

  it('differentiates Valkor (Deadeye reload shave) vs Syrinx (3-stack DoT + Shield-Break Burst)', () => {
    // Valkor Deadeye test
    const sValk = createInitialState(20);
    const valk = buildWeaponFromSpec(sValk, {
      manufacturer: 'valkor',
      chassis: 'pistol',
      rarity: 'rare',
      element: 'kinetic',
    }, true);
    valk.critChance = 1.0;
    sValk.equippedWeapon = valk;
    sValk.combat.magAmmo = valk.magSize;
    sValk.combat.fireCooldownSec = 0;
    stepCombatTick(sValk, SIM_CONFIG.tickMs, true);
    expect(sValk.combat.reloadShaveBankSec).toBeGreaterThan(0);

    // Syrinx Cascade test (3-stack DoT + Shield-Break Burst)
    const sSyr = createInitialState(21);
    selectEnemy(sSyr, 'relay_stalker');
    const syr = buildWeaponFromSpec(sSyr, {
      manufacturer: 'syrinx',
      chassis: 'carbine',
      rarity: 'rare',
      element: 'shock',
    }, true);
    syr.procChance = 1.0;
    syr.fireRate = 10;
    sSyr.equippedWeapon = syr;
    sSyr.combat.magAmmo = syr.magSize;
    sSyr.combat.fireCooldownSec = 0;
    sSyr.combat.enemy.shieldMax = 500;
    sSyr.combat.enemy.shield = 500;

    for (let i = 0; i < 5; i += 1) stepCombatTick(sSyr, SIM_CONFIG.tickMs, true);
    expect(sSyr.combat.enemy.dots.length).toBe(3);

    // Trigger Shield-Break Burst
    const dotBefore = sSyr.damageBreakdown.dot;
    sSyr.combat.enemy.shield = 1;
    stepCombatTick(sSyr, SIM_CONFIG.tickMs, true);
    expect(sSyr.combat.enemy.shield).toBe(0);
    expect(sSyr.damageBreakdown.dot).toBeGreaterThan(dotBefore);
  });

  it('auto-sells junk by rarity while always keeping Named Uniques and updating Collection Log', () => {
    const state = createInitialState(30);
    setAutoSellRarity(state, 'uncommon');
    const creditsStart = state.credits;

    const uncommon = buildWeaponFromSpec(state, {
      manufacturer: 'valkor',
      chassis: 'pistol',
      rarity: 'uncommon',
    }, true);
    const soldRes = processDroppedWeapon(state, uncommon);
    expect(soldRes.action).toBe('sold');
    expect(state.credits).toBe(creditsStart + uncommon.sellValue);
    expect(state.stats.autoSoldCount).toBe(1);

    const unique = buildWeaponFromSpec(state, { uniqueId: 'iron_verdict' }, true);
    const keepRes = processDroppedWeapon(state, unique);
    expect(keepRes.action).toBe('kept');
    expect(state.collectionLog.iron_verdict).toBe(1);

    // Equip works cleanly
    expect(equipWeapon(state, unique.id)).toBe(true);
    expect(state.equippedWeapon.id).toBe(unique.id);
  });

  it('serializes save data and clamps offline catch-up safely', () => {
    const state = createInitialState(40);
    const report = simulateOfflineTicks(state, 999999);
    expect(report).not.toBeNull();
    expect(report.simulatedSec).toBeLessThanOrEqual(SIM_CONFIG.maxOfflineSec);
    expect(report.kills).toBeGreaterThan(0);

    const json = serializeState(state, 1700000000000);
    expect(json).not.toContain('NaN');
    const restored = deserializeState(json);
    expect(restored).not.toBeNull();
    expect(restored.stats.killsTotal).toBe(state.stats.killsTotal);
    expect(restored.credits).toBe(state.credits);
  });
});
