// Academic Tracks, After-School Clubs, and Program Synergies (Pocket Academy combos without tile-building).

export const ACADEMIC_TRACKS = [
  {
    id: 'honors_humanities',
    name: 'Honors Seminar',
    deptReq: { curriculum: 1 },
    statFocus: { academics: 1.8, arts: 0.6, stem: 0.4, athletics: 0.2 },
    moraleDeltaPerDay: -0.4,
    summary: 'Broad liberal arts foundation; strong Academics growth.',
  },
  {
    id: 'ap_physics',
    name: 'AP Physics & Calculus',
    deptReq: { curriculum: 1 },
    statFocus: { stem: 2.0, academics: 0.8, arts: 0.1, athletics: 0.1 },
    moraleDeltaPerDay: -0.8,
    summary: 'Rigorous STEM track; slightly tougher on student Morale.',
  },
  {
    id: 'studio_conservatory',
    name: 'Fine Arts Studio',
    deptReq: { curriculum: 3 },
    statFocus: { arts: 2.1, academics: 0.6, stem: 0.2, athletics: 0.2 },
    moraleDeltaPerDay: 0.4,
    summary: 'Creative workshop curriculum that lifts student Morale.',
  },
  {
    id: 'sports_science',
    name: 'Kinesiology & Health',
    deptReq: { curriculum: 4 },
    statFocus: { athletics: 1.9, stem: 0.7, academics: 0.5, arts: 0.2 },
    moraleDeltaPerDay: 0.3,
    summary: 'Balanced athletics and applied science program.',
  },
];

export const CLUBS = [
  {
    id: 'debate_society',
    name: 'Debate Society',
    statFocus: { academics: 1.2, arts: 0.5, stem: 0.3, athletics: 0.0 },
    moralePerDay: 0.8,
    repPerTerm: 3,
    summary: 'Sharpens rhetoric & boosts school Reputation each term.',
  },
  {
    id: 'robotics_club',
    name: 'Robotics Club',
    statFocus: { stem: 1.5, academics: 0.4, arts: 0.2, athletics: 0.0 },
    moralePerDay: 0.7,
    repPerTerm: 4,
    summary: 'Hands-on engineering builds STEM fast.',
  },
  {
    id: 'chamber_orchestra',
    name: 'Chamber Orchestra',
    statFocus: { arts: 1.5, academics: 0.4, stem: 0.0, athletics: 0.1 },
    moralePerDay: 1.2,
    repPerTerm: 4,
    summary: 'High-morale ensemble that elevates Arts.',
  },
  {
    id: 'track_field',
    name: 'Varsity Track & Field',
    statFocus: { athletics: 1.6, academics: 0.2, stem: 0.1, athleticsBonus: 0 },
    moralePerDay: 1.1,
    repPerTerm: 3,
    summary: 'Builds endurance, Athletics, and campus spirit.',
  },
];

export const TRACK_BY_ID = Object.fromEntries(ACADEMIC_TRACKS.map((t) => [t.id, t]));
export const CLUB_BY_ID = Object.fromEntries(CLUBS.map((c) => [c.id, c]));

// Discoverable Program Synergies (replaces grid adjacency "Popular Spots")
export const PROGRAM_SYNERGIES = [
  {
    id: 'maker_lab',
    name: 'Maker Lab',
    trackId: 'ap_physics',
    clubId: 'robotics_club',
    bonusStat: 'stem',
    bonusMult: 1.25,
    moralePerDay: 0.5,
    summary: '+25% STEM growth & +0.5 daily Morale from hands-on lab projects.',
  },
  {
    id: 'civic_scholars',
    name: 'Civic Scholars',
    trackId: 'honors_humanities',
    clubId: 'debate_society',
    bonusStat: 'academics',
    bonusMult: 1.25,
    repBonusPerTerm: 4,
    summary: '+25% Academics growth & +4 bonus Reputation each term.',
  },
  {
    id: 'arts_showcase',
    name: 'Performing Arts Showcase',
    trackId: 'studio_conservatory',
    clubId: 'chamber_orchestra',
    bonusStat: 'arts',
    bonusMult: 1.3,
    moralePerDay: 0.8,
    summary: '+30% Arts growth & +0.8 daily Morale campus-wide.',
  },
  {
    id: 'varsity_pipeline',
    name: 'Varsity Pipeline',
    trackId: 'sports_science',
    clubId: 'track_field',
    bonusStat: 'athletics',
    bonusMult: 1.3,
    repBonusPerTerm: 3,
    summary: '+30% Athletics growth & +3 Reputation from regional meets.',
  },
];

export function findActiveSynergy(trackId, clubId) {
  return PROGRAM_SYNERGIES.find((s) => s.trackId === trackId && s.clubId === clubId) || null;
}
