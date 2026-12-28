// Procedural weapon generation, Smart Auto-Sell rarity filter, and Collection Log updates.
// Pure simulation module: reads tuning exclusively from /src/data/, uses seeded PRNG.

import { ELEMENTS, ELEMENTAL_POOL } from '../data/elements.js';
import { MANUFACTURERS, MANUFACTURER_ORDER } from '../data/manufacturers.js';
import {
  RARITIES,
  RARITY_ORDER,
  CHASSIS_ORDER,
  WEAPON_CHASSIS,
  ROLL_VARIANCE,
  NAMED_UNIQUES,
  NAMED_UNIQUE_BY_ID,
} from '../data/loot.js';
import { SIM_CONFIG } from '../data/simConfig.js';
import { nextRandom, randomRange, pickOne, pickWeighted } from './prng.js';

function nextItemId(state) {
  state.nextItemSeq = (state.nextItemSeq || 1) + 1;
  return `wpn_${state.nextItemSeq}`;
}

export function computeWeaponDps(weapon) {
  const critFactor = 1 + weapon.critChance * (weapon.critMultiplier - 1);
  const dmgPerShot = weapon.damage * weapon.pellets * critFactor;
  const fireWindow = weapon.magSize / weapon.fireRate;
  const cycleSec = fireWindow + weapon.reloadSec;
  const baseDps = (dmgPerShot * weapon.magSize) / cycleSec;
  const el = ELEMENTS[weapon.element];
  const dotBonus = el && el.dotRatio > 0 ? 1 + weapon.procChance * el.dotRatio * weapon.dotDamageMult * 0.45 : 1;
  return Math.round(baseDps * dotBonus * 10) / 10;
}

export function buildWeaponFromSpec(state, spec, deterministicNeutral = false) {
  const unique = spec.uniqueId ? NAMED_UNIQUE_BY_ID[spec.uniqueId] : null;
  const mfr = MANUFACTURERS[unique?.manufacturer || spec.manufacturer];
  const chassis = WEAPON_CHASSIS[unique?.chassis || spec.chassis];
  const rarity = RARITIES[unique ? 'legendary' : spec.rarity];

  let element = unique?.element || spec.element;
  if (!element) {
    if (mfr.alwaysElemental) {
      element = pickOne(state, ELEMENTAL_POOL);
    } else if (mfr.allowElemental && nextRandom(state) < 0.5) {
      element = pickOne(state, ELEMENTAL_POOL);
    } else {
      element = 'kinetic';
    }
  }

  const dmgRoll = deterministicNeutral ? 1.0 : randomRange(state, ROLL_VARIANCE.damageMin, ROLL_VARIANCE.damageMax);
  const rpmRoll = deterministicNeutral ? 1.0 : randomRange(state, ROLL_VARIANCE.fireRateMin, ROLL_VARIANCE.fireRateMax);

  const damage = Math.round(chassis.baseDamage * rarity.statMult * mfr.damageMult * (unique?.damageMult || 1) * dmgRoll * 10) / 10;
  const fireRate = Math.round(chassis.fireRate * mfr.fireRateMult * (unique?.fireRateMult || 1) * rpmRoll * 100) / 100;
  const magSize = unique?.magOverride || Math.max(2, Math.round(chassis.magSize * mfr.magMult));
  const reloadSec = Math.round(chassis.reloadSec * mfr.reloadMult * 100) / 100;
  const pellets = unique?.pelletsOverride || chassis.pellets;
  const critChance = Math.min(0.85, Math.round((chassis.baseCritChance + mfr.critChanceBonus) * 1000) / 1000);
  const elDef = ELEMENTS[element];
  const procChance = elDef.baseProcChance > 0
    ? Math.min(0.95, Math.round(elDef.baseProcChance * mfr.procChanceMult * 1000) / 1000)
    : 0;

  const name = unique
    ? unique.name
    : spec.name || `${pickOne(state, mfr.prefixes)} ${pickOne(state, chassis.names)}`;

  const weapon = {
    id: nextItemId(state),
    name,
    rarity: rarity.id,
    manufacturer: mfr.id,
    chassis: chassis.id,
    element,
    dualElement: unique?.special?.dualElement || null,
    damage,
    pellets,
    fireRate,
    magSize,
    reloadSec,
    critChance,
    critMultiplier: mfr.critMultiplier,
    procChance,
    dotDamageMult: mfr.dotDamageMult,
    maxDotStacks: mfr.maxDotStacks,
    sellValue: rarity.sellValue,
    uniqueId: unique?.id || null,
    redText: unique?.redText || null,
    specialSummary: unique?.specialSummary || null,
    special: unique?.special || null,
  };

  weapon.dps = computeWeaponDps(weapon);
  return weapon;
}

