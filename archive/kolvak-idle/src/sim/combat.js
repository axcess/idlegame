// Fixed-tick deterministic combat engine (1 player vs 1 respawning enemy).
// Zero DOM dependencies; zero Math.random(); all numbers sourced from /src/data/.

import { ELEMENTS, LAYER_ORDER } from '../data/elements.js';
import { MANUFACTURERS } from '../data/manufacturers.js';
import { ENEMY_BY_ID, STARTER_ZONE } from '../data/zones.js';
import { SIM_CONFIG } from '../data/simConfig.js';
import { nextRandom, randomInt } from './prng.js';
import { rollWeaponDrop, processDroppedWeapon } from './loot.js';

export function appendLog(state, text, tone = 'neutral') {
  state.combatLog.unshift({ text, tone, tick: state.tickCount });
  if (state.combatLog.length > SIM_CONFIG.combatLogCap) {
    state.combatLog.length = SIM_CONFIG.combatLogCap;
  }
}

export function spawnEnemy(enemyId) {
  const def = ENEMY_BY_ID[enemyId] || STARTER_ZONE.enemies[0];
  return {
    id: def.id,
    name: def.name,
    tag: def.tag,
    shieldMax: def.layers.shield,
    shield: def.layers.shield,
    armorMax: def.layers.armor,
    armor: def.layers.armor,
    fleshMax: def.layers.flesh,
    flesh: def.layers.flesh,
    attackDamage: def.attackDamage,
    attackIntervalSec: def.attackIntervalSec,
    attackTimerSec: def.attackIntervalSec,
    dots: [],
  };
}

function isEnemyDead(enemy) {
  return enemy.shield <= 0 && enemy.armor <= 0 && enemy.flesh <= 0;
}

export function applyElementalDamage(state, enemy, rawDamage, elementId, weapon, bucket = 'direct', quiet = false) {
  const el = ELEMENTS[elementId] || ELEMENTS.kinetic;
  let remainingRaw = rawDamage;
  let totalDealt = 0;

  for (const layer of LAYER_ORDER) {
    if (remainingRaw <= 0) break;
    const current = enemy[layer];
    if (current <= 0) continue;

    const mult = el.multipliers[layer];
    const effective = remainingRaw * mult;

    if (effective >= current) {
      enemy[layer] = 0;
      totalDealt += current;
      remainingRaw -= current / mult;

      // Syrinx Cascade: Shield/Armor Layer-Break Burst
      const mfr = weapon ? MANUFACTURERS[weapon.manufacturer] : null;
      if (mfr && mfr.layerBreakBurstMult > 0 && (layer === 'shield' || layer === 'armor')) {
        const burstRaw = weapon.damage * mfr.layerBreakBurstMult;
        const burstDealt = applyElementalDamage(state, enemy, burstRaw, elementId, null, 'dot', quiet);
        totalDealt += burstDealt;
        if (!quiet) {
          appendLog(state, `${mfr.gimmickName}: ${layer} shattered (+${Math.round(burstDealt)} burst)`, 'element');
        }
      }
    } else {
      enemy[layer] = current - effective;
      totalDealt += effective;
      remainingRaw = 0;
    }
  }

  if (bucket === 'crit') state.damageBreakdown.crit += totalDealt;
  else if (bucket === 'dot') state.damageBreakdown.dot += totalDealt;
  else state.damageBreakdown.direct += totalDealt;

  return totalDealt;
}

function addDotStack(enemy, elementId, dps, maxStacks) {
  const el = ELEMENTS[elementId];
  if (!el || el.dotDurationSec <= 0 || dps <= 0) return;

  const same = enemy.dots.filter((d) => d.element === elementId);
  if (same.length < maxStacks) {
    enemy.dots.push({
      element: elementId,
      dps,
      remainingSec: el.dotDurationSec,
    });
  } else {
    same.sort((a, b) => a.remainingSec - b.remainingSec);
    same[0].remainingSec = el.dotDurationSec;
    same[0].dps = Math.max(same[0].dps, dps);
  }
}

function handleEnemyDefeated(state, quiet) {
  const c = state.combat;
  const def = ENEMY_BY_ID[c.enemy.id] || STARTER_ZONE.enemies[0];
  const credits = randomInt(state, def.creditsMin, def.creditsMax);

  state.credits += credits;
  state.xp += def.xpReward;
  state.stats.killsTotal += 1;
  state.stats.killsByEnemy[def.id] = (state.stats.killsByEnemy[def.id] || 0) + 1;

  const drop = rollWeaponDrop(state, def);
  if (drop) {
    const outcome = processDroppedWeapon(state, drop);
    if (!quiet && outcome) {
      if (outcome.action === 'sold') {
        appendLog(state, `Auto-sold ${drop.name} (${drop.rarity}) +${outcome.credits} cr`, 'muted');
      } else if (drop.uniqueId) {
        appendLog(state, `UNIQUE DROP: ${drop.name} — "${drop.redText}"`, 'unique');
      } else {
        appendLog(state, `Looted ${drop.name} (${drop.rarity}, ${drop.dps} DPS)`, 'drop');
      }
    }
  }

  c.enemy = null;
  c.respawnTimerSec = SIM_CONFIG.enemyRespawnSec;
}

