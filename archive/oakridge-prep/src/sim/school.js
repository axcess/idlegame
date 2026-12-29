// Deterministic school simulation: Principal Focus actions, daily classes, terms, exams, and Graduation.
// Pure module: zero DOM, zero Math.random(), all tuning from /src/data/.

import { CALENDAR_CONFIG, STAT_KEYS } from '../data/calendar.js';
import { DEPARTMENTS, deptLevelFromXp } from '../data/departments.js';
import { TRACK_BY_ID, CLUB_BY_ID, findActiveSynergy } from '../data/programs.js';
import { FACULTY_BY_ID, FACULTY_POOL } from '../data/faculty.js';
import { CAREERS, CAREER_BY_ID, STUDENT_FIRST_NAMES, STUDENT_LAST_NAMES, STUDENT_TRAITS } from '../data/careers.js';
import { nextRandom, pickOne, randomRange } from './prng.js';

export function appendJournal(state, text, tone = 'neutral') {
  state.journal.unshift({
    text,
    tone,
    stamp: `Y${state.calendar.year} · ${CALENDAR_CONFIG.terms[state.calendar.termIndex].label}`,
  });
  if (state.journal.length > CALENDAR_CONFIG.journalCap) {
    state.journal.length = CALENDAR_CONFIG.journalCap;
  }
}

export function computeAlumniBonuses(state) {
  const bonus = {
    fundsMult: 1,
    deptXpMult: 1,
    tuitionMult: 1,
    allStatMult: 1,
    repPerTerm: 0,
    moralePerDay: 0,
    statMult: { academics: 1, stem: 1, arts: 1, athletics: 1 },
  };

  for (const career of CAREERS) {
    if (!state.alumniHall[career.id]) continue;
    const e = career.endowment;
    if (e.fundsMult) bonus.fundsMult += e.fundsMult;
    if (e.deptXpMult) bonus.deptXpMult += e.deptXpMult;
    if (e.tuitionMult) bonus.tuitionMult += e.tuitionMult;
    if (e.allStatMult) bonus.allStatMult += e.allStatMult;
    if (e.repPerTerm) bonus.repPerTerm += e.repPerTerm;
    if (e.moralePerDay) bonus.moralePerDay += e.moralePerDay;
    if (e.statMult) {
      for (const [k, v] of Object.entries(e.statMult)) {
        bonus.statMult[k] = (bonus.statMult[k] || 1) + v;
      }
    }
  }
  return bonus;
}

export function generateStudent(state, gradeIndex = 0) {
  state.nextStudentSeq = (state.nextStudentSeq || 0) + 1;
  const first = pickOne(state, STUDENT_FIRST_NAMES);
  const last = pickOne(state, STUDENT_LAST_NAMES);
  const trait = pickOne(state, STUDENT_TRAITS);
  const repFactor = 1 + Math.min(0.6, (state.reputation || 0) * 0.008);
  const gradeBoost = gradeIndex * 11;

  const stats = {};
  for (const k of STAT_KEYS) {
    const base = randomRange(state, 7, 14) * repFactor + gradeBoost;
    stats[k] = Math.round(base * (trait.bonusStat === k ? 1.15 : 1) * 10) / 10;
  }

  // Pick a dream career aligned with their strongest stat or tier
  const candidateCareers = CAREERS.filter((c) => c.tier >= 2 && c.tier <= 4);
  const dreamCareer = pickOne(state, candidateCareers);

  return {
    id: `stu_${state.nextStudentSeq}`,
    name: `${first} ${last}`,
    gradeIndex, // 0=Freshman .. 3=Senior
    traitId: trait.id,
    traitLabel: trait.label,
    traitBonusStat: trait.bonusStat,
    traitMult: trait.mult || 1,
    moraleFloor: trait.moraleFloor || 20,
    stats,
    morale: Math.round(randomRange(state, 72, 88)),
    dreamCareerId: dreamCareer.id,
    placementBonus: 0,
  };
}

export function refreshInterviewPool(state) {
  const hrLv = deptLevelFromXp(state.departments.hr.xp);
  const hiredIds = new Set(state.faculty.map((f) => f.id));
  state.interviewPool = FACULTY_POOL
    .filter((f) => f.hrLevelReq <= hrLv && !hiredIds.has(f.id))
    .map((f) => f.id);
}

export function evaluateCareerPlacement(state, student) {
  let facultyPlacementBonus = 0;
  for (const f of state.faculty) {
    const def = FACULTY_BY_ID[f.id];
    if (def?.placementBonus) facultyPlacementBonus += def.placementBonus;
  }

  const moraleFactor = 0.8 + (Math.max(0, Math.min(100, student.morale)) / 100) * 0.35;
  const prepMult = 1 + (student.placementBonus || 0) + facultyPlacementBonus;

  // Check careers from highest tier down; first met (or passed via placement roll) wins
  const sorted = [...CAREERS].sort((a, b) => b.tier - a.tier);
  for (const career of sorted) {
    let ratioSum = 0;
    let reqCount = 0;
    for (const [stat, reqVal] of Object.entries(career.req)) {
      const eff = (student.stats[stat] || 0) * moraleFactor * prepMult;
      ratioSum += eff / reqVal;
      reqCount += 1;
    }
    const avgRatio = reqCount > 0 ? ratioSum / reqCount : 1;
    if (avgRatio >= 1.0) return career;
    if (avgRatio >= 0.86 && nextRandom(state) < (avgRatio - 0.8) * 3.0) {
      return career;
    }
  }
  return CAREERS[0];
}

