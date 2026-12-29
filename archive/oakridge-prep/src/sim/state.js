// Root state, Principal action dispatchers, save/load, and clamped offline simulation.

import { CALENDAR_CONFIG } from '../data/calendar.js';
import { DEPARTMENTS, deptLevelFromXp } from '../data/departments.js';
import { TRACK_BY_ID, CLUB_BY_ID, findActiveSynergy } from '../data/programs.js';
import { FACULTY_BY_ID } from '../data/faculty.js';
import { normalizeSeed } from './prng.js';
import { generateStudent, refreshInterviewPool, stepSchoolTick, appendJournal } from './school.js';

export function createInitialState(seed = CALENDAR_CONFIG.defaultSeed) {
  const state = {
    version: CALENDAR_CONFIG.saveVersion,
    rngState: normalizeSeed(seed),
    nextStudentSeq: 0,
    lastSavedAt: Date.now(),
    elapsedSec: 0,
    paused: false,
    funds: CALENDAR_CONFIG.startingFunds,
    reputation: 5,
    lessonPlans: 12,
    principalFocus: 'curriculum',
    focusProgressSec: 0,
    counselingTargetId: null,
    calendar: {
      year: 1,
      termIndex: 0, // 0=Fall, 1=Winter, 2=Spring, 3=Graduation
      week: 1,
      day: 1,
      dayProgressSec: 0,
    },
    departments: {
      curriculum: { xp: 0, actionsCompleted: 0 },
      hr: { xp: 0, actionsCompleted: 0 },
      admissions: { xp: 0, actionsCompleted: 0 },
      counseling: { xp: 0, actionsCompleted: 0 },
    },
    programs: {
      trackId: 'honors_humanities',
      clubId: 'debate_society',
    },
    discoveredSynergies: {
      civic_scholars: true,
    },
    faculty: [
      { id: 'ms_alvarez', level: 1, xp: 0 },
    ],
    interviewPool: [],
    students: [],
    alumniHall: {}, // careerId => count
    recentGraduates: [],
    stats: {
      totalDays: 0,
      totalGraduates: 0,
    },
    journal: [],
    lastOfflineSummary: null,
  };

  // Start with 1 Freshman, 1 Sophomore, 1 Junior, 1 Senior so the player sees Graduation within Year 1
  for (let g = 0; g < CALENDAR_CONFIG.rosterSize; g += 1) {
    state.students.push(generateStudent(state, g));
  }
  state.counselingTargetId = state.students[state.students.length - 1].id;
  refreshInterviewPool(state);

  appendJournal(state, 'Welcome to Oakridge Prep. Fall Term begins — set your Principal Focus.', 'term');
  return state;
}

export function setPrincipalFocus(state, deptId) {
  if (!DEPARTMENTS[deptId]) return false;
  if (state.principalFocus !== deptId) {
    state.principalFocus = deptId;
    state.focusProgressSec = 0;
    appendJournal(state, `Principal focus shifted → ${DEPARTMENTS[deptId].name}.`, 'neutral');
  }
  return true;
}

export function setActiveTrack(state, trackId) {
  const track = TRACK_BY_ID[trackId];
  if (!track) return false;
  const curLv = deptLevelFromXp(state.departments.curriculum.xp);
  if (track.deptReq?.curriculum && curLv < track.deptReq.curriculum) return false;
  state.programs.trackId = trackId;
  const syn = findActiveSynergy(trackId, state.programs.clubId);
  if (syn && !state.discoveredSynergies[syn.id]) {
    state.discoveredSynergies[syn.id] = true;
    appendJournal(state, `Campus Synergy discovered: ${syn.name}!`, 'synergy');
  }
  return true;
}

export function setActiveClub(state, clubId) {
  if (!CLUB_BY_ID[clubId]) return false;
  state.programs.clubId = clubId;
  const syn = findActiveSynergy(state.programs.trackId, clubId);
  if (syn && !state.discoveredSynergies[syn.id]) {
    state.discoveredSynergies[syn.id] = true;
    appendJournal(state, `Campus Synergy discovered: ${syn.name}!`, 'synergy');
  }
  return true;
}

