// Cozy multi-day zen calendar and simulation constants for Oakridge Prep.

export const CALENDAR_CONFIG = {
  saveVersion: 1,
  storageKey: 'oakridge_prep_idle_v1',
  tickMs: 200,
  defaultSeed: 20261228,
  secondsPerSchoolDay: 45, // ~3.75 min/week, ~15 min/term, ~1 hr/academic year (~4 hrs Freshman -> Senior)
  daysPerWeek: 5,
  weeksPerTerm: 4,
  terms: [
    { id: 'fall', label: 'Fall Term', note: 'New Freshman enrollment & club signups' },
    { id: 'winter', label: 'Winter Term', note: 'Midterm exams & faculty reviews' },
    { id: 'spring', label: 'Spring Term', note: 'Club competitions & career prep' },
    { id: 'graduation', label: 'Finals & Graduation', note: 'Senior placement exams & Alumni induction' },
  ],
  grades: ['Freshman', 'Sophomore', 'Junior', 'Senior'],
  maxOfflineSec: 12 * 3600,
  maxFacultySlots: 3,
  rosterSize: 4,
  baseTuitionPerStudentPerTerm: 260,
  startingFunds: 450,
  journalCap: 32,
};

export const STAT_KEYS = ['academics', 'stem', 'arts', 'athletics'];

export const STAT_LABELS = {
  academics: 'Academics',
  stem: 'STEM',
  arts: 'Arts',
  athletics: 'Athletics',
};