function getEffectiveDepartmentInterval(state, deptId) {
  const def = DEPARTMENTS[deptId];
  const lv = deptLevelFromXp(state.departments[deptId].xp);
  const speedBonus = Math.min(0.35, (lv - 1) * 0.008);
  return Math.max(2.0, def.intervalSec * (1 - speedBonus));
}

function resolvePrincipalAction(state, quiet) {
  const focusId = state.principalFocus;
  const def = DEPARTMENTS[focusId];
  const deptState = state.departments[focusId];
  const alumni = computeAlumniBonuses(state);
  const lv = deptLevelFromXp(deptState.xp);

  deptState.xp += Math.round(def.xpPerAction * alumni.deptXpMult);
  deptState.actionsCompleted += 1;

  if (focusId === 'curriculum') {
    const qty = def.plansPerAction + (lv >= 10 ? 1 : 0);
    state.lessonPlans += qty;
  } else if (focusId === 'hr') {
    for (const member of state.faculty) {
      member.xp = (member.xp || 0) + def.facultyXpPerAction;
      member.level = 1 + Math.floor(member.xp / 60);
    }
    if (deptState.actionsCompleted % def.interviewRefreshEvery === 0) {
      refreshInterviewPool(state);
    }
  } else if (focusId === 'admissions') {
    const gain = Math.round((def.baseFundsPerAction + lv * 3) * alumni.fundsMult);
    state.funds += gain;
    state.reputation += def.repPerAction;
  } else if (focusId === 'counseling') {
    const target = state.students.find((s) => s.id === state.counselingTargetId) || state.students[0];
    if (target) {
      target.morale = Math.min(100, target.morale + def.moraleRestore);
      target.placementBonus = Math.min(
        def.maxPlacementBonus,
        (target.placementBonus || 0) + def.placementBonusPerSession
      );
      const dream = CAREER_BY_ID[target.dreamCareerId];
      const boostKeys = dream ? Object.keys(dream.req) : ['academics'];
      for (const k of boostKeys) {
        target.stats[k] = Math.round((target.stats[k] + def.statBoost * (1 + lv * 0.03)) * 10) / 10;
      }
    }
  }

  if (!quiet && deptLevelFromXp(deptState.xp) > lv) {
    appendJournal(state, `Principal ${def.short} reached Level ${deptLevelFromXp(deptState.xp)}.`, 'milestone');
    if (focusId === 'hr') refreshInterviewPool(state);
  }
}

function runSchoolDay(state, quiet) {
  const track = TRACK_BY_ID[state.programs.trackId];
  const club = CLUB_BY_ID[state.programs.clubId];
  const synergy = findActiveSynergy(track.id, club.id);
  const alumni = computeAlumniBonuses(state);

  if (synergy && !state.discoveredSynergies[synergy.id]) {
    state.discoveredSynergies[synergy.id] = true;
    if (!quiet) appendJournal(state, `Campus Synergy discovered: ${synergy.name}!`, 'synergy');
  }

  // Consume 1 Lesson Plan per day if available for +35% class effectiveness
  let lessonMult = 1.0;
  if (state.lessonPlans > 0) {
    state.lessonPlans -= 1;
    lessonMult = 1.35;
  }

  // Faculty stat bonuses + morale aura
  const facultyMult = { academics: 1, stem: 1, arts: 1, athletics: 1 };
  let facultyMorale = 0;
  for (const member of state.faculty) {
    const fDef = FACULTY_BY_ID[member.id];
    if (!fDef) continue;
    const lvScale = 1 + ((member.level || 1) - 1) * 0.08;
    for (const [k, v] of Object.entries(fDef.statBonus || {})) {
      facultyMult[k] = (facultyMult[k] || 1) + v * lvScale;
    }
    facultyMorale += fDef.moralePerDay || 0;
  }

  for (const student of state.students) {
    const moraleMult = 0.72 + (Math.max(0, Math.min(100, student.morale)) / 100) * 0.48;
    for (const k of STAT_KEYS) {
      const baseDaily = (track.statFocus[k] || 0) * 0.32 + (club.statFocus[k] || 0) * 0.24;
      const synMult = synergy && synergy.bonusStat === k ? synergy.bonusMult : 1;
      const traitMult = student.traitBonusStat === k ? student.traitMult : 1;
      const gain = baseDaily
        * lessonMult
        * moraleMult
        * facultyMult[k]
        * synMult
        * traitMult
        * alumni.statMult[k]
        * alumni.allStatMult;
      student.stats[k] = Math.round((student.stats[k] + gain) * 10) / 10;
    }

    const dailyMorale = (track.moraleDeltaPerDay || 0)
      + (club.moralePerDay || 0)
      + (synergy?.moralePerDay || 0)
      + facultyMorale
      + alumni.moralePerDay;
    student.morale = Math.max(student.moraleFloor, Math.min(100, Math.round((student.morale + dailyMorale) * 10) / 10));
  }

  // Advance calendar
  const cal = state.calendar;
  cal.day += 1;
  state.stats.totalDays += 1;

  if (cal.day > CALENDAR_CONFIG.daysPerWeek) {
    cal.day = 1;
    cal.week += 1;
  }
  if (cal.week > CALENDAR_CONFIG.weeksPerTerm) {
    cal.week = 1;
    resolveEndOfTerm(state, quiet);
  }
}

