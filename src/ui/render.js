// Thin read-only UI renderer and action dispatcher for Oakridge Prep.
// Separates fast live progress updates from structural panel renders so controls keep focus.

import { CALENDAR_CONFIG, STAT_KEYS, STAT_LABELS } from '../data/calendar.js';
import { DEPARTMENT_ORDER, DEPARTMENTS, deptLevelFromXp, xpForDeptLevel } from '../data/departments.js';
import { ACADEMIC_TRACKS, CLUBS, PROGRAM_SYNERGIES, findActiveSynergy } from '../data/programs.js';
import { FACULTY_BY_ID } from '../data/faculty.js';
import { CAREERS, CAREER_BY_ID } from '../data/careers.js';

const $ = (id) => document.getElementById(id);
const DIAL_CIRCUMFERENCE = 2 * Math.PI * 54;

const DEPT_ICONS = {
  curriculum: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  hr: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  admissions: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10.5v5.5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5"/></svg>`,
  counseling: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
};

const AVATAR_TONES = ['', 'lavender', 'gold', 'warm'];

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initialsOf(name) {
  const parts = String(name || '')
    .replace(/^(Ms\.|Mr\.|Dr\.|Coach)\s+/i, '')
    .trim()
    .split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function firstNameOf(name) {
  return String(name || '').trim().split(/\s+/)[0] || 'Student';
}

export function createUiController(getState, actions) {
  let lastFocus = '';
  let lastProgramSig = '';
  let lastFacultySig = '';
  let lastStudentSig = '';
  let lastAlumniSig = '';
  let lastJournalSig = '';
  let lastCurrLv = 0;

  function setActiveView(view) {
    for (const tab of $('view-pills').querySelectorAll('[data-view]')) {
      tab.classList.toggle('active', tab.dataset.view === view);
    }

    const sections = document.querySelectorAll('[data-section]');
    for (const sec of sections) {
      const show = view === 'all' || sec.dataset.section === view;
      sec.classList.toggle('hidden', !show);
    }

    const workspace = document.querySelector('.workspace-grid');
    if (workspace) {
      workspace.classList.toggle('single-col', view === 'alumni');
    }
  }

  function renderDepartments(state) {
    $('dept-grid').innerHTML = DEPARTMENT_ORDER.map((id) => {
      const def = DEPARTMENTS[id];
      const dState = state.departments[id];
      const lv = deptLevelFromXp(dState.xp);
      const prevXp = xpForDeptLevel(lv);
      const nextXp = xpForDeptLevel(lv + 1);
      const xpPct = Math.min(100, ((dState.xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100);
      const active = state.principalFocus === id;

      return `
        <button type="button" class="dept-btn ${active ? 'active' : ''}" data-dept-id="${id}">
          <span class="dept-icon-ring" aria-hidden="true">${DEPT_ICONS[id] || ''}</span>
          <div class="dept-top">
            <span class="dept-name">${escapeHtml(def.name)}</span>
            <span class="dept-lv mono" id="dept-lv-${id}">Lv ${lv}</span>
          </div>
          <div class="dept-desc">${escapeHtml(def.description)}</div>
          <div class="dept-bars">
            <div class="track thin" title="Department XP"><div class="fill fill-cobalt" id="dept-xp-${id}" style="width:${xpPct.toFixed(1)}%"></div></div>
            ${active ? `<div class="track thin" title="Current Action"><div class="fill fill-warm" id="dept-act-bar"></div></div>` : ''}
          </div>
          <div class="dept-switch-row">
            <span>${active ? 'Active Duty' : 'Focus Here'}</span>
            <span class="toggle-pill" aria-hidden="true"></span>
          </div>
        </button>
      `;
    }).join('');

    for (const btn of $('dept-grid').querySelectorAll('[data-dept-id]')) {
      btn.addEventListener('click', () => actions.onSetFocus(btn.dataset.deptId));
    }
  }

  function renderPrograms(state) {
    const curLv = deptLevelFromXp(state.departments.curriculum.xp);
    $('select-track').innerHTML = ACADEMIC_TRACKS.map((t) => {
      const req = t.deptReq?.curriculum || 1;
      const locked = curLv < req;
      return `<option value="${t.id}" ${state.programs.trackId === t.id ? 'selected' : ''} ${locked ? 'disabled' : ''}>${escapeHtml(t.name)}${locked ? ` (Curriculum Lv ${req})` : ''}</option>`;
    }).join('');

    $('select-club').innerHTML = CLUBS.map((c) =>
      `<option value="${c.id}" ${state.programs.clubId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
    ).join('');

    const discCount = Object.keys(state.discoveredSynergies).length;
    $('synergy-count').textContent = `${discCount} / ${PROGRAM_SYNERGIES.length} Discovered`;

    const syn = findActiveSynergy(state.programs.trackId, state.programs.clubId);
    const box = $('synergy-box');
    if (syn) {
      box.className = 'synergy-box active';
      box.innerHTML = `<strong>Active Synergy — ${escapeHtml(syn.name)}:</strong> ${escapeHtml(syn.summary)}`;
    } else {
      box.className = 'synergy-box';
      box.textContent = 'No active synergy for this Track + Club pairing. Experiment to discover Campus Synergies.';
    }
  }

  function renderFaculty(state) {
    $('faculty-count').textContent = `${state.faculty.length} / ${CALENDAR_CONFIG.maxFacultySlots} Hired`;

    $('faculty-hired').innerHTML = state.faculty.map((member, idx) => {
      const def = FACULTY_BY_ID[member.id];
      const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
      return `
        <div class="faculty-row">
          <div class="faculty-lead">
            <span class="avatar-dot ${tone}" aria-hidden="true">${escapeHtml(initialsOf(def.name))}</span>
            <div class="faculty-info">
              <div class="faculty-name">${escapeHtml(def.name)} <span class="meta mono">Lv ${member.level || 1}</span></div>
              <div class="faculty-sub">${escapeHtml(def.trait)} — ${escapeHtml(def.traitSummary)}</div>
            </div>
          </div>
          <span class="soft-badge mono">-$${def.termSalary}/term</span>
        </div>
      `;
    }).join('');

    const full = state.faculty.length >= CALENDAR_CONFIG.maxFacultySlots;
    if (state.interviewPool.length === 0) {
      $('faculty-candidates').innerHTML = '<div class="meta">Train Faculty HR to unlock more teacher candidates.</div>';
      return;
    }

    $('faculty-candidates').innerHTML = state.interviewPool.map((id, idx) => {
      const def = FACULTY_BY_ID[id];
      const canAfford = !full && state.funds >= def.hireCost;
      const tone = AVATAR_TONES[(idx + 2) % AVATAR_TONES.length];
      return `
        <div class="faculty-row">
          <div class="faculty-lead">
            <span class="avatar-dot ${tone}" aria-hidden="true">${escapeHtml(initialsOf(def.name))}</span>
            <div class="faculty-info">
              <div class="faculty-name">${escapeHtml(def.name)}</div>
              <div class="faculty-sub">${escapeHtml(def.trait)} — ${escapeHtml(def.traitSummary)} (-$${def.termSalary}/term)</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-warm" data-hire-id="${def.id}" ${canAfford ? '' : 'disabled'}>Hire $${def.hireCost}</button>
        </div>
      `;
    }).join('');

    for (const btn of $('faculty-candidates').querySelectorAll('[data-hire-id]')) {
      btn.addEventListener('click', () => actions.onHireTeacher(btn.dataset.hireId));
    }
  }

  function renderStudents(state) {
    const sorted = [...state.students].sort((a, b) => b.gradeIndex - a.gradeIndex);

    // 2x2 Hero Pastel Portrait Mosaic
    const mosaic = $('hero-mosaic');
    if (mosaic) {
      mosaic.innerHTML = sorted.slice(0, 4).map((s) => {
        const gradeLabel = CALENDAR_CONFIG.grades[s.gradeIndex] || 'Senior';
        const isCounseled = state.counselingTargetId === s.id;
        return `
          <button type="button" class="mosaic-tile ${isCounseled ? 'advising' : ''}" data-mosaic-id="${s.id}" title="Click to advise ${escapeHtml(s.name)}">
            <span class="mosaic-avatar">${escapeHtml(initialsOf(s.name))}</span>
            <span class="mosaic-name">${escapeHtml(firstNameOf(s.name))}</span>
            <span class="mosaic-grade">${gradeLabel}</span>
          </button>
        `;
      }).join('');

      for (const tile of mosaic.querySelectorAll('[data-mosaic-id]')) {
        tile.addEventListener('click', () => actions.onSetCounselingTarget(tile.dataset.mosaicId));
      }
    }

    // Full Enrolled Cohort Cards
    $('student-list').innerHTML = sorted.map((s, idx) => {
      const gradeLabel = CALENDAR_CONFIG.grades[s.gradeIndex] || 'Senior';
      const isSenior = s.gradeIndex >= 3;
      const isCounseled = state.counselingTargetId === s.id;
      const dream = CAREER_BY_ID[s.dreamCareerId];
      const tone = AVATAR_TONES[idx % AVATAR_TONES.length];

      const statCells = STAT_KEYS.map((k) =>
        `<div class="stat-cell"><span>${STAT_LABELS[k]}</span><strong class="mono" id="stu-${s.id}-${k}">${Math.floor(s.stats[k])}</strong></div>`
      ).join('');

      return `
        <div class="student-card ${isSenior ? 'senior' : ''} ${isCounseled ? 'counseled' : ''}">
          <div class="student-top">
            <div class="student-ident">
              <span class="avatar-dot ${tone}" aria-hidden="true">${escapeHtml(initialsOf(s.name))}</span>
              <div>
                <div class="student-name">${escapeHtml(s.name)}</div>
                <div class="meta">${escapeHtml(s.traitLabel)}</div>
              </div>
            </div>
            <span class="grade-tag ${isSenior ? 'senior' : ''}">${gradeLabel}</span>
          </div>
          <div class="stats-row">${statCells}</div>
          <div class="student-foot">
            <span>Dream: <strong>${escapeHtml(dream ? dream.name : 'Undecided')}</strong> · Morale <strong class="mono" id="stu-${s.id}-morale">${Math.round(s.morale)}%</strong></span>
            <button type="button" class="btn btn-sm ${isCounseled ? 'btn-warm' : 'btn-soft'}" data-counsel-id="${s.id}">
              ${isCounseled ? 'Advising' : 'Advise'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    for (const btn of $('student-list').querySelectorAll('[data-counsel-id]')) {
      btn.addEventListener('click', () => actions.onSetCounselingTarget(btn.dataset.counselId));
    }
  }

  function renderAlumni(state) {
    const unlockedCount = Object.keys(state.alumniHall).length;
    $('alumni-count').textContent = `${unlockedCount} / ${CAREERS.length} Careers`;

    $('alumni-list').innerHTML = CAREERS.map((c) => {
      const count = state.alumniHall[c.id] || 0;
      const unlocked = count > 0;
      const reqText = Object.entries(c.req).map(([k, v]) => `${STAT_LABELS[k]} ${v}`).join(' · ');
      return `
        <div class="alumni-row ${unlocked ? 'unlocked' : ''}">
          <div>
            <div class="alumni-name">${escapeHtml(c.name)}</div>
            <div class="alumni-endowment">${unlocked ? `Endowment: ${escapeHtml(c.endowmentLabel)}` : `Req: ${escapeHtml(reqText)}`}</div>
          </div>
          <span class="soft-badge mono">${unlocked ? `×${count}` : `Tier ${c.tier}`}</span>
        </div>
      `;
    }).join('');
  }

  function renderOfflineBanner(summary) {
    const bar = $('offline-banner');
    if (!summary) {
      bar.classList.add('hidden');
      return;
    }
    const mins = Math.max(1, Math.round(summary.elapsedSec / 60));
    const newCareersText = summary.newCareers.length > 0
      ? ` · New Alumni: ${summary.newCareers.map((id) => CAREER_BY_ID[id]?.name || id).join(', ')}`
      : '';
    $('offline-banner-text').textContent =
      `Time passed (${mins}m): ${summary.daysPassed} school days, ${summary.graduates} graduated, ${summary.fundsDelta >= 0 ? '+' : ''}$${summary.fundsDelta} funds, +${summary.repDelta} rep${newCareersText}.`;
    bar.classList.remove('hidden');
  }

  function syncFull() {
    const state = getState();
    lastFocus = state.principalFocus;
    lastCurrLv = deptLevelFromXp(state.departments.curriculum.xp);
    lastProgramSig = `${state.programs.trackId}:${state.programs.clubId}:${Object.keys(state.discoveredSynergies).length}`;
    lastFacultySig = `${state.faculty.map((f) => `${f.id}:${f.level}`).join(',')}|${state.interviewPool.join(',')}|${Math.floor(state.funds / 50)}`;
    lastStudentSig = `${state.students.map((s) => `${s.id}:${s.gradeIndex}`).join(',')}|${state.counselingTargetId}`;
    lastAlumniSig = JSON.stringify(state.alumniHall);
    lastJournalSig = '';

    renderDepartments(state);
    renderPrograms(state);
    renderFaculty(state);
    renderStudents(state);
    renderAlumni(state);
    renderLive();
  }

  function renderLive() {
    const state = getState();
    const cal = state.calendar;
    const term = CALENDAR_CONFIG.terms[cal.termIndex];
    const dayRatio = Math.min(1, cal.dayProgressSec / CALENDAR_CONFIG.secondsPerSchoolDay);
    const dayPct = Math.round(dayRatio * 100);

    // Header, Hero & Warm Glow Dial
    $('hdr-calendar').textContent = `Year ${cal.year} · ${term.label} · W${cal.week} D${cal.day}`;
    $('term-note').textContent = term.note;
    $('day-progress-txt').textContent = `Day ${cal.day} / ${CALENDAR_CONFIG.daysPerWeek}`;
    $('day-pct-txt').textContent = `${dayPct}%`;

    const dialArc = $('day-dial-arc');
    if (dialArc) {
      dialArc.style.strokeDashoffset = (DIAL_CIRCUMFERENCE * (1 - dayRatio)).toFixed(2);
    }

    const focusLabel = $('hero-focus-label');
    if (focusLabel) {
      focusLabel.textContent = DEPARTMENTS[state.principalFocus]?.name || 'Principal Duty';
    }

    const linearBar = $('day-progress-bar');
    if (linearBar) {
      linearBar.style.width = `${(dayRatio * 100).toFixed(1)}%`;
    }

    $('hdr-funds').textContent = `$${state.funds.toLocaleString()}`;
    $('hdr-rep').textContent = state.reputation.toLocaleString();
    $('hdr-plans').textContent = state.lessonPlans.toLocaleString();
    $('hdr-grads').textContent = state.stats.totalGraduates.toLocaleString();
    $('btn-pause').textContent = state.paused ? 'Resume' : 'Pause';

    // Structural re-renders only when needed
    const curLv = deptLevelFromXp(state.departments.curriculum.xp);
    const progSig = `${state.programs.trackId}:${state.programs.clubId}:${Object.keys(state.discoveredSynergies).length}`;
    const facSig = `${state.faculty.map((f) => `${f.id}:${f.level}`).join(',')}|${state.interviewPool.join(',')}|${Math.floor(state.funds / 50)}`;
    const stuSig = `${state.students.map((s) => `${s.id}:${s.gradeIndex}`).join(',')}|${state.counselingTargetId}`;
    const aluSig = JSON.stringify(state.alumniHall);

    if (state.principalFocus !== lastFocus) {
      lastFocus = state.principalFocus;
      renderDepartments(state);
    }
    if (progSig !== lastProgramSig || curLv !== lastCurrLv) {
      lastProgramSig = progSig;
      lastCurrLv = curLv;
      renderPrograms(state);
    }
    if (facSig !== lastFacultySig) {
      lastFacultySig = facSig;
      renderFaculty(state);
    }
    if (stuSig !== lastStudentSig) {
      lastStudentSig = stuSig;
      renderStudents(state);
    }
    if (aluSig !== lastAlumniSig) {
      lastAlumniSig = aluSig;
      renderAlumni(state);
    }

    // Fast live bars for Departments & Students
    for (const id of DEPARTMENT_ORDER) {
      const dState = state.departments[id];
      const lv = deptLevelFromXp(dState.xp);
      const prevXp = xpForDeptLevel(lv);
      const nextXp = xpForDeptLevel(lv + 1);
      const lvEl = $(`dept-lv-${id}`);
      const xpEl = $(`dept-xp-${id}`);
      if (lvEl) lvEl.textContent = `Lv ${lv}`;
      if (xpEl) xpEl.style.width = `${Math.min(100, ((dState.xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100).toFixed(1)}%`;
    }

    const actBar = $('dept-act-bar');
    if (actBar) {
      const def = DEPARTMENTS[state.principalFocus];
      const lv = deptLevelFromXp(state.departments[state.principalFocus].xp);
      const interval = Math.max(2.0, def.intervalSec * (1 - Math.min(0.35, (lv - 1) * 0.008)));
      actBar.style.width = `${Math.min(100, (state.focusProgressSec / interval) * 100).toFixed(1)}%`;
    }

    for (const s of state.students) {
      for (const k of STAT_KEYS) {
        const el = $(`stu-${s.id}-${k}`);
        if (el) el.textContent = String(Math.floor(s.stats[k]));
      }
      const mEl = $(`stu-${s.id}-morale`);
      if (mEl) mEl.textContent = `${Math.round(s.morale)}%`;
    }

    // Journal diff
    const jSig = `${state.journal.length}:${state.journal[0]?.stamp || ''}:${state.journal[0]?.text || ''}`;
    if (jSig !== lastJournalSig) {
      lastJournalSig = jSig;
      $('journal-log').innerHTML = state.journal
        .map((row) => `<div class="journal-row ${row.tone}"><span class="stamp">[${escapeHtml(row.stamp)}]</span>${escapeHtml(row.text)}</div>`)
        .join('');
    }
  }

  // Bind static controls once
  $('btn-pause').addEventListener('click', () => actions.onTogglePause());
  $('btn-sim-term').addEventListener('click', () => actions.onSimulateTime(15 * 60));
  $('btn-sim-year').addEventListener('click', () => actions.onSimulateTime(60 * 60));
  $('btn-reset').addEventListener('click', () => actions.onReset());
  $('btn-dismiss-offline').addEventListener('click', () => renderOfflineBanner(null));
  $('select-track').addEventListener('change', (e) => actions.onSetTrack(e.target.value));
  $('select-club').addEventListener('change', (e) => actions.onSetClub(e.target.value));

  for (const tab of $('view-pills').querySelectorAll('[data-view]')) {
    tab.addEventListener('click', () => setActiveView(tab.dataset.view));
  }

  return { syncFull, renderLive, renderOfflineBanner };
}