export function stepCombatTick(state, dtMs = SIM_CONFIG.tickMs, quiet = false) {
  const dtSec = dtMs / 1000;
  state.tickCount += 1;
  state.elapsedSec += dtSec;

  const c = state.combat;
  if (!c.running) return;

  // Player shield recharge
  if (c.shieldDelayTimerSec > 0) {
    c.shieldDelayTimerSec = Math.max(0, c.shieldDelayTimerSec - dtSec);
  } else if (c.playerShield < SIM_CONFIG.player.maxShield) {
    c.playerShield = Math.min(
      SIM_CONFIG.player.maxShield,
      c.playerShield + SIM_CONFIG.player.shieldRechargePerSec * dtSec
    );
  }

  // Waiting for enemy respawn or recovery
  if (!c.enemy) {
    c.respawnTimerSec -= dtSec;
    if (c.respawnTimerSec <= 0) {
      c.enemy = spawnEnemy(c.selectedEnemyId);
      c.respawnTimerSec = 0;
    }
    return;
  }

  const enemy = c.enemy;
  const weapon = state.equippedWeapon;
  const mfr = MANUFACTURERS[weapon.manufacturer];

  // 1. Tick active DoTs (continues through reload!)
  if (enemy.dots.length > 0) {
    for (let i = enemy.dots.length - 1; i >= 0; i -= 1) {
      const dot = enemy.dots[i];
      dot.remainingSec -= dtSec;
      applyElementalDamage(state, enemy, dot.dps * dtSec, dot.element, weapon, 'dot', quiet);
      if (dot.remainingSec <= 0) enemy.dots.splice(i, 1);
    }
    if (isEnemyDead(enemy)) {
      handleEnemyDefeated(state, quiet);
      return;
    }
  }

  // 2. Player fire / reload cadence
  if (c.reloadRemainingSec > 0) {
    c.reloadRemainingSec = Math.max(0, c.reloadRemainingSec - dtSec);
    if (c.reloadRemainingSec <= 0) {
      c.magAmmo = weapon.magSize;
      c.reloadShaveBankSec = 0;
    }
  } else {
    c.fireCooldownSec -= dtSec;
    if (c.fireCooldownSec <= 0) {
      c.fireCooldownSec = 1 / weapon.fireRate;
      const isFirstRound = c.magAmmo === weapon.magSize;
      c.shotCounter += 1;

      for (let p = 0; p < weapon.pellets; p += 1) {
        const guaranteedCrit = isFirstRound && weapon.special?.firstShotGuaranteedCrit;
        const isCrit = guaranteedCrit || nextRandom(state) < weapon.critChance;
        const elementId = weapon.dualElement && (c.shotCounter + p) % 2 === 1
          ? weapon.dualElement
          : weapon.element;

        const raw = weapon.damage * (isCrit ? weapon.critMultiplier : 1);
        const dealt = applyElementalDamage(state, enemy, raw, elementId, weapon, isCrit ? 'crit' : 'direct', quiet);

        // Valkor Deadeye: Crits shave time off the next reload
        if (isCrit && mfr.deadeyeReloadShaveSec > 0) {
          const shave = mfr.deadeyeReloadShaveSec * (isFirstRound && weapon.special?.firstShotDoubleShave ? 2 : 1);
          const cap = weapon.reloadSec * mfr.maxReloadShaveRatio;
          c.reloadShaveBankSec = Math.min(cap, c.reloadShaveBankSec + shave);
          if (!quiet && p === 0) {
            appendLog(state, `CRIT ${Math.round(dealt)} (${mfr.gimmickName} -${shave.toFixed(2)}s reload)`, 'crit');
          }
        }

        // Elemental DoT proc (Syrinx stacks up to 3x)
        const elDef = ELEMENTS[elementId];
        const forceDot = isCrit && weapon.special?.critGuaranteedDot;
        if (elDef && elDef.dotRatio > 0 && (forceDot || nextRandom(state) < weapon.procChance)) {
          const dotDps = weapon.damage * elDef.dotRatio * weapon.dotDamageMult;
          addDotStack(enemy, elementId, dotDps, weapon.maxDotStacks);
        }
      }

      c.magAmmo = Math.max(0, c.magAmmo - 1);

      if (isEnemyDead(enemy)) {
        handleEnemyDefeated(state, quiet);
        return;
      }

      if (c.magAmmo <= 0) {
        const effectiveReload = Math.max(0.35, weapon.reloadSec - c.reloadShaveBankSec);
        c.reloadRemainingSec = effectiveReload;
        c.lastReloadDurationSec = effectiveReload;
      }
    }
  }

  // 3. Enemy attack tick
  enemy.attackTimerSec -= dtSec;
  if (enemy.attackTimerSec <= 0) {
    enemy.attackTimerSec = enemy.attackIntervalSec;
    c.shieldDelayTimerSec = SIM_CONFIG.player.shieldRechargeDelaySec;

    let incoming = enemy.attackDamage;
    if (c.playerShield > 0) {
      const absorbed = Math.min(c.playerShield, incoming);
      c.playerShield -= absorbed;
      incoming -= absorbed;
    }
    if (incoming > 0) {
      c.playerHp = Math.max(0, c.playerHp - incoming);
    }

    if (c.playerHp <= 0) {
      // Safe reset (no item loss in Ring 1)
      c.playerHp = SIM_CONFIG.player.maxHp;
      c.playerShield = SIM_CONFIG.player.maxShield;
      c.enemy = null;
      c.respawnTimerSec = SIM_CONFIG.player.defeatRecoverySec;
      state.stats.defeats += 1;
      if (!quiet) appendLog(state, `Overwhelmed by ${enemy.name} — shield recalibrating.`, 'warn');
    }
  }
}
