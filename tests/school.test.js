import { describe, it, expect } from 'vitest';
import { CALENDAR_CONFIG } from '../src/data/calendar.js';
import {
  createInitialState,
  setPrincipalFocus,
  setActiveTrack,
  setActiveClub,
  hireTeacher,
  simulateOffline,
  serializeState,
  deserializeState,
} from '../src/sim/state.js';
import { stepSchoolTick, computeAlumniBonuses } from '../src/sim/school.js';

describe('Oakridge Prep — School Idle Simulation', () => {
  it('runs deterministically with identical seeds', () => {
    const a = createInitialState(777);
    const b = createInitialState(777);
    for (let i = 0; i < 400; i += 1) {
      stepSchoolTick(a, CALENDAR_CONFIG.tickMs, true);
      stepSchoolTick(b, CALENDAR_CONFIG.tickMs, true);
    }
    expect(a.lessonPlans).toBe(b.lessonPlans);
    expect(a.departments.curriculum.xp).toBe(b.departments.curriculum.xp);
    expect(a.students[0].stats).toEqual(b.students[0].stats);
  });

  it('discovers Campus Program Synergies without tile building', () => {
    const state = createInitialState(10);
    setActiveTrack(state, 'ap_physics');
    setActiveClub(state, 'robotics_club');
    expect(state.discoveredSynergies.maker_lab).toBe(true);
  });

  it('supports hiring teachers via HR and Principal Counseling boosts student morale & stats', () => {
    const state = createInitialState(20);
    const res = hireTeacher(state, 'mr_okafor');
    expect(res.ok).toBe(true);
    expect(state.faculty.some((f) => f.id === 'mr_okafor')).toBe(true);

    const senior = state.students[3];
    senior.morale = 50;
    const beforeBonus = senior.placementBonus;
    setPrincipalFocus(state, 'counseling');
    for (let i = 0; i < 30; i += 1) stepSchoolTick(state, CALENDAR_CONFIG.tickMs, true);
    expect(senior.morale).toBeGreaterThan(50);
    expect(senior.placementBonus).toBeGreaterThan(beforeBonus);
  });

  it('graduates Seniors at end of Year 1, unlocks permanent Alumni Hall Endowments, and enrolls new Freshmen', () => {
    const state = createInitialState(30);
    // 1 Academic Year = 4 terms * 4 weeks * 5 days * 45s = 3600s (1 hour)
    const summary = simulateOffline(state, 3600);
    expect(summary.daysPassed).toBe(80);
    expect(summary.graduates).toBeGreaterThanOrEqual(1);
    expect(state.calendar.year).toBe(2);
    expect(state.students.length).toBe(CALENDAR_CONFIG.rosterSize);
    expect(Object.keys(state.alumniHall).length).toBeGreaterThanOrEqual(1);

    const bonuses = computeAlumniBonuses(state);
    expect(bonuses).toBeDefined();
  });

  it('clamps offline time and round-trips JSON save cleanly', () => {
    const state = createInitialState(40);
    const summary = simulateOffline(state, 999999);
    expect(summary.elapsedSec).toBe(CALENDAR_CONFIG.maxOfflineSec);

    const json = serializeState(state, 1700000000000);
    expect(json).not.toContain('NaN');
    const restored = deserializeState(json);
    expect(restored.stats.totalGraduates).toBe(state.stats.totalGraduates);
    expect(restored.calendar.year).toBe(state.calendar.year);
  });
});
