// Thin read-only UI renderer, Game Menu/Title controller, and action dispatcher for Oozepark.
// Separates fast 200ms live HUD/dial/economy updates from structural panel renders.

import { SIM_CONFIG, TICKET_TIERS, getRenownTier } from '../data/config.js';
import {
  SPECIES,
  SPECIES_BY_ID,
  GEL_BY_ID,
  CORE_BY_ID,
  TEMPERAMENT_BY_ID,
  RARITY_BY_ID,
  MUTATION_BY_ID,
} from '../data/slimes.js';
import { BIOMES } from '../data/biomes.js';
import { HABITATS } from '../data/habitats.js';
import { DUTY_ORDER, DUTIES, dutyLevelFromXp, xpForDutyLevel } from '../data/duties.js';
import { PATRON_COMMISSIONS } from '../data/patrons.js';
import { maturityLevelFromXp, previewSynthesis } from '../sim/generator.js';
import {
  evaluateEnclosure,
  evaluateParkEconomy,
  getActiveCommissions,
  getDutyCycleSec,
  matchesCommission,
} from '../sim/park.js';
import { renderSlimeSvg, renderMysterySlimeSvg } from './slimeSvg.js';
import { renderHabitatBackdrop } from './habitatSvg.js';
import { createParkCanvasController } from './parkCanvas.js';

const $ = (id) => document.getElementById(id);
const MINI_DIAL_CIRCUMFERENCE = 2 * Math.PI * 16;

