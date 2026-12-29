// Initial state factory, player action dispatchers, save/load, and clamped offline simulation.

import { SIM_CONFIG, TICKET_BY_ID } from '../data/config.js';
import { SPECIES_BY_ID, RARITY_BY_ID, MUTATION_BY_ID } from '../data/slimes.js';
import { BIOME_BY_ID } from '../data/biomes.js';
import { HABITATS, HABITAT_BY_ID } from '../data/habitats.js';
import { DUTIES, dutyLevelFromXp } from '../data/duties.js';
import { PATRON_BY_ID } from '../data/patrons.js';
import { createSlimeRecord, synthesizeSlimes } from './generator.js';
import {
  addFeed,
  getCodexBonuses,
  matchesCommission,
  registerCodexDiscovery,
  stepParkTick,
} from './park.js';

export function createInitialState(seed = SIM_CONFIG.defaultSeed) {
  const enclosures = {};
  for (const hab of HABITATS) {
    enclosures[hab.id] = {
      unlocked: hab.unlockedByDefault,
      fenceLevel: 1,
      capacity: hab.baseSlots,
    };
  }

  const state = {
    version: 1,
    rngState: seed | 0,
    nextSlimeId: 1,
    paused: false,
    gold: SIM_CONFIG.starterGold,
    renown: 0,
    snacks: SIM_CONFIG.starterSnacks,
    snackBuffHours: 0,
    activeFocus: 'expedition',
    focusProgressSec: 0,
    activeBiomeId: 'sunlit_glade',
    ticketTierId: 'fair',
    autoRehomeMaxRank: -1, // -1 = Off, 0 = Common, 1 = Uncommon
    parkHourProgressSec: 0,
    duties: {
      expedition: { xp: 0 },
      care: { xp: 0 },
      research: { xp: 0 },
    },
    enclosures,
    slimes: [],
    synthSlotA: null,
    synthSlotB: null,
    synthUseSnack: false,
    codex: {},
    completedCommissions: {},
    lastVisitorBubble: '"Welcome to Oozepark! The slimes look so happy today."',
    stats: {
      parkHours: 0,
      totalCaptured: 0,
      totalBred: 0,
      totalRehomed: 0,
      totalGoldEarned: 0,
      totalVisitors: 0,
    },
    feed: [],
    lastSavedAt: Date.now(),
  };

  // Seed 3 charming starter slimes so Enclosures & Synthesis are immediately playable
  const starter1 = createSlimeRecord(state, {
    name: 'Clover',
    speciesId: 'moss',
    gelId: 'honey',
    coreId: 'flower',
    temperamentId: 'docile',
    rarityId: 'uncommon',
    enclosureId: 'meadow',
    lineage: 'Sanctuary Founder',
  });
  const starter2 = createSlimeRecord(state, {
    name: 'Pip',
    speciesId: 'dewdrop',
    gelId: 'pudding',
    coreId: 'bubble',
    temperamentId: 'showoff',
    rarityId: 'common',
    enclosureId: 'tidepool',
    lineage: 'Sanctuary Founder',
  });
  const starter3 = createSlimeRecord(state, {
    name: 'Bramble',
    speciesId: 'pebble',
    gelId: 'crystal',
    coreId: 'spark',
    temperamentId: 'shy',
    rarityId: 'common',
    enclosureId: 'meadow',
    lineage: 'Sanctuary Founder',
  });

  state.slimes.push(starter1, starter2, starter3);
  state.codex.moss = { discoveredAtHour: 0 };
  state.codex.dewdrop = { discoveredAtHour: 0 };
  state.codex.pebble = { discoveredAtHour: 0 };
  addFeed(state, 'codex', 'Oozepark gates opened! Clover, Pip, and Bramble are settling in.');

  return state;
}

export function setActiveFocus(state, dutyId) {
  if (!DUTIES[dutyId] || state.activeFocus === dutyId) return false;
  state.activeFocus = dutyId;
  state.focusProgressSec = 0;
  return true;
}

export function setActiveBiome(state, biomeId) {
  const biome = BIOME_BY_ID[biomeId];
  if (!biome) return false;
  const expLv = dutyLevelFromXp(state.duties.expedition.xp);
  if (state.renown < biome.reqRenown || expLv < biome.reqExpLv) return false;
  state.activeBiomeId = biomeId;
  return true;
}

export function setTicketTier(state, tierId) {
  if (!TICKET_BY_ID[tierId]) return false;
  state.ticketTierId = tierId;
  return true;
}

export function setAutoRehomeRank(state, rank) {
  const n = Number(rank);
  if (![-1, 0, 1].includes(n)) return false;
  state.autoRehomeMaxRank = n;
  return true;
}

export function assignSlimeToEnclosure(state, slimeId, habitatId) {
  const slime = state.slimes.find((s) => s.id === slimeId);
  if (!slime) return { ok: false, reason: 'Slime not found' };

  if (!habitatId) {
    slime.enclosureId = null;
    slime.escaped = false;
    return { ok: true };
  }

  const enc = state.enclosures[habitatId];
  if (!enc || !enc.unlocked) return { ok: false, reason: 'Enclosure locked' };
  const currentCount = state.slimes.filter((s) => s.enclosureId === habitatId && s.id !== slimeId).length;
  if (currentCount >= enc.capacity) return { ok: false, reason: 'Enclosure full' };

  slime.enclosureId = habitatId;
  slime.escaped = false;
  return { ok: true };
}