export function hireTeacher(state, teacherId) {
  if (state.faculty.length >= CALENDAR_CONFIG.maxFacultySlots) return { ok: false, error: 'Faculty roster full.' };
  if (state.faculty.some((f) => f.id === teacherId)) return { ok: false, error: 'Already hired.' };
  const def = FACULTY_BY_ID[teacherId];
  if (!def) return { ok: false, error: 'Unknown candidate.' };
  const hrLv = deptLevelFromXp(state.departments.hr.xp);
  if (hrLv < def.hrLevelReq) return { ok: false, error: `Requires HR Lv ${def.hrLevelReq}.` };
  if (state.funds < def.hireCost) return { ok: false, error: `Need $${def.hireCost}.` };

  state.funds -= def.hireCost;
  state.faculty.push({ id: def.id, level: 1, xp: 0 });
  refreshInterviewPool(state);
  appendJournal(state, `Hired ${def.name} (${def.trait}) for $${def.hireCost}.`, 'milestone');
  return { ok: true };
}

export function setCounselingTarget(state, studentId) {
  if (!state.students.some((s) => s.id === studentId)) return false;
  state.counselingTargetId = studentId;
  return true;
}

export function togglePause(state) {
  state.paused = !state.paused;
  return state.paused;
}

export function simulateOffline(state, rawSeconds) {
  const clampedSec = Math.max(0, Math.min(CALENDAR_CONFIG.maxOfflineSec, Math.floor(Number(rawSeconds) || 0)));
  if (clampedSec <= 0 || state.paused) return null;

  const beforeDays = state.stats.totalDays;
  const beforeGrads = state.stats.totalGraduates;
  const beforeFunds = state.funds;
  const beforeRep = state.reputation;
  const beforeAlumniKeys = new Set(Object.keys(state.alumniHall));

  // Step in 5-second increments so even a full 4-hour offline catch-up finishes in ~5ms
  const stepSec = 5;
  let remaining = clampedSec;
  while (remaining > 0) {
    const chunk = Math.min(stepSec, remaining);
    stepSchoolTick(state, chunk * 1000, true);
    remaining -= chunk;
  }

  const newCareers = Object.keys(state.alumniHall).filter((k) => !beforeAlumniKeys.has(k));
  const summary = {
    elapsedSec: clampedSec,
    daysPassed: state.stats.totalDays - beforeDays,
    graduates: state.stats.totalGraduates - beforeGrads,
    fundsDelta: state.funds - beforeFunds,
    repDelta: state.reputation - beforeRep,
    newCareers,
  };
  state.lastOfflineSummary = summary;
  appendJournal(
    state,
    `Time passed (${Math.round(clampedSec / 60)}m): ${summary.daysPassed} school days, ${summary.graduates} graduated, ${summary.fundsDelta >= 0 ? '+' : ''}$${summary.fundsDelta}.`,
    'term'
  );
  return summary;
}

export function serializeState(state, nowMs = Date.now()) {
  state.lastSavedAt = nowMs;
  return JSON.stringify(state);
}

export function deserializeState(json) {
  if (typeof json !== 'string' || !json.trim()) return null;
  try {
    const parsed = JSON.parse(json);
    if (!parsed || parsed.version !== CALENDAR_CONFIG.saveVersion) return null;
    const base = createInitialState(parsed.rngState);
    return {
      ...base,
      ...parsed,
      calendar: { ...base.calendar, ...(parsed.calendar || {}) },
      programs: { ...base.programs, ...(parsed.programs || {}) },
      departments: {
        curriculum: { ...base.departments.curriculum, ...(parsed.departments?.curriculum || {}) },
        hr: { ...base.departments.hr, ...(parsed.departments?.hr || {}) },
        admissions: { ...base.departments.admissions, ...(parsed.departments?.admissions || {}) },
        counseling: { ...base.departments.counseling, ...(parsed.departments?.counseling || {}) },
      },
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };
  } catch {
    return null;
  }
}