const DUTY_ICONS = {
  expedition: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16 8 14 14 8 16 10 10 16 8"/></svg>`,
  care: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  research: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3"/></svg>`,
};

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createUiController(getState, actions) {
  let lastDutySig = '';
  let lastParkSig = '';
  let lastRosterSig = '';
  let lastSynthSig = '';
  let lastPatronSig = '';
  let lastCodexSig = '';
  let lastFeedSig = '';
  let pendingRenameId = null;
  let resetArmed = false;

  // Render storybook mascots on the Title Screen
  $('title-mascots').innerHTML = [
    renderSlimeSvg({ id: 'mascot_moss', speciesId: 'moss', gelId: 'honey', coreId: 'flower', temperamentId: 'docile', rarityId: 'uncommon' }, 64),
    renderSlimeSvg({ id: 'mascot_lotus', speciesId: 'lotus_pond', gelId: 'pudding', coreId: 'crown', temperamentId: 'showoff', rarityId: 'mythic' }, 78),
    renderSlimeSvg({ id: 'mascot_dew', speciesId: 'dewdrop', gelId: 'crystal', coreId: 'bubble', temperamentId: 'bouncy', rarityId: 'rare' }, 64),
  ].join('');

  function setActiveTab(tabId) {
    for (const btn of $('game-tabs').querySelectorAll('[data-tab]')) {
      const isMatch = btn.dataset.tab === tabId;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    }
    for (const panel of document.querySelectorAll('[data-panel]')) {
      panel.classList.toggle('hidden', panel.dataset.panel !== tabId);
    }
  }

  function showTitleScreen(hasExistingSave) {
    const state = getState();
    const contBtn = $('btn-title-continue');
    const preview = $('title-save-preview');

    if (hasExistingSave) {
      const tier = getRenownTier(state.renown);
      const codexCount = Object.keys(state.codex).length;
      contBtn.classList.remove('hidden');
      preview.classList.remove('hidden');
      preview.innerHTML = `Saved Sanctuary: <strong>${escapeHtml(tier.title)}</strong> · <strong class="mono">$${state.gold.toLocaleString()}</strong> · <strong class="mono">${codexCount}/${SPECIES.length} Codex</strong> · <span class="mono">Hr ${state.stats.parkHours}</span>`;
    } else {
      contBtn.classList.add('hidden');
      preview.classList.add('hidden');
    }

    $('title-overlay').classList.remove('hidden');
  }

  function hideTitleScreen() {
    $('title-overlay').classList.add('hidden');
  }

  function openGameMenu() {
    resetArmed = false;
    $('btn-menu-reset').textContent = 'Reset Sanctuary';
    $('menu-status-msg').textContent = '';
    $('game-menu-modal').classList.remove('hidden');
  }

  function closeGameMenu() {
    $('game-menu-modal').classList.add('hidden');
  }

  function openRenameModal(slimeId) {
    const slime = getState().slimes.find((s) => s.id === slimeId);
    if (!slime) return;
    pendingRenameId = slimeId;
    $('rename-input').value = slime.name;
    $('rename-modal').classList.remove('hidden');
    $('rename-input').focus();
    $('rename-input').select();
  }

  function closeRenameModal() {
    pendingRenameId = null;
    $('rename-modal').classList.add('hidden');
  }

  function renderDuties(state) {
    const expLv = dutyLevelFromXp(state.duties.expedition.xp);

    $('duty-grid').innerHTML = DUTY_ORDER.map((id) => {
      const def = DUTIES[id];
      const lv = dutyLevelFromXp(state.duties[id].xp);
      const prevXp = xpForDutyLevel(lv);
      const nextXp = xpForDutyLevel(lv + 1);
      const xpPct = Math.min(100, ((state.duties[id].xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100);
      const active = state.activeFocus === id;

      const biomePicker = id === 'expedition'
        ? `
          <div class="biome-select-wrap" data-no-focus-toggle="1">
            <select id="select-biome" class="mini-select" style="width:100%;" aria-label="Wild Expedition Biome">
              ${BIOMES.map((b) => {
                const locked = state.renown < b.reqRenown || expLv < b.reqExpLv;
                return `<option value="${b.id}" ${state.activeBiomeId === b.id ? 'selected' : ''} ${locked ? 'disabled' : ''}>${escapeHtml(b.name)}${locked ? ` (Renown ${b.reqRenown}, Lv ${b.reqExpLv})` : ''}</option>`;
              }).join('')}
            </select>
          </div>
        `
        : '';

      return `
        <div class="duty-card ${active ? 'active' : ''}" data-duty-id="${id}" role="button" tabindex="0">
          <span class="duty-icon-ring" aria-hidden="true">${DUTY_ICONS[id] || ''}</span>
          <div class="duty-name">${escapeHtml(def.name)}</div>
          <span class="duty-lv mono" id="duty-lv-${id}">Lv ${lv}</span>
          <div class="duty-desc">${escapeHtml(def.description)}</div>
          ${biomePicker}
          <div class="duty-bars">
            <div class="track" title="Duty XP"><div class="fill fill-cobalt" id="duty-xp-${id}" style="width:${xpPct.toFixed(1)}%"></div></div>
            ${active ? `<div class="track" title="Current Cycle"><div class="fill fill-warm" id="duty-act-bar"></div></div>` : ''}
          </div>
          <div class="duty-switch-row">
            <span>${active ? 'Active Duty' : 'Focus Here'}</span>
            <span class="toggle-pill" aria-hidden="true"></span>
          </div>
        </div>
      `;
    }).join('');

    for (const card of $('duty-grid').querySelectorAll('[data-duty-id]')) {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-no-focus-toggle]')) return;
        actions.onSetFocus(card.dataset.dutyId);
      });
    }

    const biomeSel = $('select-biome');
    if (biomeSel) {
      biomeSel.addEventListener('change', (e) => actions.onSetBiome(e.target.value));
    }
  }

  function renderPark(state) {
    $('ticket-pills').innerHTML = TICKET_TIERS.map((t) => `
      <button type="button" class="ticket-btn ${state.ticketTierId === t.id ? 'active' : ''}" data-ticket-id="${t.id}" title="${escapeHtml(t.note)}">
        ${escapeHtml(t.label)} $${t.price}
      </button>
    `).join('');

    for (const btn of $('ticket-pills').querySelectorAll('[data-ticket-id]')) {
      btn.addEventListener('click', () => actions.onSetTicketTier(btn.dataset.ticketId));
    }

    $('btn-feed-snacks').disabled = state.snacks <= 0;
    $('btn-feed-snacks').textContent = state.snackBuffHours > 0
      ? `Snacks Active (${state.snackBuffHours} hr)`
      : `Serve Snacks (${state.snacks})`;

    $('enclosure-grid').innerHTML = HABITATS.map((hab) => {
      const enc = state.enclosures[hab.id];
      if (!enc.unlocked) {
        const canUnlock = state.gold >= hab.unlockCost && state.renown >= hab.reqRenown;
        return `
          <div class="enclosure-card locked" data-enclosure-card="${hab.id}">
            <div class="habitat-stage">
              ${renderHabitatBackdrop(hab.id, 1)}
              <span class="stage-empty">Locked · Requires ${hab.reqRenown} Renown</span>
            </div>
            <div class="enclosure-body">
              <div class="enclosure-top">
                <span class="enclosure-name">${escapeHtml(hab.name)}</span>
                <button type="button" class="gbtn gbtn-primary gbtn-sm" data-unlock-hab="${hab.id}" ${canUnlock ? '' : 'disabled'}>
                  Build $${hab.unlockCost}
                </button>
              </div>
              <div class="panel-sub">Best for: ${escapeHtml(hab.preferredLabel)}</div>
            </div>
          </div>
        `;
      }

      const ev = evaluateEnclosure(state, hab.id);
      const fenceCost = enc.fenceLevel < 3 ? hab.fenceUpgradeCosts[enc.fenceLevel] : null;
      const slotCost = enc.capacity < hab.maxSlots ? hab.slotUpgradeCost : null;

      const stageSlimes = ev.slimes.length > 0
        ? ev.slimes.map((s) => `
            <div class="stage-slime">
              ${renderSlimeSvg(s, 60)}
              <span class="stage-slime-label">${escapeHtml(s.name)} · M${maturityLevelFromXp(s.maturityXp)}</span>
              ${s.escaped ? `<button type="button" class="gbtn gbtn-xs gbtn-warm" data-recall-id="${s.id}" style="margin-top:3px;">Recall!</button>` : ''}
            </div>
          `).join('')
        : '<span class="stage-empty">Assign slimes in the Slime Roster tab</span>';

      const synChips = ev.synergies.length > 0
        ? `<div class="synergy-chips">${ev.synergies.map((txt) => `<span class="synergy-chip">${escapeHtml(txt)}</span>`).join('')}</div>`
        : `<div class="panel-sub">Best for: ${escapeHtml(hab.preferredLabel)}</div>`;

      return `
        <div class="enclosure-card" data-enclosure-card="${hab.id}">
          <div class="habitat-stage">
            ${renderHabitatBackdrop(hab.id, enc.fenceLevel)}
            ${stageSlimes}
          </div>
          <div class="enclosure-body">
            <div class="enclosure-top">
              <span class="enclosure-name">${escapeHtml(hab.name)}</span>
              <span class="soft-badge mono">${ev.slimes.length}/${enc.capacity} · Appeal ${ev.totalAppeal} · ${ev.avgHappiness}% Happy</span>
            </div>
            ${synChips}
            <div class="enclosure-foot">
              <span class="mono">Fence Lv ${enc.fenceLevel} · Upkeep -$${ev.upkeep}/hr</span>
              <div style="display:flex;gap:6px;">
                ${fenceCost !== null ? `<button type="button" class="gbtn gbtn-xs gbtn-cream" data-fence-hab="${hab.id}" ${state.gold >= fenceCost ? '' : 'disabled'}>Fence Lv${enc.fenceLevel + 1} ($${fenceCost})</button>` : ''}
                ${slotCost !== null ? `<button type="button" class="gbtn gbtn-xs gbtn-cream" data-slot-hab="${hab.id}" ${state.gold >= slotCost ? '' : 'disabled'}>+1 Slot ($${slotCost})</button>` : ''}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    for (const btn of $('enclosure-grid').querySelectorAll('[data-unlock-hab]')) {
      btn.addEventListener('click', () => actions.onUnlockEnclosure(btn.dataset.unlockHab));
    }
    for (const btn of $('enclosure-grid').querySelectorAll('[data-fence-hab]')) {
      btn.addEventListener('click', () => actions.onUpgradeFence(btn.dataset.fenceHab));
    }
    for (const btn of $('enclosure-grid').querySelectorAll('[data-slot-hab]')) {
      btn.addEventListener('click', () => actions.onUpgradeCapacity(btn.dataset.slotHab));
    }
    for (const btn of $('enclosure-grid').querySelectorAll('[data-recall-id]')) {
      btn.addEventListener('click', () => actions.onRecallSlime(btn.dataset.recallId));
    }
  }

  function renderSynthesis(state) {
    const researchLv = dutyLevelFromXp(state.duties.research.xp);
    $('synth-mastery-badge').textContent = `Study Lv ${researchLv}`;

    const eligible = state.slimes.filter((s) => !s.favorite);
    const buildOptions = (selectedId, excludeId) => {
      const opts = ['<option value="">— Select Slime —</option>'];
      for (const s of eligible) {
        if (s.id === excludeId) continue;
        const sp = SPECIES_BY_ID[s.speciesId];
        const rar = RARITY_BY_ID[s.rarityId];
        const mat = maturityLevelFromXp(s.maturityXp);
        opts.push(`<option value="${s.id}" ${selectedId === s.id ? 'selected' : ''}>${escapeHtml(s.name)} (Gen ${s.generation} ${rar.name} ${sp.shortName} · M${mat})</option>`);
      }
      return opts.join('');
    };

    $('select-parent-a').innerHTML = buildOptions(state.synthSlotA, state.synthSlotB);
    $('select-parent-b').innerHTML = buildOptions(state.synthSlotB, state.synthSlotA);
    $('chk-synth-snack').checked = state.synthUseSnack;
    $('chk-synth-snack').disabled = state.snacks <= 0 && !state.synthUseSnack;

    const pA = state.slimes.find((s) => s.id === state.synthSlotA);
    const pB = state.slimes.find((s) => s.id === state.synthSlotB);
    const prev = previewSynthesis(state, pA, pB, researchLv, state.synthUseSnack && state.snacks > 0);
    const box = $('synth-preview');

    if (!prev) {
      box.className = 'synth-preview';
      box.innerHTML = `
        ${renderMysterySlimeSvg(62)}
        <div class="synth-preview-info">
          <div class="synth-preview-title">Select 2 non-favorited slimes to preview Synthesis</div>
          <div>Fusing raises Generation (Gen N+1), inherits Gel &amp; Core traits, and can unlock hidden Pedigree Hybrids!</div>
        </div>
      `;
      $('btn-synthesize').disabled = true;
      $('btn-synthesize').textContent = 'Synthesize Gen N+1';
      return;
    }

    const gelNames = prev.gelChoices.map((g) => GEL_BY_ID[g].short).join(' / ');
    const coreNames = prev.coreChoices.map((c) => CORE_BY_ID[c].short).join(' / ');
    const previewArt = prev.isCombo && !prev.comboDiscovered
      ? renderMysterySlimeSvg(68)
      : renderSlimeSvg({
          id: 'synth_preview',
          speciesId: prev.isCombo ? SPECIES.find((s) => s.name === prev.resultSpeciesLabel)?.id || pA.speciesId : pA.speciesId,
          gelId: pA.gelId,
          coreId: pA.coreId,
          temperamentId: pA.temperamentId,
          rarityId: pA.rarityId,
        }, 68);

    box.className = `synth-preview ${prev.isCombo ? 'combo' : ''}`;
    box.innerHTML = `
      ${previewArt}
      <div class="synth-preview-info">
        <div class="synth-preview-title">Gen ${prev.nextGen} · ${escapeHtml(prev.resultSpeciesLabel)}</div>
        ${prev.comboHint ? `<div style="color:#a65516;font-weight:800;margin-bottom:3px;">${escapeHtml(prev.comboHint)}</div>` : ''}
        <div>Inherited Gel: <strong>${escapeHtml(gelNames)}</strong> · Core: <strong>${escapeHtml(coreNames)}</strong></div>
        <div>Rarity Mutation Odds: <strong class="mono">${Math.round(prev.mutationOdds * 100)}%</strong> (Parents fuse into 1 stronger offspring)</div>
      </div>
    `;
    $('btn-synthesize').disabled = false;
    $('btn-synthesize').textContent = `Synthesize Gen ${prev.nextGen}`;
  }

  function renderRoster(state) {
    $('nursery-count').textContent = `${state.slimes.length} / ${SIM_CONFIG.maxNurseryCapacity}`;
    $('tab-roster-count').textContent = String(state.slimes.length);
    $('select-auto-rehome').value = String(state.autoRehomeMaxRank);

    const unlockedHabs = HABITATS.filter((h) => state.enclosures[h.id]?.unlocked);

    $('slime-roster').innerHTML = state.slimes.map((s) => {
      const sp = SPECIES_BY_ID[s.speciesId];
      const gel = GEL_BY_ID[s.gelId];
      const core = CORE_BY_ID[s.coreId];
      const temp = TEMPERAMENT_BY_ID[s.temperamentId];
      const rar = RARITY_BY_ID[s.rarityId];
      const mut = s.mutationId ? MUTATION_BY_ID[s.mutationId] : null;
      const matLv = maturityLevelFromXp(s.maturityXp);

      const encOptions = [
        `<option value="" ${!s.enclosureId ? 'selected' : ''}>Nursery (Unassigned)</option>`,
        ...unlockedHabs.map((h) => {
          const enc = state.enclosures[h.id];
          const count = state.slimes.filter((x) => x.enclosureId === h.id && x.id !== s.id).length;
          const full = count >= enc.capacity;
          return `<option value="${h.id}" ${s.enclosureId === h.id ? 'selected' : ''} ${full ? 'disabled' : ''}>${escapeHtml(h.name)}${full ? ' (Full)' : ''}</option>`;
        }),
      ].join('');

      return `
        <div class="slime-card ${s.rarityId}">
          ${renderSlimeSvg(s, 70)}
          <div>
            <div class="slime-head">
              <div>
                <span class="slime-name">${escapeHtml(s.name)}</span>
                <span class="panel-sub"> · ${escapeHtml(sp.shortName)} · Gen ${s.generation} · M${matLv}</span>
              </div>
              <span class="rarity-pill" style="background:${rar.color}">${escapeHtml(rar.name)}</span>
            </div>
            <div class="trait-line">
              <strong>${escapeHtml(gel.short)} Gel</strong> ·
              <strong>${escapeHtml(core.short)} Core</strong> ·
              <strong>${escapeHtml(temp.name)}</strong>
            </div>
            ${mut ? `<div class="red-text">★ ${escapeHtml(mut.name)}: ${escapeHtml(mut.redText)}</div>` : ''}
            <div class="slime-controls">
              <select class="mini-select" data-assign-id="${s.id}" aria-label="Assign ${escapeHtml(s.name)} to enclosure">${encOptions}</select>
              <button type="button" class="gbtn gbtn-xs ${s.favorite ? 'gbtn-warm' : 'gbtn-cream'}" data-fav-id="${s.id}">${s.favorite ? '★ Locked' : '☆ Lock'}</button>
              <button type="button" class="gbtn gbtn-xs gbtn-cream" data-name-id="${s.id}">${s.customNamed ? 'Rename' : 'Name'}</button>
              <button type="button" class="gbtn gbtn-xs gbtn-cream" data-rehome-id="${s.id}" ${s.favorite ? 'disabled' : ''}>Rehome</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    for (const sel of $('slime-roster').querySelectorAll('[data-assign-id]')) {
      sel.addEventListener('change', (e) => actions.onAssignEnclosure(sel.dataset.assignId, e.target.value || null));
    }
    for (const btn of $('slime-roster').querySelectorAll('[data-fav-id]')) {
      btn.addEventListener('click', () => actions.onToggleFavorite(btn.dataset.favId));
    }
    for (const btn of $('slime-roster').querySelectorAll('[data-name-id]')) {
      btn.addEventListener('click', () => openRenameModal(btn.dataset.nameId));
    }
    for (const btn of $('slime-roster').querySelectorAll('[data-rehome-id]')) {
      btn.addEventListener('click', () => actions.onRehomeSlime(btn.dataset.rehomeId));
    }
  }

  function renderPatrons(state) {
    const doneCount = Object.keys(state.completedCommissions).length;
    $('patron-count').textContent = `${doneCount} / ${PATRON_COMMISSIONS.length} Filled`;
    $('tab-patron-count').textContent = `${doneCount}/${PATRON_COMMISSIONS.length}`;

    const active = getActiveCommissions(state);
    if (active.length === 0) {
      $('patron-list').innerHTML = '<div class="panel-sub">All Ring 1 Patron Commissions fulfilled! You are a legendary Master Breeder.</div>';
      return;
    }

    $('patron-list').innerHTML = active.map((comm) => {
      const matching = state.slimes.find((s) => !s.favorite && matchesCommission(s, comm));
      return `
        <div class="patron-card">
          <div class="patron-top">
            <span class="patron-name">${escapeHtml(comm.patron)} — ${escapeHtml(comm.title)}</span>
            <span class="soft-badge mono">+$${comm.goldReward} · +${comm.renownReward} Renown</span>
          </div>
          <div class="patron-flavor">${escapeHtml(comm.flavor)}</div>
          <div class="patron-foot">
            <span>Spec: <strong>${escapeHtml(comm.reqLabel)}</strong></span>
            ${matching
              ? `<button type="button" class="gbtn gbtn-sm gbtn-primary" data-comm-id="${comm.id}" data-slime-id="${matching.id}">Deliver ${escapeHtml(matching.name)}</button>`
              : `<span class="panel-sub">No unlocked match yet</span>`}
          </div>
        </div>
      `;
    }).join('');

    for (const btn of $('patron-list').querySelectorAll('[data-comm-id]')) {
      btn.addEventListener('click', () => actions.onFulfillCommission(btn.dataset.commId, btn.dataset.slimeId));
    }
  }

  function renderCodex(state) {
    const found = Object.keys(state.codex).length;
    $('codex-count').textContent = `${found} / ${SPECIES.length}`;
    $('hdr-codex').textContent = `${found} / ${SPECIES.length}`;

    $('codex-grid').innerHTML = SPECIES.map((sp) => {
      const discovered = Boolean(state.codex[sp.id]);
      const icon = discovered
        ? renderSlimeSvg({
            id: `codex_${sp.id}`,
            speciesId: sp.id,
            gelId: 'pudding',
            coreId: 'bubble',
            temperamentId: 'docile',
            rarityId: 'common',
          }, 42)
        : renderMysterySlimeSvg(42);

      return `
        <div class="codex-item ${discovered ? 'discovered' : ''}">
          ${icon}
          <div>
            <div class="codex-name">${discovered ? escapeHtml(sp.name) : (sp.isHybrid ? '??? Hybrid' : '??? Wild')}</div>
            <div class="codex-perk">${discovered ? escapeHtml(sp.codexPerk) : 'Undiscovered species'}</div>
          </div>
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
    $('offline-banner-text').textContent =
      `Sanctuary report (${mins}m): ${summary.parkHours} Park Hours, ${summary.captured} captured, ${summary.goldDelta >= 0 ? '+' : ''}$${summary.goldDelta} gold, +${summary.renownDelta} renown.`;
    bar.classList.remove('hidden');
  }

  function syncFull() {
    const state = getState();
    lastDutySig = '';
    lastParkSig = '';
    lastRosterSig = '';
    lastSynthSig = '';
    lastPatronSig = '';
    lastCodexSig = '';
    lastFeedSig = '';
    renderDuties(state);
    renderPark(state);
    renderSynthesis(state);
    renderRoster(state);
    renderPatrons(state);
    renderCodex(state);
    renderLive();
  }

  function renderLive() {
    const state = getState();
    const econ = evaluateParkEconomy(state);
    const tier = getRenownTier(state.renown);
    const cycleSec = getDutyCycleSec(state, state.activeFocus);
    const ratio = Math.min(1, state.focusProgressSec / cycleSec);

    // Compact HUD fast updates
    $('hdr-renown-tier').textContent = tier.title;
    $('hdr-park-hour').textContent = `· Hr ${state.stats.parkHours}`;
    $('hdr-gold').textContent = `$${state.gold.toLocaleString()}`;
    $('hdr-renown').textContent = state.renown.toLocaleString();
    $('hdr-snacks').textContent = state.snacks.toLocaleString();
    $('visitor-bubble').textContent = state.lastVisitorBubble;
    $('btn-pause').textContent = state.paused ? 'Resume' : 'Pause';

    $('focus-pct-txt').textContent = `${Math.round(ratio * 100)}%`;
    $('park-net-txt').textContent = `${econ.netProfit >= 0 ? '+' : ''}$${econ.netProfit} / hr`;
    $('hero-focus-label').textContent = DUTIES[state.activeFocus].name;
    $('focus-dial-arc').style.strokeDashoffset = (MINI_DIAL_CIRCUMFERENCE * (1 - ratio)).toFixed(2);

    // Park toolbar forecast strip
    $('econ-strip').innerHTML = `
      <span>Appeal <strong>${econ.totalAppeal}</strong> (×${econ.diversityMult.toFixed(2)})</span>
      <span>Visitors <strong>${econ.visitors}/hr</strong></span>
      <span>Tickets <strong>+$${econ.ticketRevenue}</strong></span>
      <span>Gift Blobs <strong>+$${econ.giftGold}</strong></span>
      <span>Upkeep <strong>-$${econ.upkeep}</strong></span>
      <span class="${econ.netProfit >= 0 ? 'good' : 'warn'}">Net ${econ.netProfit >= 0 ? '+' : ''}$${econ.netProfit}/hr</span>
      ${econ.priceTooHigh ? `<span class="warn">· Tickets steep!</span>` : ''}
    `;

    // Fast duty XP & action bars
    for (const id of DUTY_ORDER) {
      const lv = dutyLevelFromXp(state.duties[id].xp);
      const prevXp = xpForDutyLevel(lv);
      const nextXp = xpForDutyLevel(lv + 1);
      const lvEl = $(`duty-lv-${id}`);
      const xpEl = $(`duty-xp-${id}`);
      if (lvEl) lvEl.textContent = `Lv ${lv}`;
      if (xpEl) xpEl.style.width = `${Math.min(100, ((state.duties[id].xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100).toFixed(1)}%`;
    }
    const actBar = $('duty-act-bar');
    if (actBar) actBar.style.width = `${(ratio * 100).toFixed(1)}%`;

    // Structural diffs
    const expLv = dutyLevelFromXp(state.duties.expedition.xp);
    const dutySig = `${state.activeFocus}:${state.activeBiomeId}:${expLv}:${Math.floor(state.renown / 10)}`;
    const parkSig = `${state.ticketTierId}:${state.snacks}:${state.snackBuffHours}:${Math.floor(state.gold / 20)}:${state.slimes.map((s) => `${s.id}:${s.enclosureId}:${s.escaped}:${maturityLevelFromXp(s.maturityXp)}`).join(',')}:${JSON.stringify(state.enclosures)}`;
    const rosterSig = `${state.autoRehomeMaxRank}:${state.slimes.map((s) => `${s.id}:${s.name}:${s.enclosureId}:${s.favorite}:${maturityLevelFromXp(s.maturityXp)}`).join(',')}`;
    const synthSig = `${state.synthSlotA}:${state.synthSlotB}:${state.synthUseSnack}:${state.snacks}:${rosterSig}:${Object.keys(state.codex).length}`;
    const patronSig = `${Object.keys(state.completedCommissions).join(',')}:${rosterSig}`;
    const codexSig = Object.keys(state.codex).sort().join(',');

    if (dutySig !== lastDutySig) {
      lastDutySig = dutySig;
      renderDuties(state);
    }
    if (parkSig !== lastParkSig) {
      lastParkSig = parkSig;
      renderPark(state);
    }
    if (rosterSig !== lastRosterSig) {
      lastRosterSig = rosterSig;
      renderRoster(state);
    }
    if (synthSig !== lastSynthSig) {
      lastSynthSig = synthSig;
      renderSynthesis(state);
    }
    if (patronSig !== lastPatronSig) {
      lastPatronSig = patronSig;
      renderPatrons(state);
    }
    if (codexSig !== lastCodexSig) {
      lastCodexSig = codexSig;
      renderCodex(state);
    }

    const feedSig = `${state.feed.length}:${state.feed[0]?.hour || 0}:${state.feed[0]?.text || ''}`;
    if (feedSig !== lastFeedSig) {
      lastFeedSig = feedSig;
      $('feed-log').innerHTML = state.feed
        .map((row) => `<div class="feed-row ${row.tone}"><span class="stamp">[Hr ${row.hour}]</span>${escapeHtml(row.text)}</div>`)
        .join('');
    }
  }

  // Bind Title Screen & Game Menu Controls
  $('btn-title-continue').addEventListener('click', () => {
    hideTitleScreen();
    actions.onResumeFromMenu();
  });
  $('btn-title-new').addEventListener('click', () => {
    actions.onStartNewGame();
    hideTitleScreen();
  });
  $('btn-title-guide').addEventListener('click', () => {
    $('title-guide').classList.toggle('hidden');
  });

  $('btn-open-menu').addEventListener('click', () => openGameMenu());
  $('btn-close-menu').addEventListener('click', () => closeGameMenu());
  $('btn-menu-resume').addEventListener('click', () => closeGameMenu());
  $('btn-menu-save').addEventListener('click', () => {
    actions.onManualSave();
    $('menu-status-msg').textContent = 'Saved!';
  });
  $('btn-menu-title').addEventListener('click', () => {
    closeGameMenu();
    actions.onManualSave();
    showTitleScreen(true);
  });
  $('btn-export-save').addEventListener('click', () => {
    $('save-code-box').value = actions.onExportSave();
    $('save-code-box').select();
    $('menu-status-msg').textContent = 'Save code exported.';
  });
  $('btn-import-save').addEventListener('click', () => {
    const ok = actions.onImportSave($('save-code-box').value);
    $('menu-status-msg').textContent = ok ? 'Save imported!' : 'Invalid save code.';
    if (ok) closeGameMenu();
  });
  $('btn-menu-reset').addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      $('btn-menu-reset').textContent = 'Click again to confirm';
      return;
    }
    resetArmed = false;
    $('btn-menu-reset').textContent = 'Reset Sanctuary';
    actions.onReset();
    closeGameMenu();
  });

  // Inline Rename Modal
  $('btn-cancel-rename').addEventListener('click', () => closeRenameModal());
  $('btn-confirm-rename').addEventListener('click', () => {
    if (pendingRenameId) {
      actions.onNameStrain(pendingRenameId, $('rename-input').value);
    }
    closeRenameModal();
  });
  $('rename-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && pendingRenameId) {
      actions.onNameStrain(pendingRenameId, $('rename-input').value);
      closeRenameModal();
    } else if (e.key === 'Escape') {
      closeRenameModal();
    }
  });

  // Esc key toggles In-Game Menu
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('rename-modal').classList.contains('hidden')) {
      closeRenameModal();
    } else if (!$('game-menu-modal').classList.contains('hidden')) {
      closeGameMenu();
    } else if ($('title-overlay').classList.contains('hidden')) {
      openGameMenu();
    }
  });

  // Bind HUD, Tabs, and Gameplay Controls
  $('btn-pause').addEventListener('click', () => actions.onTogglePause());
  $('btn-sim-15m').addEventListener('click', () => actions.onSimulateTime(15 * 60));
  $('btn-dismiss-offline').addEventListener('click', () => renderOfflineBanner(null));
  $('btn-feed-snacks').addEventListener('click', () => actions.onFeedSnacks());
  $('hud-duty-chip').addEventListener('click', () => setActiveTab('duties'));
  $('select-parent-a').addEventListener('change', (e) => actions.onSetSynthSlot('A', e.target.value || null));
  $('select-parent-b').addEventListener('change', (e) => actions.onSetSynthSlot('B', e.target.value || null));
  $('chk-synth-snack').addEventListener('change', () => actions.onToggleSynthSnack());
  $('btn-synthesize').addEventListener('click', () => actions.onSynthesize());
  $('select-auto-rehome').addEventListener('change', (e) => actions.onSetAutoRehome(e.target.value));

  for (const tab of $('game-tabs').querySelectorAll('[data-tab]')) {
    tab.addEventListener('click', () => setActiveTab(tab.dataset.tab));
  }

  // Initialize Live Isometric Park Diorama Canvas
  const parkCanvas = $('park-canvas');
  if (parkCanvas) {
    createParkCanvasController(parkCanvas, getState, {
      onSelectEnclosure(habitatId) {
        const state = getState();
        if (!state.enclosures[habitatId]?.unlocked) {
          actions.onUnlockEnclosure(habitatId);
        }
        setActiveTab('enclosures');
        for (const el of $('enclosure-grid').querySelectorAll('[data-enclosure-card]')) {
          el.classList.toggle('selected', el.dataset.enclosureCard === habitatId);
        }
        const target = $('enclosure-grid').querySelector(`[data-enclosure-card="${habitatId}"]`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      },
      onRecallSlime(slimeId) {
        actions.onRecallSlime(slimeId);
      },
    });
  }

  return { syncFull, renderLive, renderOfflineBanner, showTitleScreen, hideTitleScreen };
}