export function recallEscapedSlime(state, slimeId) {
  const slime = state.slimes.find((s) => s.id === slimeId);
  if (!slime || !slime.escaped) return false;
  slime.escaped = false;
  addFeed(state, 'info', `Gently coaxed ${slime.name} back from the snack bar.`);
  return true;
}

export function toggleFavoriteSlime(state, slimeId) {
  const slime = state.slimes.find((s) => s.id === slimeId);
  if (!slime) return false;
  slime.favorite = !slime.favorite;
  if (slime.favorite) {
    if (state.synthSlotA === slimeId) state.synthSlotA = null;
    if (state.synthSlotB === slimeId) state.synthSlotB = null;
  }
  return true;
}

export function nameSlimeStrain(state, slimeId, newName) {
  const slime = state.slimes.find((s) => s.id === slimeId);
  const cleaned = String(newName || '').trim().slice(0, 22);
  if (!slime || !cleaned) return false;

  const firstTimeMark = !slime.customNamed && (slime.generation >= 2 || (RARITY_BY_ID[slime.rarityId]?.rank || 0) >= 2);
  slime.name = cleaned;
  slime.customNamed = true;
  if (firstTimeMark) {
    state.renown += SIM_CONFIG.strainNamingRenown;
    addFeed(state, 'rare', `Stamped Breeder's Mark on "${cleaned}"! (+${SIM_CONFIG.strainNamingRenown} Renown · +12% Appeal)`);
  }
  return true;
}

export function rehomeSlime(state, slimeId) {
  const idx = state.slimes.findIndex((s) => s.id === slimeId);
  if (idx === -1) return { ok: false, reason: 'Slime not found' };
  const slime = state.slimes[idx];
  if (slime.favorite) return { ok: false, reason: 'Unlock favorite before rehoming' };

  const rar = RARITY_BY_ID[slime.rarityId];
  const gold = Math.round((rar?.rehomeGold || 12) * (1 + (slime.generation - 1) * 0.35));
  state.slimes.splice(idx, 1);
  if (state.synthSlotA === slimeId) state.synthSlotA = null;
  if (state.synthSlotB === slimeId) state.synthSlotB = null;
  state.gold += gold;
  state.stats.totalRehomed += 1;
  addFeed(state, 'info', `Rehomed ${slime.name} to a cozy home (+$${gold}).`);
  return { ok: true, gold };
}

export function setSynthSlot(state, slot, slimeId) {
  if (slimeId) {
    const s = state.slimes.find((x) => x.id === slimeId);
    if (!s || s.favorite) return false;
  }
  if (slot === 'A') {
    state.synthSlotA = slimeId || null;
    if (state.synthSlotB && state.synthSlotB === slimeId) state.synthSlotB = null;
  } else {
    state.synthSlotB = slimeId || null;
    if (state.synthSlotA && state.synthSlotA === slimeId) state.synthSlotA = null;
  }
  return true;
}

export function toggleSynthSnack(state) {
  state.synthUseSnack = !state.synthUseSnack;
  return state.synthUseSnack;
}

export function performSynthesis(state) {
  const parentA = state.slimes.find((s) => s.id === state.synthSlotA);
  const parentB = state.slimes.find((s) => s.id === state.synthSlotB);
  if (!parentA || !parentB || parentA.id === parentB.id) {
    return { ok: false, reason: 'Select 2 different slimes' };
  }
  if (parentA.favorite || parentB.favorite) {
    return { ok: false, reason: 'Favorited slimes are protected from fusion' };
  }

  const useSnack = state.synthUseSnack && state.snacks > 0;
  if (useSnack) state.snacks -= 1;

  const researchLv = dutyLevelFromXp(state.duties.research.xp);
  const offspring = synthesizeSlimes(state, parentA, parentB, researchLv, useSnack);

  // Place offspring into Parent A's enclosure if Parent A was exhibited
  offspring.enclosureId = parentA.enclosureId || parentB.enclosureId || null;

  // Remove the 2 fused parents (DQM generational fusion) and insert offspring
  state.slimes = state.slimes.filter((s) => s.id !== parentA.id && s.id !== parentB.id);
  state.slimes.push(offspring);
  state.synthSlotA = null;
  state.synthSlotB = null;
  state.stats.totalBred += 1;
  state.duties.research.xp += 18;

  const isNewSpecies = registerCodexDiscovery(state, offspring.speciesId, false);
  const sp = SPECIES_BY_ID[offspring.speciesId];
  const rar = RARITY_BY_ID[offspring.rarityId];
  const mutTag = offspring.mutationId ? ` · ✨ ${MUTATION_BY_ID[offspring.mutationId].name}` : '';
  addFeed(
    state,
    isNewSpecies || rar.rank >= 2 ? 'rare' : 'codex',
    `Synthesized Gen ${offspring.generation} ${offspring.name} (${rar.name} ${sp.name}${mutTag}) from ${parentA.name} × ${parentB.name}!`,
  );

  return { ok: true, offspring, isNewSpecies };
}

