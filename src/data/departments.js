// Principal Focus Departments (Melvor-style 1-active-focus skills for the Principal).

export const MAX_DEPT_LEVEL = 99;

export const DEPARTMENT_ORDER = ['curriculum', 'hr', 'admissions', 'counseling'];

export const DEPARTMENTS = {
  curriculum: {
    id: 'curriculum',
    name: 'Curriculum Lab',
    short: 'Curriculum',
    actionLabel: 'Drafting Lesson Plans',
    description: 'Produces Lesson Plans that teachers automatically consume during classes for +35% student growth.',
    intervalSec: 5.0,
    xpPerAction: 24,
    plansPerAction: 2,
    fundsBonus: 0,
  },
  hr: {
    id: 'hr',
    name: 'Faculty & HR',
    short: 'Faculty HR',
    actionLabel: 'Interviewing & Training',
    description: 'Levels HR to unlock stronger teacher candidates, refreshes the interview pool, and trains hired faculty.',
    intervalSec: 6.5,
    xpPerAction: 30,
    facultyXpPerAction: 12,
    interviewRefreshEvery: 3,
  },
  admissions: {
    id: 'admissions',
    name: 'Admissions & Grants',
    short: 'Admissions',
    actionLabel: 'Grant Writing & Outreach',
    description: 'Secures school funding ($) and builds Academy Reputation to attract stronger Freshman cohorts.',
    intervalSec: 5.5,
    xpPerAction: 22,
    baseFundsPerAction: 28,
    repPerAction: 1,
  },
  counseling: {
    id: 'counseling',
    name: 'Student Counseling',
    short: 'Counseling',
    actionLabel: '1-on-1 Advising',
    description: 'Directly mentors your chosen student: restores Morale, boosts their Dream Career stats, and improves placement odds.',
    intervalSec: 5.0,
    xpPerAction: 26,
    moraleRestore: 7,
    statBoost: 1.4,
    placementBonusPerSession: 0.015,
    maxPlacementBonus: 0.25,
  },
};

export function xpForDeptLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(95 * Math.pow(level - 1, 1.9) + 110 * (level - 1));
}

export function deptLevelFromXp(xp) {
  const safe = Number.isFinite(xp) && xp > 0 ? xp : 0;
  let lv = 1;
  while (lv < MAX_DEPT_LEVEL && safe >= xpForDeptLevel(lv + 1)) {
    lv += 1;
  }
  return lv;
}
