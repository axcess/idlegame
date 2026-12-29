// Entry point for Oakridge Prep: wires localStorage, clamped offline catch-up, 200ms tick loop, and UI.

import { CALENDAR_CONFIG } from './data/calendar.js';
import {
  createInitialState,
  setPrincipalFocus,
  setActiveTrack,
  setActiveClub,
  hireTeacher,
  setCounselingTarget,
  togglePause,
  simulateOffline,
  serializeState,
  deserializeState,
} from './sim/state.js';
import { stepSchoolTick } from './sim/school.js';
import { createUiController } from './ui/render.js';

function loadOrCreate() {
  try {
    const raw = localStorage.getItem(CALENDAR_CONFIG.storageKey);
    const loaded = deserializeState(raw);
    if (loaded) {
      const elapsedSec = Math.floor((Date.now() - (loaded.lastSavedAt || Date.now())) / 1000);
      const summary = elapsedSec >= 30 ? simulateOffline(loaded, elapsedSec) : null;
      return { state: loaded, summary };
    }
  } catch {
    // Fallback to new school if storage is blocked
  }
  return { state: createInitialState(), summary: null };
}

function saveState(state) {
  try {
    localStorage.setItem(CALENDAR_CONFIG.storageKey, serializeState(state));
  } catch {
    // Ignore storage quota errors
  }
}

const booted = loadOrCreate();
let state = booted.state;

const ui = createUiController(() => state, {
  onSetFocus(deptId) {
    if (setPrincipalFocus(state, deptId)) {
      saveState(state);
      ui.syncFull();
    }
  },
  onSetTrack(trackId) {
    if (setActiveTrack(state, trackId)) {
      saveState(state);
      ui.syncFull();
    }
  },
  onSetClub(clubId) {
    if (setActiveClub(state, clubId)) {
      saveState(state);
      ui.syncFull();
    }
  },
  onHireTeacher(teacherId) {
    const res = hireTeacher(state, teacherId);
    if (res.ok) {
      saveState(state);
      ui.syncFull();
    }
  },
  onSetCounselingTarget(studentId) {
    if (setCounselingTarget(state, studentId)) {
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
  stepSchoolTick(state, CALENDAR_CONFIG.tickMs, false);
  ui.renderLive();
}, CALENDAR_CONFIG.tickMs);

setInterval(() => saveState(state), 5000);