export function feedParkSnacks(state) {
  if (state.snacks <= 0) return false;
  state.snacks -= 1;
  state.snackBuffHours += 6; // 60s of +25% Park Appeal
  addFeed(state, 'info', 'Served warm Slime Snacks across all enclosures! (+25% Appeal for 6 Park Hours)');
  return true;
}

export function unlockEnclosure(state, habitatId) {
  const def = HABITAT_BY_ID[habitatId];
  const enc = state.enclosures[habitatId];
  if (!def || !enc || enc.unlocked) return { ok: false, reason: 'Already unlocked' };
  if (state.renown < def.reqRenown) return { ok: false, reason: `Requires ${def.reqRenown} Renown` };
  if (state.gold < def.unlockCost) return { ok: false, reason: 'Not enough gold' };

  state.gold -= def.unlockCost;
  enc.unlocked = true;
  addFeed(state, 'codex', `Opened new enclosure: ${def.name}!`);
  return { ok: true };
}

export function upgradeEnclosureFence(state, habitatId) {
  const def = HABITAT_BY_ID[habitatId];
  const enc = state.enclosures[habitatId];
  if (!def || !enc || !enc.unlocked || enc.fenceLevel >= 3) return { ok: false };
  const cost = def.fenceUpgradeCosts[enc.fenceLevel];
  if (state.gold < cost) return { ok: false, reason: 'Not enough gold' };

  state.gold -= cost;
  enc.fenceLevel += 1;
  for (const s of state.slimes) {
    if (s.enclosureId === habitatId) s.escaped = false;
  }
  addFeed(state, 'info', `Upgraded ${def.name} fence to Lv ${enc.fenceLevel}!`);
  return { ok: true };
}

export function upgradeEnclosureCapacity(state, habitatId) {
  const def = HABITAT_BY_ID[habitatId];
  const enc = state.enclosures[habitatId];
  if (!def || !enc || !enc.unlocked || enc.capacity >= def.maxSlots) return { ok: false };
  if (state.gold < def.slotUpgradeCost) return { ok: false, reason: 'Not enough gold' };

  state.gold -= def.slotUpgradeCost;
  enc.capacity += 1;
  addFeed(state, 'info', `Expanded ${def.name} to ${enc.capacity} slime slots!`);
  return { ok: true };
}

export function fulfillCommission(state, commissionId, slimeId) {
  const comm = PATRON_BY_ID[commissionId];
  if (!comm || state.completedCommissions[commissionId]) return { ok: false, reason: 'Commission unavailable' };
  const idx = state.slimes.findIndex((s) => s.id === slimeId);
  if (idx === -1) return { ok: false, reason: 'Slime not found' };
  const slime = state.slimes[idx];
  if (slime.favorite) return { ok: false, reason: 'Unlock favorite first' };
  if (!matchesCommission(slime, comm)) return { ok: false, reason: 'Slime does not match spec' };

  const codex = getCodexBonuses(state);
  const gold = Math.round(comm.goldReward * codex.commissionGoldMult);
  const renown = Math.round(comm.renownReward * codex.renownMult);

  state.slimes.splice(idx, 1);
  if (state.synthSlotA === slimeId) state.synthSlotA = null;
  if (state.synthSlotB === slimeId) state.synthSlotB = null;

  state.completedCommissions[commissionId] = {
    deliveredName: slime.name,
    deliveredSpecies: slime.speciesId,
    hour: state.stats.parkHours,
  };
  state.gold += gold;
  state.renown += renown;
  state.stats.totalGoldEarned += gold;

  addFeed(state, 'codex', `Fulfilled ${comm.patron}'s commission with ${slime.name}! (+$${gold}, +${renown} Renown)`);
  return { ok: true, gold, renown };
}

export function togglePause(state) {
  state.paused = !state.paused;
  return state.paused;
}

export function simulateOffline(state, rawSeconds) {
  const elapsedSec = Math.max(0, Math.min(SIM_CONFIG.maxOfflineSec, Math.floor(rawSeconds)));
  if (elapsedSec <= 0) return null;

  const wasPaused = state.paused;
  state.paused = false;

  const startGold = state.gold;
  const startRenown = state.renown;
  const startCaptured = state.stats.totalCaptured;
  const startHours = state.stats.parkHours;

  const stepSec = 1; // 1s deterministic steps for fast offline catch-up
  for (let i = 0; i < elapsedSec; i += stepSec) {
    stepParkTick(state, stepSec * 1000, true);
  }

  state.paused = wasPaused;
  return {
    elapsedSec,
    parkHours: state.stats.parkHours - startHours,
    captured: state.stats.totalCaptured - startCaptured,
    goldDelta: state.gold - startGold,
    renownDelta: state.renown - startRenown,
  };
}

export function serializeState(state) {
  state.lastSavedAt = Date.now();
  return JSON.stringify(state);
}

export function deserializeState(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.slimes)) return null;
    return parsed;
  } catch {
    return null;
  }
}