function resolveEndOfTerm(state, quiet) {
  const cal = state.calendar;
  const club = CLUB_BY_ID[state.programs.clubId];
  const synergy = findActiveSynergy(state.programs.trackId, state.programs.clubId);
  const alumni = computeAlumniBonuses(state);

  // Tuition income minus faculty salaries
  const tuition = Math.round(
    state.students.length * CALENDAR_CONFIG.baseTuitionPerStudentPerTerm * (1 + state.reputation * 0.005) * alumni.tuitionMult
  );
  let salaries = 0;
  let facultyRep = 0;
  for (const member of state.faculty) {
    const fDef = FACULTY_BY_ID[member.id];
    if (!fDef) continue;
    salaries += fDef.termSalary;
    facultyRep += fDef.repPerTerm || 0;
  }

  const netFunds = tuition - salaries;
  state.funds = Math.max(0, state.funds + netFunds);
  const repGain = (club.repPerTerm || 0) + (synergy?.repBonusPerTerm || 0) + facultyRep + alumni.repPerTerm;
  state.reputation += repGain;

  if (!quiet) {
    const termName = CALENDAR_CONFIG.terms[cal.termIndex].label;
    appendJournal(state, `${termName} closed: Tuition +$${tuition}, Salaries -$${salaries}, +${repGain} Rep.`, 'term');
  }

  // If this was Term 3 (Finals & Graduation), graduate Seniors and start new Academic Year!
  if (cal.termIndex >= CALENDAR_CONFIG.terms.length - 1) {
    resolveGraduation(state, quiet);
    cal.termIndex = 0;
    cal.year += 1;
  } else {
    cal.termIndex += 1;
  }
}

function resolveGraduation(state, quiet) {
  const graduating = state.students.filter((s) => s.gradeIndex >= 3);
  const continuing = state.students.filter((s) => s.gradeIndex < 3);

  for (const senior of graduating) {
    const career = evaluateCareerPlacement(state, senior);
    const isNew = !state.alumniHall[career.id];
    state.alumniHall[career.id] = (state.alumniHall[career.id] || 0) + 1;
    state.stats.totalGraduates += 1;
    state.recentGraduates.unshift({
      studentName: senior.name,
      careerId: career.id,
      careerName: career.name,
      year: state.calendar.year,
      isNew,
    });
    if (state.recentGraduates.length > 10) state.recentGraduates.length = 10;

    if (!quiet) {
      appendJournal(
        state,
        `GRADUATION: ${senior.name} placed as ${career.name}${isNew ? ' (NEW Alumni Endowment!)' : ''}.`,
        isNew ? 'synergy' : 'milestone'
      );
    }
  }

  // Advance remaining grades
  for (const stu of continuing) {
    stu.gradeIndex += 1;
  }

  // Enroll Freshmen to refill roster
  while (continuing.length < CALENDAR_CONFIG.rosterSize) {
    continuing.push(generateStudent(state, 0));
  }
  state.students = continuing;

  if (!state.students.some((s) => s.id === state.counselingTargetId)) {
    // Default counseling to the highest-grade student
    const oldest = [...state.students].sort((a, b) => b.gradeIndex - a.gradeIndex)[0];
    state.counselingTargetId = oldest?.id || null;
  }
}

export function stepSchoolTick(state, dtMs = CALENDAR_CONFIG.tickMs, quiet = false) {
  if (state.paused) return;
  const dtSec = dtMs / 1000;
  state.elapsedSec += dtSec;

  // 1. Principal Focus progress (Melvor 1-active-action)
  const focusInterval = getEffectiveDepartmentInterval(state, state.principalFocus);
  state.focusProgressSec += dtSec;
  while (state.focusProgressSec >= focusInterval) {
    state.focusProgressSec -= focusInterval;
    resolvePrincipalAction(state, quiet);
  }

  // 2. Cozy school day calendar progress
  state.calendar.dayProgressSec += dtSec;
  while (state.calendar.dayProgressSec >= CALENDAR_CONFIG.secondsPerSchoolDay) {
    state.calendar.dayProgressSec -= CALENDAR_CONFIG.secondsPerSchoolDay;
    runSchoolDay(state, quiet);
  }
}
