// Root simulation state, player action dispatchers, save serialization, and clamped offline catch-up.

import { SIM_CONFIG } from '../data/simConfig.js';
import { ENEMY_BY_ID, STARTER_ZONE } from '../data/zones.js';
import { RARITY_ORDER } from '../data/loot.js';
import { normalizeSeed } from './prng.js';
import { buildWeaponFromSpec } from './loot.js';
import { spawnEnemy, stepCombatTick, appendLog } from './combat.js';

export function createInitialState(seed = SIM_CONFIG.defaultSeed) {
  const state = {
    version: SIM_CONFIG.saveVersion,
    rngState: normalizeSeed(seed),
    nextItemSeq: 0,
    lastSavedAt: Date.now(),
    tickCount: 0,
    elapsedSec: 0,
    credits: 0,
    xp: 0,
    equippedWeapon: null,
    inventory: [],
    collectionLog: {},
    lootFilter: {
      autoSellUpTo: 'common', // 'none' | 'common' | 'uncommon' | 'rare' | 'epic'
    },
    combat: {
      running: true,
      selectedEnemyId: STARTER_ZONE.enemies[0].id,
      playerHp: SIM_CONFIG.player.maxHp,
      playerShield: SIM_CONFIG.player.maxShield,
      shieldDelayTimerSec: 0,
      magAmmo: 0,
      fireCooldownSec: 0.2,
      reloadRemainingSec: 0,
      lastReloadDurationSec: 1.6,
      reloadShaveBankSec: 0,
      shotCounter: 0,
      enemy: null,
      respawnTimerSec: 0,
    },
    damageBreakdown: { direct: 0, crit: 0, dot: 0 },
    stats: {
      killsTotal: 0,
      killsByEnemy: {},
      dropsTotal: 0,
      autoSoldCount: 0,
      autoSoldCredits: 0,
      defeats: 0,
    },
    combatLog: [],
    lastOfflineReport: null,
  };

  // Start with a Valkor Kinetic Sidearm equipped and a Syrinx Shock Carbine in the Armory
  // so players can immediately feel both manufacturers and elemental counters in Ring 1.
  const primary = buildWeaponFromSpec(state, SIM_CONFIG.starterWeapon, true);
  const secondary = buildWeaponFromSpec(state, SIM_CONFIG.starterSecondaryWeapon, true);
  state.equippedWeapon = primary;
  state.inventory.push(secondary);
  state.combat.magAmmo = primary.magSize;
  state.combat.lastReloadDurationSec = primary.reloadSec;
  state.combat.enemy = spawnEnemy(state.combat.selectedEnemyId);

  appendLog(state, `Entered ${STARTER_ZONE.name}. Engaged ${state.combat.enemy.name}.`, 'system');
  return state;
}

export function selectEnemy(state, enemyId) {
  if (!ENEMY_BY_ID[enemyId]) return false;
  state.combat.selectedEnemyId = enemyId;
  state.combat.enemy = spawnEnemy(enemyId);
  state.combat.respawnTimerSec = 0;
  state.combat.playerHp = SIM_CONFIG.player.maxHp;
  state.combat.playerShield = SIM_CONFIG.player.maxShield;
  appendLog(state, `Target switched → ${state.combat.enemy.name} (${state.combat.enemy.tag}).`, 'system');
  return true;
}

export function equipWeapon(state, weaponId) {
  const idx = state.inventory.findIndex((w) => w.id === weaponId);
  if (idx < 0) return false;
  const [next] = state.inventory.splice(idx, 1);
  if (state.equippedWeapon) state.inventory.unshift(state.equippedWeapon);
  state.equippedWeapon = next;
  state.combat.magAmmo = next.magSize;
  state.combat.reloadRemainingSec = 0;
  state.combat.lastReloadDurationSec = next.reloadSec;
  state.combat.reloadShaveBankSec = 0;
  state.combat.fireCooldownSec = 0.15;
  appendLog(state, `Equipped ${next.name} (${next.manufacturer.toUpperCase()} · ${next.element.toUpperCase()}).`, 'system');
  return true;
}

export function setAutoSellRarity(state, rarityId) {
  if (rarityId === 'none' || (RARITY_ORDER.includes(rarityId) && rarityId !== 'legendary')) {
    state.lootFilter.autoSellUpTo = rarityId;
    return true;
  }
  return false;
}

export function toggleCombat(state) {
  state.combat.running = !state.combat.running;
  return state.combat.running;
}

export function simulateOfflineTicks(state, rawElapsedSec) {
  const clampedSec = Math.max(0, Math.min(SIM_CONFIG.maxOfflineSec, Math.floor(Number(rawElapsedSec) || 0)));
  if (clampedSec <= 0 || !state.combat.running) return null;

  const ticks = Math.min(
    SIM_CONFIG.maxOfflineTicksPerCall,
    Math.floor((clampedSec * 1000) / SIM_CONFIG.tickMs)
  );

  const beforeKills = state.stats.killsTotal;
  const beforeCredits = state.credits;
  const beforeSold = state.stats.autoSoldCount;
  const beforeInvIds = new Set(state.inventory.map((w) => w.id));

  for (let i = 0; i < ticks; i += 1) {
    stepCombatTick(state, SIM_CONFIG.tickMs, true);
  }

  const newDrops = state.inventory.filter((w) => !beforeInvIds.has(w.id));
  const report = {
    requestedSec: Math.floor(Number(rawElapsedSec) || 0),
    simulatedSec: Math.round((ticks * SIM_CONFIG.tickMs) / 1000),
    kills: state.stats.killsTotal - beforeKills,
    creditsGained: state.credits - beforeCredits,
    autoSold: state.stats.autoSoldCount - beforeSold,
    keptCount: newDrops.length,
    uniqueDrops: newDrops.filter((w) => w.uniqueId).map((w) => w.name),
  };

  state.lastOfflineReport = report;
  appendLog(
    state,
    `Offline catch-up (${Math.round(report.simulatedSec / 60)}m): ${report.kills} kills, +${report.creditsGained} cr, ${report.keptCount} kept.`,
    'system'
  );
  return report;
}

export function serializeState(state, nowMs = Date.now()) {
  state.lastSavedAt = nowMs;
  return JSON.stringify(state);
}

export function deserializeState(json) {
  if (typeof json !== 'string' || !json.trim()) return null;
  try {
    const parsed = JSON.parse(json);
    if (!parsed || parsed.version !== SIM_CONFIG.saveVersion) return null;
    const base = createInitialState(parsed.rngState);
    return {
      ...base,
      ...parsed,
      lootFilter: { ...base.lootFilter, ...(parsed.lootFilter || {}) },
      combat: { ...base.combat, ...(parsed.combat || {}) },
      damageBreakdown: { ...base.damageBreakdown, ...(parsed.damageBreakdown || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };
  } catch {
    return null;
  }
}
