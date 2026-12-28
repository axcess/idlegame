// Thin read-only UI renderer and action dispatcher for Oakridge Prep.
// Separates fast live progress updates from structural panel renders so controls keep focus.

import { CALENDAR_CONFIG, STAT_KEYS, STAT_LABELS } from '../data/calendar.js';
import { DEPARTMENT_ORDER, DEPARTMENTS, deptLevelFromXp, xpForDeptLevel } from '../data/departments.js';
import { ACADEMIC_TRACKS, CLUBS, PROGRAM_SYNERGIES, findActiveSynergy } from '../data/programs.js';
import { FACULTY_BY_ID } from '../data/faculty.js';
import { CAREERS, CAREER_BY_ID } from '../data/careers.js';

const $ = (id) => document.getElementById(id);

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createUiController(getState, actions) {
  let lastFocus = '';
  let lastProgramSig = '';
  let lastFacultySig = '';
  let lastStudentSig = '';
  let lastAlumniSig = '';
  let lastJournalSig = '';
  let lastCurrLv = 0;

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
          <div class="dept-top">
            <span class="dept-name">${escapeHtml(def.name)}</span>
            <span class="dept-lv mono" id="dept-lv-${id}">Lv ${lv}</span>
          </div>
          <div class="dept-desc">${escapeHtml(def.description)}</div>
          <div class="track thin"><div class="fill fill-slate" id="dept-xp-${id}" style="width:${xpPct.toFixed(1)}%"></div></div>
          ${active ? `<div class="track thin"><div class="fill fill-forest" id="dept-act-bar"></div></div>` : ''}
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

    $('faculty-hired').innerHTML = state.faculty.map((member) => {
      const def = FACULTY_BY_ID[member.id];
      return `
        <div class="faculty-row">
          <div class="faculty-info">
            <div class="faculty-name">${escapeHtml(def.name)} <span class="meta mono">Lv ${member.level || 1}</span></div>
            <div class="faculty-sub">${escapeHtml(def.trait)} — ${escapeHtml(def.traitSummary)}</div>
          </div>
          <span class="meta mono">-$${def.termSalary}/term</span>
        </div>
      `;
    }).join('');

    const full = state.faculty.length >= CALENDAR_CONFIG.maxFacultySlots;
    if (state.interviewPool.length === 0) {
      $('faculty-candidates').innerHTML = '<div class="meta">Train Faculty HR to unlock more teacher candidates.</div>';
      return;
    }

    $('faculty-candidates').innerHTML = state.interviewPool.map((id) => {
      const def = FACULTY_BY_ID[id];
      const canAfford = !full && state.funds >= def.hireCost;
      return `
        <div class="faculty-row">
          <div class="faculty-info">
            <div class="faculty-name">${escapeHtml(def.name)}</div>
            <div class="faculty-sub">${escapeHtml(def.trait)} — ${escapeHtml(def.traitSummary)} (-$${def.termSalary}/term)</div>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-hire-id="${def.id}" ${canAfford ? '' : 'disabled'}>Hire $${def.hireCost}</button>
        </div>
      `;
    }).join('');

    for (const btn of $('faculty-candidates').querySelectorAll('[data-hire-id]')) {
      btn.addEventListener('click', () => actions.onHireTeacher(btn.dataset.hireId));
    }
  }

  function renderStudents(state) {
    const sorted = [...state.students].sort((a, b) => b.gradeIndex - a.gradeIndex);
    $('student-list').innerHTML = sorted.map((s) => {
      const gradeLabel = CALENDAR_CONFIG.grades[s.gradeIndex] || 'Senior';
      const isSenior = s.gradeIndex >= 3;
      const isCounseled = state.counselingTargetId === s.id;
      const dream = CAREER_BY_ID[s.dreamCareerId];

      const statCells = STAT_KEYS.map((k) =>
        `<div class="stat-cell"><span>${STAT_LABELS[k]}</span><strong class="mono" id="stu-${s.id}-${k}">${Math.floor(s.stats[k])}</strong></div>`
      ).join('');

      return `
        <div class="student-card ${isSenior ? 'senior' : ''} ${isCounseled ? 'counseled' : ''}">
          <div class="student-top">
            <div>
              <span class="student-name">${escapeHtml(s.name)}</span>
              <span class="meta"> · ${escapeHtml(s.traitLabel)}</span>
            </div>
            <span class="grade-tag ${isSenior ? 'senior' : ''}">${gradeLabel}</span>
          </div>
          <div class="stats-row">${statCells}</div>
          <div class="student-foot">
            <span>Dream: <strong>${escapeHtml(dream ? dream.name : 'Undecided')}</strong> · Morale <strong class="mono" id="stu-${s.id}-morale">${Math.round(s.morale)}%</strong></span>
            <button type="button" class="btn btn-sm ${isCounseled ? 'btn-primary' : ''}" data-counsel-id="${s.id}">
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
          <span class="meta mono">${unlocked ? `×${count}` : `Tier ${c.tier}`}</span>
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

    // Header & day progress
    $('hdr-calendar').textContent = `Year ${cal.year} · ${term.label} · W${cal.week} D${cal.day}`;
    $('term-note').textContent = term.note;
    $('day-progress-txt').textContent = `Day ${cal.day} / ${CALENDAR_CONFIG.daysPerWeek}`;
    $('day-progress-bar').style.width = `${Math.min(100, (cal.dayProgressSec / CALENDAR_CONFIG.secondsPerSchoolDay) * 100).toFixed(1)}%`;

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

  return { syncFull, renderLive, renderOfflineBanner };
}
