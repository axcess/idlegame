// Entry point for Oozepark: wires localStorage, clamped offline catch-up, 200ms tick loop, and UI.

import { SIM_CONFIG } from './data/config.js';
import {
  createInitialState,
  setActiveFocus,
  setActiveBiome,
  setTicketTier,
  setAutoRehomeRank,
  assignSlimeToEnclosure,
  recallEscapedSlime,
  toggleFavoriteSlime,
  nameSlimeStrain,
  rehomeSlime,
  setSynthSlot,
  toggleSynthSnack,
  performSynthesis,
  feedParkSnacks,
  unlockEnclosure,
  upgradeEnclosureFence,
  upgradeEnclosureCapacity,
  fulfillCommission,
  togglePause,
  simulateOffline,
  serializeState,
  deserializeState,
} from './sim/state.js';
import { stepParkTick } from './sim/park.js';
import { createUiController } from './ui/render.js';

function loadOrCreate() {
  try {
    const raw = localStorage.getItem(SIM_CONFIG.storageKey);
    const loaded = deserializeState(raw);
    if (loaded) {
      const elapsedSec = Math.floor((Date.now() - (loaded.lastSavedAt || Date.now())) / 1000);
      const summary = elapsedSec >= 20 ? simulateOffline(loaded, elapsedSec) : null;
      return { state: loaded, summary };
    }
  } catch {
    // Fallback to new sanctuary if storage is blocked
  }
  return { state: createInitialState(), summary: null };
}

function saveState(state) {
  try {
    localStorage.setItem(SIM_CONFIG.storageKey, serializeState(state));
  } catch {
    // Ignore storage quota errors
  }
}

const booted = loadOrCreate();
let state = booted.state;

const ui = createUiController(() => state, {
  onSetFocus(dutyId) {
    if (setActiveFocus(state, dutyId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onSetBiome(biomeId) {
    if (setActiveBiome(state, biomeId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onSetTicketTier(tierId) {
    if (setTicketTier(state, tierId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onSetAutoRehome(rank) {
    if (setAutoRehomeRank(state, rank)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onAssignEnclosure(slimeId, habitatId) {
    const res = assignSlimeToEnclosure(state, slimeId, habitatId);
    if (res.ok) {
      saveState(state);
      ui.renderLive();
    }
  },
  onRecallSlime(slimeId) {
    if (recallEscapedSlime(state, slimeId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onToggleFavorite(slimeId) {
    if (toggleFavoriteSlime(state, slimeId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onNameStrain(slimeId) {
    const slime = state.slimes.find((s) => s.id === slimeId);
    if (!slime) return;
    const entered = window.prompt('Name this slime strain (stamps your Breeder\'s Mark on Rare+ / Gen 2+ slimes):', slime.name);
    if (entered && nameSlimeStrain(state, slimeId, entered)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onRehomeSlime(slimeId) {
    const res = rehomeSlime(state, slimeId);
    if (res.ok) {
      saveState(state);
      ui.renderLive();
    }
  },
  onSetSynthSlot(slot, slimeId) {
    if (setSynthSlot(state, slot, slimeId)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onToggleSynthSnack() {
    toggleSynthSnack(state);
    saveState(state);
    ui.renderLive();
  },
  onSynthesize() {
    const res = performSynthesis(state);
    if (res.ok) {
      saveState(state);
      ui.syncFull();
    }
  },
  onFeedSnacks() {
    if (feedParkSnacks(state)) {
      saveState(state);
      ui.renderLive();
    }
  },
  onUnlockEnclosure(habitatId) {
    const res = unlockEnclosure(state, habitatId);
    if (res.ok) {
      saveState(state);
      ui.renderLive();
    }
  },
  onUpgradeFence(habitatId) {
    const res = upgradeEnclosureFence(state, habitatId);
    if (res.ok) {
      saveState(state);
      ui.renderLive();
    }
  },
  onUpgradeCapacity(habitatId) {
    const res = upgradeEnclosureCapacity(state, habitatId);
    if (res.ok) {
      saveState(state);
      ui.renderLive();
    }
  },
  onFulfillCommission(commissionId, slimeId) {
    const res = fulfillCommission(state, commissionId, slimeId);
    if (res.ok) {
      saveState(state);
      ui.syncFull();
    }
  },
  onTogglePause() {
    togglePause(state);
    saveState(state);
    ui.renderLive();
  },
  onSimulateTime(seconds) {
    const summary = simulateOffline(state, seconds);
    saveState(state);
    ui.syncFull();
    ui.renderOfflineBanner(summary);
  },
  onReset() {
    state = createInitialState();
    saveState(state);
    ui.renderOfflineBanner(null);
    ui.syncFull();
  },
});

ui.syncFull();
if (booted.summary) ui.renderOfflineBanner(booted.summary);

setInterval(() => {
  stepParkTick(state, SIM_CONFIG.tickMs, false);
  ui.renderLive();
}, SIM_CONFIG.tickMs);

setInterval(() => saveState(state), 5000);