export function rollWeaponDrop(state, enemyDef) {
  if (nextRandom(state) >= enemyDef.dropChance) return null;

  // Check transparent Collection Log unique odds first
  for (const unique of NAMED_UNIQUES) {
    if (unique.sourceEnemyId && unique.sourceEnemyId !== enemyDef.id) continue;
    if (nextRandom(state) < 1 / unique.dropDenominator) {
      return buildWeaponFromSpec(state, { uniqueId: unique.id });
    }
  }

  const rarityWeights = RARITY_ORDER
    .filter((id) => RARITIES[id].dropWeight > 0)
    .map((id) => ({ value: id, weight: RARITIES[id].dropWeight }));

  const rarity = pickWeighted(state, rarityWeights);
  const manufacturer = pickOne(state, MANUFACTURER_ORDER);
  const chassis = pickOne(state, CHASSIS_ORDER);

  return buildWeaponFromSpec(state, { rarity, manufacturer, chassis });
}

export function shouldAutoSell(state, weapon) {
  // Never auto-sell named Uniques/Legendaries
  if (weapon.rarity === 'legendary' || weapon.uniqueId) return false;
  const maxSellId = state.lootFilter.autoSellUpTo;
  if (!maxSellId || maxSellId === 'none') return false;
  const maxSellIdx = RARITY_ORDER.indexOf(maxSellId);
  const itemIdx = RARITY_ORDER.indexOf(weapon.rarity);
  return itemIdx <= maxSellIdx;
}

export function processDroppedWeapon(state, weapon) {
  if (!weapon) return null;
  state.stats.dropsTotal += 1;

  if (weapon.uniqueId) {
    const prev = state.collectionLog[weapon.uniqueId] || 0;
    state.collectionLog[weapon.uniqueId] = prev + 1;
  }

  if (shouldAutoSell(state, weapon)) {
    state.credits += weapon.sellValue;
    state.stats.autoSoldCount += 1;
    state.stats.autoSoldCredits += weapon.sellValue;
    return { action: 'sold', weapon, credits: weapon.sellValue };
  }

  if (state.inventory.length >= SIM_CONFIG.inventoryCap) {
    // Evict lowest-value non-unique if bag is full, else sell incoming
    let evictIdx = -1;
    let lowestScore = Infinity;
    for (let i = 0; i < state.inventory.length; i += 1) {
      const candidate = state.inventory[i];
      if (candidate.uniqueId) continue;
      const score = RARITY_ORDER.indexOf(candidate.rarity) * 10000 + candidate.dps;
      if (score < lowestScore) {
        lowestScore = score;
        evictIdx = i;
      }
    }
    const incomingScore = RARITY_ORDER.indexOf(weapon.rarity) * 10000 + weapon.dps;
    if (evictIdx >= 0 && (weapon.uniqueId || incomingScore > lowestScore)) {
      const [evicted] = state.inventory.splice(evictIdx, 1);
      state.credits += evicted.sellValue;
      state.stats.autoSoldCount += 1;
      state.stats.autoSoldCredits += evicted.sellValue;
      state.inventory.unshift(weapon);
      return { action: 'kept', weapon, evicted };
    }
    state.credits += weapon.sellValue;
    state.stats.autoSoldCount += 1;
    state.stats.autoSoldCredits += weapon.sellValue;
    return { action: 'sold', weapon, credits: weapon.sellValue, reason: 'bag_full' };
  }

  state.inventory.unshift(weapon);
  return { action: 'kept', weapon };
}
