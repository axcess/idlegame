// Alumni Hall Careers (OSRS-style permanent Collection Log) + Student name/trait pools.

export const CAREERS = [
  {
    id: 'cafe_barista',
    name: 'Local Barista',
    tier: 1,
    req: { academics: 10 },
    endowmentLabel: '+3% Admissions Funding',
    endowment: { fundsMult: 0.03 },
  },
  {
    id: 'retail_lead',
    name: 'Bookshop Manager',
    tier: 1,
    req: { academics: 18, arts: 10 },
    endowmentLabel: '+4% Curriculum XP',
    endowment: { deptXpMult: 0.04 },
  },
  {
    id: 'junior_accountant',
    name: 'Junior Accountant',
    tier: 2,
    req: { academics: 30, stem: 20 },
    endowmentLabel: '+5% Term Tuition',
    endowment: { tuitionMult: 0.05 },
  },
  {
    id: 'fitness_trainer',
    name: 'Athletic Trainer',
    tier: 2,
    req: { athletics: 32 },
    endowmentLabel: '+5% Athletics Growth',
    endowment: { statMult: { athletics: 0.05 } },
  },
  {
    id: 'graphic_illustrator',
    name: 'Editorial Illustrator',
    tier: 2,
    req: { arts: 34, academics: 18 },
    endowmentLabel: '+5% Arts Growth',
    endowment: { statMult: { arts: 0.05 } },
  },
  {
    id: 'indie_dev',
    name: 'Indie Game Developer',
    tier: 3,
    req: { stem: 42, arts: 26 },
    endowmentLabel: '+6% STEM Growth',
    endowment: { statMult: { stem: 0.06 } },
  },
  {
    id: 'journalist',
    name: 'Investigative Journalist',
    tier: 3,
    req: { academics: 48, arts: 24 },
    endowmentLabel: '+2 Reputation / Term',
    endowment: { repPerTerm: 2 },
  },
  {
    id: 'robotics_engineer',
    name: 'Robotics Engineer',
    tier: 4,
    req: { stem: 62, academics: 36 },
    endowmentLabel: '+8% STEM Growth',
    endowment: { statMult: { stem: 0.08 } },
  },
  {
    id: 'concert_violinist',
    name: 'Concert Violinist',
    tier: 4,
    req: { arts: 64, academics: 32 },
    endowmentLabel: '+8% Arts Growth & +0.3 Morale',
    endowment: { statMult: { arts: 0.08 }, moralePerDay: 0.3 },
  },
  {
    id: 'pro_sprinter',
    name: 'National Track Medalist',
    tier: 4,
    req: { athletics: 66, academics: 28 },
    endowmentLabel: '+8% Athletics & +3 Rep / Term',
    endowment: { statMult: { athletics: 0.08 }, repPerTerm: 3 },
  },
  {
    id: 'civic_mayor',
    name: 'City Council Reformer',
    tier: 5,
    req: { academics: 78, arts: 44 },
    endowmentLabel: '+10% Term Tuition & +4 Rep / Term',
    endowment: { tuitionMult: 0.1, repPerTerm: 4 },
  },
  {
    id: 'aerospace_researcher',
    name: 'Aerospace Researcher',
    tier: 5,
    req: { stem: 85, academics: 62 },
    endowmentLabel: '+10% All Student Growth',
    endowment: { allStatMult: 0.1 },
  },
];

export const CAREER_BY_ID = Object.fromEntries(CAREERS.map((c) => [c.id, c]));

export const STUDENT_FIRST_NAMES = [
  'Maya', 'Leo', 'Hana', 'Samir', 'Chloe', 'Mateo', 'Nora', 'Kenji',
  'Tessa', 'Owen', 'Priya', 'Caleb', 'Sora', 'Elena', 'Devon', 'Mina',
];

export const STUDENT_LAST_NAMES = [
  'Chen', 'Brooks', 'Tanaka', 'Patel', 'Rivera', 'Park', 'Holloway',
  'Alvarez', 'Kim', 'Sato', 'Bennett', 'Osei', 'Vargas', 'Kowalski',
];

export const STUDENT_TRAITS = [
  { id: 'bookworm', label: 'Bookworm', bonusStat: 'academics', mult: 1.2 },
  { id: 'tinkerer', label: 'Garage Tinkerer', bonusStat: 'stem', mult: 1.22 },
  { id: 'sketcher', label: 'Margin Sketcher', bonusStat: 'arts', mult: 1.22 },
  { id: 'sprinter', label: 'Early Runner', bonusStat: 'athletics', mult: 1.22 },
  { id: 'steady', label: 'Steady Spirit', bonusStat: null, moraleFloor: 45 },
];
