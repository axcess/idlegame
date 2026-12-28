// Entry point: wires localStorage persistence, offline catch-up stub, 100ms tick loop, and UI.

import { SIM_CONFIG } from './data/simConfig.js';
import {
  createInitialState,
  selectEnemy,
  equipWeapon,
  setAutoSellRarity,
  toggleCombat,
  simulateOfflineTicks,
  serializeState,
  deserializeState,
} from './sim/state.js';
import { stepCombatTick } from './sim/combat.js';
import { createUiController } from './ui/render.js';

function loadOrCreateState() {
  try {
    const raw = localStorage.getItem(SIM_CONFIG.storageKey);
    const loaded = deserializeState(raw);
    if (loaded) {
      const elapsedSec = Math.floor((Date.now() - (loaded.lastSavedAt || Date.now())) / 1000);
      const report = elapsedSec >= 30 ? simulateOfflineTicks(loaded, elapsedSec) : null;
      return { state: loaded, initialOfflineReport: report };
    }
  } catch {
    // Fallback to fresh state if storage is unavailable
  }
  return { state: createInitialState(), initialOfflineReport: null };
}

function saveState(state) {
  try {
    localStorage.setItem(SIM_CONFIG.storageKey, serializeState(state));
  } catch {
    // Ignore storage quota errors
  }
}

const booted = loadOrCreateState();
let state = booted.state;

const ui = createUiController(() => state, {
  onSelectEnemy(enemyId) {
    if (selectEnemy(state, enemyId)) {
      saveState(state);
      ui.syncFull();
    }
  },
  onEquipWeapon(weaponId) {
    if (equipWeapon(state, weaponId)) {
      saveState(state);
      ui.syncFull();
    }
  },
  onSetAutoSell(rarityId) {
    if (setAutoSellRarity(state, rarityId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onToggleCombat() {
    toggleCombat(state);
    saveState(state);
    ui.renderLive();
  },
  onSimulateOffline(seconds) {
    const report = simulateOfflineTicks(state, seconds);
    saveState(state);
    ui.syncFull();
    ui.renderOfflineBanner(report);
  },
  onReset() {
    state = createInitialState();
    saveState(state);
    ui.renderOfflineBanner(null);
    ui.syncFull();
  },
});

ui.syncFull();
if (booted.initialOfflineReport) {
  ui.renderOfflineBanner(booted.initialOfflineReport);
}

setInterval(() => {
  stepCombatTick(state, SIM_CONFIG.tickMs, false);
  ui.renderLive();
}, SIM_CONFIG.tickMs);

setInterval(() => saveState(state), 5000);
