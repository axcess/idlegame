// UI layer for Vault Idle vertical-slice prototype.
// Separates structural re-renders from 100ms live metric/bar updates so controls never lose focus.

import { TICK_MS, LOST_LOOT_CAP, RARITY_ORDER, RARITIES, LAYER_META, ELEMENTS, MANUFACTURERS, WEAPON_TYPES, PART_SLOT_ORDER, WEAPON_PARTS, LICENSED_PARTS, LEGENDARY_SPECS, ZONES, ZONE_BY_ID, MAYHEM_TIERS, SCAVENGING_NODES, SCAVENGING_NODE_BY_ID, MASTERY_POOL_CHECKPOINTS, FORGE_RECIPES, REP_KIT_TIERS, STIMS, ACTION_SKILL, FFYL_CONFIG, BIO_VAT_CONFIG, AUTO_SWAP_OPTIONS, MATERIAL_LABELS, xpForLevel, levelFromXp, getMasteryPoolBonus } from './data.js';
import { createInitialState, stepTick, computeCanIIdle, simulateOffline, equipItem, scrapLootItem, scrapAllNonLegendary, extractWeaponPart, previewTinkerWeapon, tinkerWeapon, forgeWeapon, digistructReplica, upgradeRepKit, craftStim, useStim, plantBioVat, selectZone, setMayhemLevel, setFocus, triggerManualActionSkill, setActionSkillMode, setAutoSwapMode, setLayerSlot, setScrapperRule, resetTelemetry, serializeState, deserializeState, canAccessZone, findPartDef, getPlayerMaxHp, getEquippedShieldStats, getRepKitTier, getUnlockedWeaponSlots } from './engine.js';

const STORAGE_KEY = 'vault_idle_proto_save_v1';

const VIEW_TITLES = {
  combat: 'Combat Arena',
  scavenging: 'Scavenging',
  loot: 'Lost Loot & Auto-Scrapper',
  gunsmith: 'Gunsmithing & Vault Codex',
  chemlab: 'Chem-Lab & Bio-Vats',
};

let state = loadState();
let currentView = 'combat';
let gunsmithTab = 'tinker'; // 'tinker' | 'extract' | 'forge' | 'codex'
let tinkerTarget = { where: 'loadout', index: 0 };
let tinkerSlot = 'barrel';
let tinkerChipId = '';
let pendingResetConfirm = false;
let lastRenderedKills = state.stats.totalKills;
let lastRenderedLootSig = getLootSig();
let lastRenderedUnlockSig = getUnlockSig();
let lastLogLen = 0;
let lastLogHead = '';
let toastTimer = null;

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(n) {
  const num = Number.isFinite(n) ? n : 0;
  if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (Math.abs(num) >= 1e4) return `${(num / 1e3).toFixed(1)}K`;
  return Math.round(num).toLocaleString();
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function weaponSvg(type) {
  if (type === 'shotgun') {
    return '<svg class="wc-icon" viewBox="0 0 36 20" fill="currentColor"><path d="M2 7h22v4H13l-2 5H7l1-5H2V7zm23 0h9v2h-9V7zm0 3h7v2h-7v-2z"/></svg>';
  }
  if (type === 'smg') {
    return '<svg class="wc-icon" viewBox="0 0 36 20" fill="currentColor"><path d="M3 6h21v5h-6l1 6h-3l-1-6h-5l-1 5H6l1-5H3V6zm22 1h8v2h-8V7z"/></svg>';
  }
  return '<svg class="wc-icon" viewBox="0 0 36 20" fill="currentColor"><path d="M6 6h20v4H14l-2 7H7l2-7H6V6zm20 1h5v2h-5V7z"/></svg>';
}

function getLootSig() {
  return `${state.lostLoot.length}:${state.lostLoot[0]?.id || ''}:${state.lostLoot[state.lostLoot.length - 1]?.id || ''}`;
}

function getUnlockSig() {
  return JSON.stringify(state.unlocks);
}

function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, serializeState(state));
    const el = $('save-status');
    if (el) el.textContent = `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = deserializeState(raw);
    if (parsed) {
      const elapsedSec = Math.floor((Date.now() - (parsed.lastSavedAt || Date.now())) / 1000);
      if (elapsedSec >= 60) {
        simulateOffline(parsed, Math.min(elapsedSec, 8 * 3600));
      }
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return createInitialState();
}

function getNextUnlockText() {
  if (!state.unlocks.relayYard) {
    return `${state.zoneKills.dustbowl || 0}/8 Dustbowl kills or Combat Lv ${levelFromXp(state.skills.combat.xp)}/3 → Relay Yard, Slot 2 & Gunsmithing`;
  }
  if (!state.unlocks.foundry) {
    return `${state.zoneKills.relay_yard || 0}/12 Relay kills or Combat Lv ${levelFromXp(state.skills.combat.xp)}/6 → Foundry, Slot 3, Auto-Swap & Chem-Lab`;
  }
  if (!state.unlocks.kraggBoss) {
    return `${state.zoneKills.foundry || 0}/12 Foundry kills or Combat Lv ${levelFromXp(state.skills.combat.xp)}/9 → Foreman Kragg Boss Arena`;
  }
  if (!state.unlocks.mayhem) {
    return 'Defeat Foreman Kragg once → Weapon Slot 4 & Mayhem 1–3';
  }
  return 'All Act 1 systems unlocked. Chase Dedicated Legendaries & Mayhem 3!';
}

function renderSidebar() {
  const combatLv = levelFromXp(state.skills.combat.xp);
  const scavLv = levelFromXp(state.skills.scavenging.xp);
  const gsLv = levelFromXp(state.skills.gunsmith.xp);
  const chemLv = levelFromXp(state.skills.chemlab.xp);

  $('sidebar-combat-lv').textContent = `LV ${combatLv}`;
  $('meta-combat').textContent = `Lv ${combatLv}`;
  $('meta-scavenging').textContent = `Lv ${scavLv}`;
  $('meta-gunsmith').textContent = `Lv ${gsLv}`;
  $('meta-chemlab').textContent = `Lv ${chemLv}`;

  const lootMeta = $('meta-loot');
  lootMeta.textContent = `${state.lostLoot.length}/${LOST_LOOT_CAP}`;
  lootMeta.classList.toggle('alert', state.lostLoot.some((i) => i.rarity === 'legendary'));

  $('nav-gunsmith').classList.toggle('hidden', !state.unlocks.gunsmith);
  $('nav-chemlab').classList.toggle('hidden', !state.unlocks.chemLab);

  for (const btn of document.querySelectorAll('#nav-list .nav-btn')) {
    btn.classList.toggle('active', btn.dataset.view === currentView);
  }

  $('view-heading').textContent = VIEW_TITLES[currentView] || 'Vault Idle';
  $('next-unlock-text').textContent = getNextUnlockText();

  const focusLabel = state.focus === 'scavenging'
    ? `Scavenging — ${(SCAVENGING_NODE_BY_ID[state.skills.scavenging.activeNodeId] || SCAVENGING_NODES[0]).name}`
    : `Combat — ${(ZONE_BY_ID[state.combat.zoneId] || ZONES[0]).name}${state.combat.mayhemLevel > 0 ? ` (M${state.combat.mayhemLevel})` : ''}`;
  $('active-focus-label').textContent = focusLabel;
}

function renderTinkerPips(weapon) {
  if (weapon.isReplica) return '<span class="tinker-pips">Replica (0 Tinkers)</span>';
  const max = weapon.maxTinkers || 0;
  if (max <= 0) return '<span class="tinker-pips">No Tinkers</span>';
  const used = weapon.tinkersUsed || 0;
  let pips = '';
  for (let i = 0; i < max; i += 1) {
    pips += `<span class="pip ${i < used ? 'used' : 'available'}" title="${i < used ? 'Tinkered' : 'Available'}"></span>`;
  }
  return `<span class="tinker-pips">${pips} ${max - used}/${max} Tinker</span>`;
}

function renderWeaponCardHtml(weapon, opts = {}) {
  const rar = RARITIES[weapon.rarity] || RARITIES.common;
  const mfr = MANUFACTURERS[weapon.manufacturer] || MANUFACTURERS.jakobs;
  const el = ELEMENTS[weapon.element] || ELEMENTS.kinetic;
  const wType = WEAPON_TYPES[weapon.type] || WEAPON_TYPES.pistol;
  const lic = weapon.licensedPart ? LICENSED_PARTS[weapon.licensedPart] : null;
  const isLeg = weapon.rarity === 'legendary';

  const cardClasses = [
    'weapon-card',
    opts.activeSlot ? 'active-slot' : '',
    isLeg ? 'legendary-card' : '',
  ].filter(Boolean).join(' ');

  return `
    <div class="${cardClasses}" style="--rarity-color:${rar.color}">
      <div class="wc-header">
        <div>
          <div class="wc-title">${escapeHtml(weapon.name)}</div>
          <div class="wc-sub">
            <span style="color:${mfr.color};font-weight:800;">${escapeHtml(mfr.name)}</span>
            <span>Lv ${weapon.level} ${escapeHtml(wType.label)}</span>
          </div>
        </div>
        ${weaponSvg(weapon.type)}
      </div>
      <div class="wc-tags">
        <span class="chip" style="color:${el.color};border-color:#08090b;">${el.short}${weapon.dualElement ? `/${ELEMENTS[weapon.dualElement].short}` : ''}</span>
        <span class="chip" style="color:${mfr.color};">${escapeHtml(mfr.gimmickLabel)}</span>
        ${lic ? `<span class="chip" style="color:${lic.color};">Lic: ${escapeHtml(lic.short)}</span>` : ''}
      </div>
      <div class="wc-stats">
        <div class="wc-stat"><span>Eff. DPS</span><strong>${fmtNum(weapon.dps)}</strong></div>
        <div class="wc-stat"><span>Damage</span><strong>${weapon.damage}${weapon.pellets > 1 ? `×${weapon.pellets}` : ''}</strong></div>
        <div class="wc-stat"><span>Crit</span><strong>${Math.round(weapon.critChance * 100)}%</strong></div>
        <div class="wc-stat"><span>RPM</span><strong>${weapon.fireRate}</strong></div>
        <div class="wc-stat"><span>Mag</span><strong>${weapon.magSize}</strong></div>
        <div class="wc-stat"><span>Reload</span><strong>${weapon.reloadSec}s</strong></div>
      </div>
      ${weapon.redText ? `<div class="wc-redtext">"${escapeHtml(weapon.redText)}"</div>` : ''}
      ${weapon.effectSummary ? `<div class="wc-effect">${escapeHtml(weapon.effectSummary)}</div>` : ''}
      <div class="controls-row" style="justify-content:space-between;">
        ${renderTinkerPips(weapon)}
        <span class="small muted tabular">Score ${fmtNum(weapon.score)}</span>
      </div>
      ${opts.actionsHtml ? `<div class="wc-actions">${opts.actionsHtml}</div>` : ''}
    </div>
  `;
}

function renderShieldCardHtml(shield, actionsHtml = '') {
  const rar = RARITIES[shield.rarity] || RARITIES.common;
  return `
    <div class="shield-card" style="--rarity-color:${rar.color}">
      <div class="wc-header">
        <div>
          <div class="wc-title" style="color:${rar.color}">${escapeHtml(shield.name)}</div>
          <div class="wc-sub"><span>Lv ${shield.level} ${escapeHtml(shield.archetype.toUpperCase())} Shield</span></div>
        </div>
        <span class="chip chip-shield">SHD</span>
      </div>
      <div class="wc-stats">
        <div class="wc-stat"><span>Capacity</span><strong>${fmtNum(shield.capacity)}</strong></div>
        <div class="wc-stat"><span>Recharge</span><strong>${shield.rechargeRate}/s</strong></div>
        <div class="wc-stat"><span>Delay</span><strong>${shield.rechargeDelaySec}s</strong></div>
      </div>
      <div class="wc-effect">${escapeHtml(shield.effect)}${shield.novaDmg ? ` (${shield.novaDmg} ${shield.novaElement} nova)` : ''}</div>
      ${actionsHtml ? `<div class="wc-actions">${actionsHtml}</div>` : ''}
    </div>
  `;
}

// --- Combat View ---

function renderCombatView() {
  const idle = computeCanIIdle(state);
  const maxSlots = getUnlockedWeaponSlots(state);
  const statusCls = idle.status === 'SAFE' ? 'safe' : idle.status === 'RISKY' ? 'risky' : 'unsafe';
  const statusText = idle.status === 'SAFE' ? '100% SAFE' : idle.status === 'RISKY' ? 'FFYL-DEPENDENT' : 'UNSAFE';

  const zoneCards = ZONES.map((z) => {
    const unlocked = canAccessZone(state, z.id);
    const selected = state.combat.zoneId === z.id;
    const layers = z.layersLabel.map((l) => `<span class="chip chip-${l}">${LAYER_META[l].label}</span>`).join('');
    return `
      <button type="button" class="zone-card ${selected ? 'selected' : ''}" id="zone-select-${z.id}" data-zone="${z.id}" ${unlocked ? '' : 'disabled'}>
        <div class="zone-top">
          <span class="zone-name">${escapeHtml(z.name)}</span>
          <span class="zone-lvl">${escapeHtml(z.levelLabel)}</span>
        </div>
        <div class="zone-layers">
          ${z.isBossZone ? '<span class="chip chip-boss">BOSS</span>' : ''}
          ${layers}
        </div>
        <div class="small muted">${unlocked ? escapeHtml(z.summary) : `Locked: ${escapeHtml(z.unlockText)}`}</div>
        <div class="small tabular muted">Kills: ${fmtNum(state.zoneKills[z.id] || 0)}</div>
      </button>
    `;
  }).join('');

  const mayhemHtml = state.unlocks.mayhem
    ? `
      <div class="controls-row">
        <span class="small muted">Mayhem:</span>
        <select id="mayhem-select" class="select-ctrl" aria-label="Mayhem difficulty">
          ${MAYHEM_TIERS.map((m) => `<option value="${m.level}" ${state.combat.mayhemLevel === m.level ? 'selected' : ''}>${escapeHtml(m.label)} (${m.xpMult}x XP)</option>`).join('')}
        </select>
      </div>`
    : `<span class="small muted">Clear Foreman Kragg to unlock Mayhem 1–3</span>`;

  const slotCards = [];
  for (let i = 0; i < 4; i += 1) {
    if (i >= maxSlots) {
      const req = i === 1 ? 'Zone 2 (8 Dustbowl kills / Lv 3)' : i === 2 ? 'Zone 3 (12 Relay kills / Lv 6)' : 'Defeat Foreman Kragg';
      slotCards.push(`<div class="weapon-card empty-slot"><strong>Slot ${i + 1} Locked</strong><span>${req}</span></div>`);
    } else if (!state.loadout[i]) {
      slotCards.push(`<div class="weapon-card empty-slot"><strong>Slot ${i + 1} Empty</strong><span>Equip a gun from Lost Loot</span></div>`);
    } else {
      const w = state.loadout[i];
      const tinkerBtn = state.unlocks.gunsmith && !w.isReplica && w.tinkersUsed < w.maxTinkers
        ? `<button type="button" class="btn btn-sm" data-goto-tinker-slot="${i}">Tinker</button>`
        : '';
      const lockBtn = state.combat.autoSwapMode === 'manual' && state.combat.activeSlot !== i
        ? `<button type="button" class="btn btn-sm btn-primary" data-set-active-slot="${i}">Use Now</button>`
        : '';
      slotCards.push(renderWeaponCardHtml(w, {
        activeSlot: state.combat.activeSlot === i,
        actionsHtml: `${tinkerBtn}${lockBtn}<span class="small muted" style="margin-left:auto;align-self:center;">Slot ${i + 1}</span>`,
      }));
    }
  }

  const swapRuleControls = state.unlocks.autoSwapRules && state.combat.autoSwapMode === 'custom'
    ? `
      <div class="swap-grid">
        ${['shield', 'armor', 'flesh'].map((layer) => `
          <div class="swap-cell">
            <span class="chip chip-${layer}">${LAYER_META[layer].label}</span>
            <select class="select-ctrl" id="swap-layer-${layer}" data-layer-slot="${layer}" aria-label="Weapon slot for ${layer}">
              ${Array.from({ length: maxSlots }, (_, idx) => `<option value="${idx}" ${state.combat.layerSlots[layer] === idx ? 'selected' : ''}>Slot ${idx + 1}${state.loadout[idx] ? `: ${escapeHtml(state.loadout[idx].name)}` : ''}</option>`).join('')}
            </select>
          </div>`).join('')}
      </div>`
    : '';

  const repTier = getRepKitTier(state);

  $('main-content').innerHTML = `
    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Act 1 Zones (Fixed Tier)</h3>
        ${mayhemHtml}
      </div>
      <div class="zone-strip">${zoneCards}</div>
    </section>

    <section class="idle-bar" aria-label="Can I Idle status">
      <div class="idle-status-group">
        <span class="idle-badge ${statusCls}" id="idle-status-badge">${statusText}</span>
        <span class="small muted" id="idle-reason">${escapeHtml(idle.reason)}</span>
      </div>
      <div class="idle-metrics tabular">
        <div class="idle-metric"><span>Kills/hr</span><strong id="idle-kills">${fmtNum(idle.estKillsPerHr)}</strong></div>
        <div class="idle-metric"><span>XP/hr</span><strong id="idle-xp">${fmtNum(idle.estXpPerHr)}</strong></div>
        <div class="idle-metric"><span>Cash/hr</span><strong id="idle-cash">$${fmtNum(idle.estCashPerHr)}</strong></div>
        <div class="idle-metric"><span>Avg TTK</span><strong id="idle-ttk">${idle.avgTtkSec}s</strong></div>
      </div>
    </section>

    <section class="arena-grid">
      <div class="combatant-box" id="player-box">
        <div class="combatant-head">
          <h3 class="combatant-name">Vault Hunter <span class="muted small tabular" id="player-lv-inline">Lv 1</span></h3>
          <span class="chip" id="player-focus-chip">${state.focus === 'combat' ? 'FIRING' : 'PAUSED (SCAVENGING)'}</span>
        </div>

        <div class="bar-row">
          <div class="bar-label"><span>Shield (${escapeHtml(state.equippedShield?.archetype || 'standard')})</span><span class="tabular" id="player-shield-txt">0 / 0</span></div>
          <div class="bar-track"><div class="bar-fill shield" id="player-shield-bar"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-label"><span>Health</span><span class="tabular" id="player-hp-txt">0 / 0</span></div>
          <div class="bar-track"><div class="bar-fill flesh" id="player-hp-bar"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-label"><span id="cadence-label">Magazine</span><span class="tabular" id="cadence-txt">0 / 0</span></div>
          <div class="bar-track thin"><div class="bar-fill reload" id="cadence-bar"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-label"><span>Combat XP</span><span class="tabular" id="combat-xp-txt">0 / 120</span></div>
          <div class="bar-track thin"><div class="bar-fill xp" id="combat-xp-bar"></div></div>
        </div>

        <div class="controls-row">
          <button type="button" class="btn btn-sm btn-primary" id="btn-action-skill">${escapeHtml(ACTION_SKILL.name)}</button>
          <button type="button" class="btn btn-sm" id="btn-action-mode">${state.combat.actionSkillMode === 'auto' ? 'Skill: AUTO' : 'Skill: MANUAL'}</button>
          <span class="small muted tabular" id="repkit-readout">${escapeHtml(repTier.name)}: ${state.combat.repKitCharges}/${repTier.maxCharges}</span>
          <label class="threshold-label">
            Auto-Heal <input type="range" id="repkit-threshold" min="20" max="85" step="5" value="${Math.round((state.combat.repKitThreshold || 0.5) * 100)}" />
            <span class="tabular" id="repkit-thresh-val">${Math.round((state.combat.repKitThreshold || 0.5) * 100)}%</span>
          </label>
        </div>

        <div class="bar-row hidden" id="ffyl-wrap">
          <div class="bar-label"><span style="color:#ff8080;">FIGHT FOR YOUR LIFE (+50% RPM)</span><span class="tabular" id="ffyl-txt">6.0s</span></div>
          <div class="bar-track thin"><div class="bar-fill flesh" id="ffyl-bar"></div></div>
        </div>
        <div class="small muted tabular" id="ffyl-cd-txt">FFYL Ready (60s CD)</div>
      </div>

      <div class="combatant-box" id="enemy-box">
        <div class="combatant-head">
          <h3 class="combatant-name" id="enemy-name">Waiting...</h3>
          <span class="zone-lvl tabular" id="enemy-lv">Lv 1</span>
        </div>

        <div class="bar-row" id="enemy-shield-row">
          <div class="bar-label"><span>Shield (Weak: Shock)</span><span class="tabular" id="enemy-shield-txt">0 / 0</span></div>
          <div class="bar-track"><div class="bar-fill shield" id="enemy-shield-bar"></div></div>
        </div>
        <div class="bar-row" id="enemy-armor-row">
          <div class="bar-label"><span>Armor (Weak: Corrosive)</span><span class="tabular" id="enemy-armor-txt">0 / 0</span></div>
          <div class="bar-track"><div class="bar-fill armor" id="enemy-armor-bar"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-label"><span>Flesh (Weak: Incendiary)</span><span class="tabular" id="enemy-flesh-txt">0 / 0</span></div>
          <div class="bar-track"><div class="bar-fill flesh" id="enemy-flesh-bar"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-label"><span>Enemy Attack</span><span class="tabular" id="enemy-atk-txt">0 dmg</span></div>
          <div class="bar-track thin"><div class="bar-fill enemy-atk" id="enemy-atk-bar"></div></div>
        </div>

        <div class="status-pills" id="enemy-status-pills"></div>
        <div class="small muted" id="retreat-banner"></div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Equipped Loadout (${maxSlots}/4 Slots) &amp; Auto-Swap</h3>
        <div class="controls-row">
          <span class="small muted">Swap Rule:</span>
          <select id="autoswap-select" class="select-ctrl" aria-label="Auto-swap mode">
            ${AUTO_SWAP_OPTIONS.filter((o) => o.id !== 'custom' || state.unlocks.autoSwapRules).map((o) => `<option value="${o.id}" ${state.combat.autoSwapMode === o.id ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="loadout-grid">${slotCards.join('')}</div>
      ${swapRuleControls}
      <div style="margin-top:12px;">
        <div class="small muted" style="margin-bottom:6px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Equipped Shield</div>
        ${renderShieldCardHtml(state.equippedShield)}
      </div>
    </section>

    <section class="telemetry-grid">
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">DPS Breakdown</h3>
          <button type="button" class="btn btn-sm" id="btn-reset-telemetry">Reset</button>
        </div>
        <div class="dps-stack">
          <div class="dps-seg dps-direct" id="seg-direct" style="width:25%"></div>
          <div class="dps-seg dps-crit" id="seg-crit" style="width:25%"></div>
          <div class="dps-seg dps-dot" id="seg-dot" style="width:25%"></div>
          <div class="dps-seg dps-sticky" id="seg-sticky" style="width:25%"></div>
        </div>
        <div class="dps-legend tabular">
          <div class="dps-legend-item"><span><i class="dot-swatch dps-direct"></i>Direct</span><strong id="val-direct">0%</strong></div>
          <div class="dps-legend-item"><span><i class="dot-swatch dps-crit"></i>Crit / Ricochet</span><strong id="val-crit">0%</strong></div>
          <div class="dps-legend-item"><span><i class="dot-swatch dps-dot"></i>Elemental DoT</span><strong id="val-dot">0%</strong></div>
          <div class="dps-legend-item"><span><i class="dot-swatch dps-sticky"></i>Sticky / Nova</span><strong id="val-sticky">0%</strong></div>
        </div>
        <div class="small muted tabular" style="margin-top:8px;" id="telemetry-total">Total kills: 0 | Second Winds: 0 | Salvaged: 0</div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">Combat Feed</h3>
          <span class="small muted">Gimmicks &amp; Drops</span>
        </div>
        <div class="combat-log" id="combat-log"></div>
      </div>
    </section>
  `;

  bindCombatHandlers();
  lastLogLen = 0;
  lastLogHead = '';
  updateLiveMetrics();
}

function bindCombatHandlers() {
  for (const btn of document.querySelectorAll('[data-zone]')) {
    btn.addEventListener('click', () => {
      const res = selectZone(state, btn.dataset.zone);
      if (res.ok) {
        renderSidebar();
        renderCombatView();
      }
    });
  }

  const mayhemSel = $('mayhem-select');
  if (mayhemSel) {
    mayhemSel.addEventListener('change', () => {
      setMayhemLevel(state, Number(mayhemSel.value));
      renderSidebar();
      renderCombatView();
      showToast(`Mayhem set to M${state.combat.mayhemLevel}`);
    });
  }

  const swapSel = $('autoswap-select');
  if (swapSel) {
    swapSel.addEventListener('change', () => {
      setAutoSwapMode(state, swapSel.value);
      renderCombatView();
    });
  }

  for (const sel of document.querySelectorAll('[data-layer-slot]')) {
    sel.addEventListener('change', () => {
      setLayerSlot(state, sel.dataset.layerSlot, Number(sel.value));
    });
  }

  const thresh = $('repkit-threshold');
  if (thresh) {
    thresh.addEventListener('input', () => {
      state.combat.repKitThreshold = Number(thresh.value) / 100;
      $('repkit-thresh-val').textContent = `${thresh.value}%`;
    });
  }

  $('btn-action-skill')?.addEventListener('click', () => {
    const res = triggerManualActionSkill(state);
    if (res.ok) showToast(`${ACTION_SKILL.name} active!`);
  });

  $('btn-action-mode')?.addEventListener('click', () => {
    setActionSkillMode(state, state.combat.actionSkillMode === 'auto' ? 'manual' : 'auto');
    $('btn-action-mode').textContent = state.combat.actionSkillMode === 'auto' ? 'Skill: AUTO' : 'Skill: MANUAL';
  });

  $('btn-reset-telemetry')?.addEventListener('click', () => {
    resetTelemetry(state);
    updateLiveMetrics();
  });

  for (const btn of document.querySelectorAll('[data-goto-tinker-slot]')) {
    btn.addEventListener('click', () => {
      tinkerTarget = { where: 'loadout', index: Number(btn.dataset.gotoTinkerSlot) };
      gunsmithTab = 'tinker';
      switchView('gunsmith');
    });
  }

  for (const btn of document.querySelectorAll('[data-set-active-slot]')) {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.setActiveSlot);
      if (state.loadout[idx]) {
        state.combat.activeSlot = idx;
        state.combat.magAmmo = state.loadout[idx].magSize;
        state.combat.reloadRemainingSec = 0;
        renderCombatView();
      }
    });
  }
}

// --- Scavenging View ---

function renderScavengingView() {
  const scav = state.skills.scavenging;
  const scavLv = levelFromXp(scav.xp);
  const nextLvXp = xpForLevel(scavLv + 1);
  const prevLvXp = xpForLevel(scavLv);
  const pool = getMasteryPoolBonus(state);

  const nodesHtml = SCAVENGING_NODES.map((node) => {
    const locked = scavLv < node.levelReq;
    const isActive = state.focus === 'scavenging' && scav.activeNodeId === node.id;
    const mXp = scav.mastery[node.id] || 0;
    const mLv = levelFromXp(mXp);
    const mPct = Math.min(100, ((mXp - xpForLevel(mLv)) / Math.max(1, xpForLevel(mLv + 1) - xpForLevel(mLv))) * 100);

    return `
      <div class="skill-node ${isActive ? 'active-node' : ''}">
        <div class="zone-top">
          <span class="zone-name">${escapeHtml(node.name)}</span>
          <span class="zone-lvl">Lv ${node.levelReq}</span>
        </div>
        <div class="small muted">Yields <strong>+${node.outputQty} ${escapeHtml(node.outputLabel)}</strong> &amp; +$${node.cashBonus} every ${node.intervalSec}s</div>
        <div class="bar-row">
          <div class="bar-label"><span>Node Mastery Lv ${mLv}</span><span class="tabular">${Math.round(mPct)}%</span></div>
          <div class="bar-track thin"><div class="bar-fill ochre" style="width:${mPct.toFixed(1)}%"></div></div>
        </div>
        ${isActive ? `<div class="bar-row"><div class="bar-label"><span>Progress</span><span class="tabular" id="scav-node-prog-txt">0%</span></div><div class="bar-track thin"><div class="bar-fill safe" id="scav-node-prog-bar"></div></div></div>` : ''}
        <div class="controls-row">
          <button type="button" class="btn ${isActive ? 'btn-active' : 'btn-primary'}" data-scav-node="${node.id}" ${locked ? 'disabled' : ''}>
            ${locked ? `Requires Lv ${node.levelReq}` : isActive ? 'Scavenging Active' : 'Start Scavenging'}
          </button>
        </div>
      </div>
    `;
  }).join('');

  $('main-content').innerHTML = `
    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Scavenging Lv ${scavLv} — Sole Source of Raw Alloys</h3>
        <button type="button" class="btn btn-sm ${state.focus === 'combat' ? 'btn-active' : ''}" id="btn-return-combat">Return to Combat</button>
      </div>
      <div class="bar-row" style="margin-bottom:10px;">
        <div class="bar-label"><span>Scavenging XP</span><span class="tabular">${fmtNum(scav.xp - prevLvXp)} / ${fmtNum(Math.max(1, nextLvXp - prevLvXp))}</span></div>
        <div class="bar-track thin"><div class="bar-fill xp" style="width:${Math.min(100, ((scav.xp - prevLvXp) / Math.max(1, nextLvXp - prevLvXp)) * 100).toFixed(1)}%"></div></div>
      </div>
      <div class="materials-row">
        <div class="mat-pill">Scrap Alloy <strong id="mat-scrapAlloy">${fmtNum(state.materials.scrapAlloy)}</strong></div>
        <div class="mat-pill">Hardened Alloy <strong id="mat-hardenedAlloy">${fmtNum(state.materials.hardenedAlloy)}</strong></div>
        <div class="mat-pill">Eridian Alloy <strong id="mat-eridianAlloy">${fmtNum(state.materials.eridianAlloy)}</strong></div>
        <div class="mat-pill cat">Salvage Leads (2× Speed &amp; Yield) <strong id="mat-salvageLeads">${fmtNum(state.materials.salvageLeads)}</strong></div>
      </div>
      <div class="small muted" style="margin-top:8px;">
        Combat never drops raw alloys directly — instead it drops <strong>Salvage Leads</strong> that cut cycle time in half and double alloy output.
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Wreckage Nodes</h3>
        <span class="small muted">Active Focus switches here (Bio-Vats keep growing passively!)</span>
      </div>
      <div class="cards-grid">${nodesHtml}</div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Mastery Pool Checkpoints</h3>
        <span class="tabular small">${(pool.pct * 100).toFixed(1)}% Filled</span>
      </div>
      <div class="bar-track thin"><div class="bar-fill ochre" style="width:${(pool.pct * 100).toFixed(1)}%"></div></div>
      <div class="checkpoints-row">
        ${MASTERY_POOL_CHECKPOINTS.map((cp) => `<div class="cp-cell ${pool.pct >= cp.pct ? 'reached' : ''}"><strong>${cp.label}</strong> — ${escapeHtml(cp.bonus)}</div>`).join('')}
      </div>
    </section>
  `;

  $('btn-return-combat')?.addEventListener('click', () => {
    setFocus(state, 'combat');
    switchView('combat');
  });

  for (const btn of document.querySelectorAll('[data-scav-node]')) {
    btn.addEventListener('click', () => {
      setFocus(state, 'scavenging', btn.dataset.scavNode);
      renderSidebar();
      renderScavengingView();
    });
  }
}

// --- Lost Loot & Auto-Scrapper View ---

function renderLootView() {
  const maxSlots = getUnlockedWeaponSlots(state);
  const rules = state.scrapper;

  const cardsHtml = state.lostLoot.length === 0
    ? '<div class="small muted" style="padding:18px;text-align:center;">Lost Loot Machine is empty. Junk drops are auto-scrapped into Cash &amp; Salvage Parts — try fighting or clicking <strong>+1h Sim</strong>!</div>'
    : state.lostLoot.map((item) => {
      if (item.kind === 'shield') {
        return renderShieldCardHtml(item, `
          <button type="button" class="btn btn-sm btn-primary" data-equip-id="${item.id}" data-equip-slot="0">Equip</button>
          <button type="button" class="btn btn-sm btn-danger" data-scrap-id="${item.id}">Scrap</button>
        `);
      }
      const equipBtns = Array.from({ length: maxSlots }, (_, idx) => `<button type="button" class="btn btn-sm btn-primary" data-equip-id="${item.id}" data-equip-slot="${idx}">Eq S${idx + 1}</button>`).join('');
      const tinkerBtn = state.unlocks.gunsmith && !item.isReplica && item.tinkersUsed < item.maxTinkers
        ? `<button type="button" class="btn btn-sm btn-teal" data-goto-tinker-id="${item.id}">Tinker</button>`
        : '';
      const extractBtn = state.unlocks.gunsmith
        ? `<button type="button" class="btn btn-sm" data-goto-extract-id="${item.id}">Extract</button>`
        : '';
      return renderWeaponCardHtml(item, {
        actionsHtml: `${equipBtns}${tinkerBtn}${extractBtn}<button type="button" class="btn btn-sm btn-danger" data-scrap-id="${item.id}">Scrap</button>`,
      });
    }).join('');

  $('main-content').innerHTML = `
    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Day-1 Programmable Auto-Scrapper</h3>
        <span class="small muted">Junk converts inline during combat &amp; offline catch-up</span>
      </div>
      <div class="rules-grid">
        <div class="rule-item">
          <span class="small muted" style="font-weight:700;">Minimum Keep Rarity</span>
          <select id="scrap-min-rarity" class="select-ctrl" aria-label="Minimum keep rarity">
            ${RARITY_ORDER.map((r) => `<option value="${r}" ${rules.minKeepRarity === r ? 'selected' : ''}>${RARITIES[r].label}+</option>`).join('')}
          </select>
        </div>
        <div class="rule-item">
          <label><input type="checkbox" id="scrap-only-higher" ${rules.onlyKeepHigherDps ? 'checked' : ''} /> Scrap non-Legendary ≤ lowest equipped DPS</label>
          <span class="small muted">Stops stale Rare/Epic clutter during long AFK runs.</span>
        </div>
        <div class="rule-item">
          <label><input type="checkbox" id="scrap-keep-leg" ${rules.alwaysKeepNewLegendary ? 'checked' : ''} /> Always keep uncollected Legendaries</label>
          <label><input type="checkbox" id="scrap-keep-lic" ${rules.alwaysKeepLicensed ? 'checked' : ''} /> Always keep Rare+ Licensed Parts</label>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Lost Loot Machine (${state.lostLoot.length}/${LOST_LOOT_CAP})</h3>
        <button type="button" class="btn btn-sm btn-danger" id="btn-scrap-all-nonleg" ${state.lostLoot.some((i) => i.rarity !== 'legendary') ? '' : 'disabled'}>Scrap All Non-Legendary</button>
      </div>
      <div class="loadout-grid">${cardsHtml}</div>
    </section>
  `;

  $('scrap-min-rarity')?.addEventListener('change', (e) => {
    setScrapperRule(state, { minKeepRarity: e.target.value });
    showToast(`Auto-Scrapper keeps ${RARITIES[e.target.value].label}+`);
  });
  $('scrap-only-higher')?.addEventListener('change', (e) => setScrapperRule(state, { onlyKeepHigherDps: e.target.checked }));
  $('scrap-keep-leg')?.addEventListener('change', (e) => setScrapperRule(state, { alwaysKeepNewLegendary: e.target.checked }));
  $('scrap-keep-lic')?.addEventListener('change', (e) => setScrapperRule(state, { alwaysKeepLicensed: e.target.checked }));

  $('btn-scrap-all-nonleg')?.addEventListener('click', () => {
    const res = scrapAllNonLegendary(state);
    showToast(`Scrapped ${res.count} items (+$${fmtNum(res.cash)}, +${res.parts} parts)`);
    renderSidebar();
    renderLootView();
  });

  for (const btn of document.querySelectorAll('[data-equip-id]')) {
    btn.addEventListener('click', () => {
      const res = equipItem(state, btn.dataset.equipId, Number(btn.dataset.equipSlot));
      if (res.ok) {
        showToast('Item equipped');
        renderSidebar();
        renderLootView();
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-scrap-id]')) {
    btn.addEventListener('click', () => {
      const res = scrapLootItem(state, btn.dataset.scrapId);
      if (res.ok) {
        showToast(`Scrapped ${res.name} (+$${res.cash}, +${res.parts} parts)`);
        renderSidebar();
        renderLootView();
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-goto-tinker-id]')) {
    btn.addEventListener('click', () => {
      tinkerTarget = { where: 'loot', id: btn.dataset.gotoTinkerId };
      gunsmithTab = 'tinker';
      switchView('gunsmith');
    });
  }

  for (const btn of document.querySelectorAll('[data-goto-extract-id]')) {
    btn.addEventListener('click', () => {
      gunsmithTab = 'extract';
      switchView('gunsmith');
    });
  }
}

// --- Gunsmithing View ---

function getAvailableWeaponsForTinker() {
  const list = [];
  for (let i = 0; i < state.loadout.length; i += 1) {
    if (state.loadout[i]) list.push({ label: `Slot ${i + 1}: ${state.loadout[i].name}`, ref: { where: 'loadout', index: i }, weapon: state.loadout[i] });
  }
  for (const item of state.lostLoot) {
    if (item.kind === 'weapon') list.push({ label: `Loot: ${item.name} (Lv ${item.level})`, ref: { where: 'loot', id: item.id }, weapon: item });
  }
  return list;
}

function getSelectedTinkerEntry(options) {
  if (options.length === 0) return null;
  if (tinkerTarget.where === 'loadout') {
    const found = options.find((o) => o.ref.where === 'loadout' && o.ref.index === tinkerTarget.index);
    if (found) return found;
  }
  if (tinkerTarget.where === 'loot') {
    const found = options.find((o) => o.ref.where === 'loot' && o.ref.id === tinkerTarget.id);
    if (found) return found;
  }
  return options[0];
}

function renderGunsmithView() {
  const gsLv = levelFromXp(state.skills.gunsmith.xp);
  let bodyHtml = '';

  if (gunsmithTab === 'tinker') {
    const options = getAvailableWeaponsForTinker();
    const sel = getSelectedTinkerEntry(options);
    const chipList = tinkerSlot === 'licensed'
      ? Object.entries(state.licensedChips).filter(([, c]) => c > 0).map(([id, c]) => ({ id, label: `${LICENSED_PARTS[id].label} (×${c})` }))
      : Object.entries(state.partChips)
        .filter(([key, c]) => c > 0 && key.startsWith(`${tinkerSlot}:`))
        .map(([key, c]) => {
          const partId = key.split(':')[1];
          return { id: partId, label: `${findPartDef(tinkerSlot, partId).name} (×${c})` };
        });

    if (!chipList.some((c) => c.id === tinkerChipId)) tinkerChipId = chipList[0]?.id || '';
    const preview = sel && tinkerChipId ? previewTinkerWeapon(sel.weapon, tinkerSlot, tinkerChipId) : null;
    const fee = sel ? 60 + sel.weapon.level * 12 : 0;

    const diffHtml = preview ? `
      <div class="diff-box">
        <div><span class="small muted">Eff. DPS</span><div class="tabular">${fmtNum(sel.weapon.dps)} → <span class="${preview.dps >= sel.weapon.dps ? 'diff-up' : 'diff-down'}">${fmtNum(preview.dps)}</span></div></div>
        <div><span class="small muted">Damage</span><div class="tabular">${sel.weapon.damage} → <strong>${preview.damage}</strong></div></div>
        <div><span class="small muted">RPM</span><div class="tabular">${sel.weapon.fireRate} → <strong>${preview.fireRate}</strong></div></div>
        <div><span class="small muted">Reload</span><div class="tabular">${sel.weapon.reloadSec}s → <strong>${preview.reloadSec}s</strong></div></div>
        <div><span class="small muted">Crit</span><div class="tabular">${Math.round(sel.weapon.critChance * 100)}% → <strong>${Math.round(preview.critChance * 100)}%</strong></div></div>
      </div>` : '<div class="small muted">Extract a matching part chip in the <strong>Extract Parts</strong> tab to preview a Tinker upgrade.</div>';

    bodyHtml = `
      <div class="cards-grid">
        <div class="skill-node">
          <h4 class="panel-title">1. Select Weapon &amp; Slot</h4>
          <select id="tinker-weapon-select" class="select-ctrl" aria-label="Weapon to tinker">
            ${options.map((o, idx) => `<option value="${idx}" ${sel === o ? 'selected' : ''}>${escapeHtml(o.label)} [${o.weapon.tinkersUsed}/${o.weapon.maxTinkers}]</option>`).join('')}
          </select>
          <select id="tinker-slot-select" class="select-ctrl" aria-label="Part slot to tinker">
            ${PART_SLOT_ORDER.map((s) => `<option value="${s}" ${tinkerSlot === s ? 'selected' : ''}>Slot: ${s.toUpperCase()}</option>`).join('')}
            <option value="licensed" ${tinkerSlot === 'licensed' ? 'selected' : ''}>Slot: LICENSED PART</option>
          </select>
          <select id="tinker-chip-select" class="select-ctrl" aria-label="Replacement part chip">
            ${chipList.length === 0 ? '<option value="">No chips for this slot</option>' : chipList.map((c) => `<option value="${c.id}" ${tinkerChipId === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
          </select>
          <div class="small muted">Deterministic limit: <strong>Purple = 2 Tinkers</strong>, <strong>Legendary = 1 Tinker</strong>, <strong>Replica = 0</strong>. Zero bricking.</div>
          <button type="button" class="btn btn-primary" id="btn-apply-tinker" ${sel && preview && !sel.weapon.isReplica && sel.weapon.tinkersUsed < sel.weapon.maxTinkers && state.cash >= fee ? '' : 'disabled'}>
            Apply Tinker ($${fmtNum(fee)})
          </button>
        </div>
        <div>
          ${sel ? renderWeaponCardHtml(sel.weapon) : '<div class="small muted">No weapon selected.</div>'}
        </div>
      </div>
      <div style="margin-top:12px;">${diffHtml}</div>
    `;
  } else if (gunsmithTab === 'extract') {
    const lootWeapons = state.lostLoot.filter((i) => i.kind === 'weapon');
    const chipsSummary = [
      ...Object.entries(state.licensedChips).filter(([, c]) => c > 0).map(([id, c]) => `<span class="mat-pill cat">${escapeHtml(LICENSED_PARTS[id].label)} <strong>×${c}</strong></span>`),
      ...Object.entries(state.partChips).filter(([, c]) => c > 0).map(([k, c]) => {
        const [s, p] = k.split(':');
        return `<span class="mat-pill">${escapeHtml(findPartDef(s, p).name)} (${s}) <strong>×${c}</strong></span>`;
      }),
    ].join('');

    bodyHtml = `
      <div class="small muted" style="margin-bottom:8px;">Destroys the weapon in Lost Loot to recover 1 chosen part (or its Licensed Part) as a stackable Chip.</div>
      <div class="materials-row" style="margin-bottom:12px;">${chipsSummary || '<span class="small muted">No chips extracted yet.</span>'}</div>
      <div class="loadout-grid">
        ${lootWeapons.length === 0 ? '<div class="small muted">No weapons in Lost Loot to extract from.</div>' : lootWeapons.map((w) => {
          const partBtns = PART_SLOT_ORDER.map((s) => `<button type="button" class="btn btn-sm" data-extract-id="${w.id}" data-extract-slot="${s}">${escapeHtml(findPartDef(s, w.parts[s]).name)}</button>`).join('');
          const licBtn = w.licensedPart ? `<button type="button" class="btn btn-sm btn-teal" data-extract-id="${w.id}" data-extract-slot="licensed">★ ${escapeHtml(LICENSED_PARTS[w.licensedPart].short)}</button>` : '';
          return renderWeaponCardHtml(w, { actionsHtml: `${licBtn}${partBtns}` });
        }).join('')}
      </div>
    `;
  } else if (gunsmithTab === 'forge') {
    bodyHtml = `
      <div class="materials-row" style="margin-bottom:12px;">
        <div class="mat-pill">Scrap Alloy <strong>${fmtNum(state.materials.scrapAlloy)}</strong></div>
        <div class="mat-pill">Hardened Alloy <strong>${fmtNum(state.materials.hardenedAlloy)}</strong></div>
        <div class="mat-pill">Eridian Alloy <strong>${fmtNum(state.materials.eridianAlloy)}</strong></div>
        <div class="mat-pill cat">Salvage Parts <strong>${fmtNum(state.salvageParts)}</strong></div>
      </div>
      <div class="cards-grid">
        ${FORGE_RECIPES.map((r) => {
          const ok = gsLv >= r.levelReq && (state.materials[r.alloy] || 0) >= r.qty && state.salvageParts >= r.parts;
          return `
            <div class="skill-node">
              <div class="zone-top"><span class="zone-name">${escapeHtml(r.name)}</span><span class="zone-lvl">GS Lv ${r.levelReq}</span></div>
              <div class="small muted">Cost: <strong>${r.qty} ${escapeHtml(MATERIAL_LABELS[r.alloy] || r.alloy)}</strong> + <strong>${r.parts} Salvage Parts</strong></div>
              <div class="small muted">Min Rarity: <strong>${RARITIES[r.guaranteedMinRarity].label}</strong> (Forged max: Epic)</div>
              <button type="button" class="btn btn-primary" data-forge-id="${r.id}" ${ok ? '' : 'disabled'}>Forge Frame</button>
            </div>`;
        }).join('')}
      </div>
    `;
  } else {
    // Vault Codex
    const replicaCost = 350 + levelFromXp(state.skills.combat.xp) * 40;
    bodyHtml = `
      <div class="small muted" style="margin-bottom:12px;">Discovering a Legendary logs it permanently. You can Digistruct a level-matched <strong>Replica (85% dmg, 0 Tinker Slots)</strong> to test builds without replacing live boss drops.</div>
      <div class="cards-grid">
        ${LEGENDARY_SPECS.map((spec) => {
          const entry = state.codex[spec.id];
          const unlocked = Boolean(entry);
          return `
            <div class="weapon-card" style="--rarity-color:${unlocked ? '#ff9624' : '#3a404a'}">
              <div class="wc-header">
                <div>
                  <div class="wc-title" style="color:${unlocked ? '#ff9624' : '#858f9f'}">${unlocked ? escapeHtml(spec.name) : 'Undiscovered Legendary'}</div>
                  <div class="wc-sub">${escapeHtml(spec.sourceLabel)}</div>
                </div>
                <span class="chip">${unlocked ? `Found ×${entry.count}` : 'Locked'}</span>
              </div>
              <div class="wc-effect">${unlocked ? escapeHtml(spec.effectSummary) : `Hint: ${escapeHtml(spec.manufacturer.toUpperCase())} ${escapeHtml(spec.type)} (${escapeHtml(spec.element)})`}</div>
              ${unlocked ? `<div class="wc-redtext">"${escapeHtml(spec.redText)}"</div>` : ''}
              ${unlocked ? `<button type="button" class="btn btn-sm btn-teal" data-replica-id="${spec.id}" ${state.cash >= replicaCost ? '' : 'disabled'}>Digistruct Replica ($${fmtNum(replicaCost)})</button>` : ''}
            </div>`;
        }).join('')}
      </div>
    `;
  }

  $('main-content').innerHTML = `
    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Gunsmithing Lv ${gsLv}</h3>
        <div class="subtab-strip">
          <button type="button" class="btn btn-sm ${gunsmithTab === 'tinker' ? 'btn-active' : ''}" data-gs-tab="tinker">Tinker Bench</button>
          <button type="button" class="btn btn-sm ${gunsmithTab === 'extract' ? 'btn-active' : ''}" data-gs-tab="extract">Extract Parts</button>
          <button type="button" class="btn btn-sm ${gunsmithTab === 'forge' ? 'btn-active' : ''}" data-gs-tab="forge">Forge Frames</button>
          <button type="button" class="btn btn-sm ${gunsmithTab === 'codex' ? 'btn-active' : ''}" data-gs-tab="codex">Vault Codex (${Object.keys(state.codex).length}/${LEGENDARY_SPECS.length})</button>
        </div>
      </div>
      ${bodyHtml}
    </section>
  `;

  for (const btn of document.querySelectorAll('[data-gs-tab]')) {
    btn.addEventListener('click', () => {
      gunsmithTab = btn.dataset.gsTab;
      renderGunsmithView();
    });
  }

  const wSel = $('tinker-weapon-select');
  if (wSel) {
    const opts = getAvailableWeaponsForTinker();
    wSel.addEventListener('change', () => {
      const picked = opts[Number(wSel.value)];
      if (picked) tinkerTarget = picked.ref;
      renderGunsmithView();
    });
  }
  $('tinker-slot-select')?.addEventListener('change', (e) => {
    tinkerSlot = e.target.value;
    tinkerChipId = '';
    renderGunsmithView();
  });
  $('tinker-chip-select')?.addEventListener('change', (e) => {
    tinkerChipId = e.target.value;
    renderGunsmithView();
  });
  $('btn-apply-tinker')?.addEventListener('click', () => {
    const opts = getAvailableWeaponsForTinker();
    const sel = getSelectedTinkerEntry(opts);
    if (!sel) return;
    const res = tinkerWeapon(state, sel.ref, tinkerSlot, tinkerChipId);
    if (res.ok) {
      showToast(`Tinkered ${res.weapon.name}! (${res.weapon.tinkersUsed}/${res.weapon.maxTinkers})`);
      renderSidebar();
      renderGunsmithView();
    } else {
      showToast(res.error);
    }
  });

  for (const btn of document.querySelectorAll('[data-extract-id]')) {
    btn.addEventListener('click', () => {
      const res = extractWeaponPart(state, btn.dataset.extractId, btn.dataset.extractSlot);
      if (res.ok) {
        showToast(`Extracted Chip: ${res.label}`);
        renderSidebar();
        renderGunsmithView();
      } else {
        showToast(res.error);
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-forge-id]')) {
    btn.addEventListener('click', () => {
      const res = forgeWeapon(state, btn.dataset.forgeId);
      if (res.ok) {
        showToast(`Forged ${res.item.name} → Lost Loot!`);
        renderSidebar();
        renderGunsmithView();
      } else {
        showToast(res.error);
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-replica-id]')) {
    btn.addEventListener('click', () => {
      const res = digistructReplica(state, btn.dataset.replicaId);
      if (res.ok) {
        showToast(`Digistructed ${res.item.name} → Lost Loot!`);
        renderSidebar();
        renderGunsmithView();
      } else {
        showToast(res.error);
      }
    });
  }
}

// --- Chem-Lab View ---

function renderChemLabView() {
  const chemLv = levelFromXp(state.skills.chemlab.xp);
  const curRep = getRepKitTier(state);
  const nextRep = REP_KIT_TIERS[curRep.tier] || null;

  const vatsHtml = state.chemLab.bioVats.map((vat, i) => `
    <div class="skill-node">
      <div class="zone-top">
        <span class="zone-name">Bio-Vat #${i + 1}</span>
        <span class="zone-lvl">${vat.active ? (vat.usingSpore ? 'Spore Boost (3×)' : 'Ambient (1×)') : 'Locked'}</span>
      </div>
      <div class="bar-row">
        <div class="bar-label"><span>Growth Cycle (${BIO_VAT_CONFIG.growSec}s, runs passively!)</span><span class="tabular" id="vat-txt-${i}">${Math.round(vat.progressSec)}/${BIO_VAT_CONFIG.growSec}s</span></div>
        <div class="bar-track thin"><div class="bar-fill safe" id="vat-bar-${i}" style="width:${Math.min(100, (vat.progressSec / BIO_VAT_CONFIG.growSec) * 100).toFixed(1)}%"></div></div>
      </div>
      ${vat.active ? `<button type="button" class="btn btn-sm btn-teal" data-plant-vat="${i}" ${vat.usingSpore || state.materials.alienSpores <= 0 ? 'disabled' : ''}>${vat.usingSpore ? 'Spore Planted' : 'Plant Alien Spore (3× Yield)'}</button>` : ''}
    </div>
  `).join('');

  $('main-content').innerHTML = `
    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Chem-Lab Lv ${chemLv} — Passive Bio-Vats &amp; Rep Kits</h3>
        <div class="materials-row">
          <div class="mat-pill">Bio-Reagents <strong id="mat-bioReagents">${fmtNum(state.materials.bioReagents)}</strong></div>
          <div class="mat-pill cat">Alien Spores <strong id="mat-alienSpores">${fmtNum(state.materials.alienSpores)}</strong></div>
        </div>
      </div>
      <div class="cards-grid">${vatsHtml}</div>
      <label class="small muted" style="display:inline-flex;align-items:center;gap:8px;margin-top:10px;cursor:pointer;">
        <input type="checkbox" id="vat-auto-replant" ${state.chemLab.autoReplantSpores ? 'checked' : ''} />
        Auto-replant Alien Spores into finished Bio-Vats
      </label>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Rep Kit Permanent Upgrade (No Food Starvation!)</h3>
        <span class="chip">Tier ${curRep.tier} / ${REP_KIT_TIERS.length}</span>
      </div>
      <div class="skill-node">
        <div class="zone-name">${escapeHtml(curRep.name)}</div>
        <div class="small muted">Heals <strong>${Math.round(curRep.healPct * 100)}% Max HP</strong> · <strong>${curRep.cooldownSec}s CD</strong> · <strong>${curRep.maxCharges} charges</strong> · <strong>+${Math.round(curRep.bonusDr * 100)}% DR</strong></div>
        ${nextRep ? `
          <div class="small" style="margin-top:4px;">Next: <strong>${escapeHtml(nextRep.name)}</strong> (${Math.round(nextRep.healPct * 100)}% heal, ${nextRep.cooldownSec}s CD, ${nextRep.maxCharges} charges, +${Math.round(nextRep.bonusDr * 100)}% DR)</div>
          <button type="button" class="btn btn-primary" id="btn-upgrade-repkit" ${state.materials.bioReagents >= nextRep.costBio && state.cash >= nextRep.costCash ? '' : 'disabled'}>
            Upgrade (${nextRep.costBio} Bio-Reagents, $${fmtNum(nextRep.costCash)})
          </button>` : '<div class="small" style="color:var(--status-safe);font-weight:800;">Max Tier Reached</div>'}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h3 class="panel-title">Optional Boss Stims</h3>
        <span class="small muted">Burst buffs for Foreman Kragg &amp; Mayhem pushes</span>
      </div>
      <div class="cards-grid">
        ${STIMS.map((stim) => {
          const owned = state.stimsOwned[stim.id] || 0;
          const activeSec = stim.id === 'adrenaline' ? state.activeStims.adrenalineSec : state.activeStims.aegisSec;
          return `
            <div class="skill-node">
              <div class="zone-top"><span class="zone-name">${escapeHtml(stim.name)}</span><span class="zone-lvl tabular">Owned: ${owned}</span></div>
              <div class="small muted">${escapeHtml(stim.effect)}</div>
              <div class="small muted tabular" id="stim-active-${stim.id}">${activeSec > 0 ? `Active: ${Math.ceil(activeSec)}s` : 'Inactive'}</div>
              <div class="controls-row">
                <button type="button" class="btn btn-sm btn-teal" data-craft-stim="${stim.id}" ${state.materials.bioReagents >= stim.costBio && state.cash >= stim.costCash ? '' : 'disabled'}>Craft (${stim.costBio} Bio, $${stim.costCash})</button>
                <button type="button" class="btn btn-sm btn-primary" data-use-stim="${stim.id}" ${owned > 0 ? '' : 'disabled'}>Activate</button>
              </div>
            </div>`;
        }).join('')}
      </div>
    </section>
  `;

  $('vat-auto-replant')?.addEventListener('change', (e) => {
    state.chemLab.autoReplantSpores = e.target.checked;
  });
  for (const btn of document.querySelectorAll('[data-plant-vat]')) {
    btn.addEventListener('click', () => {
      const res = plantBioVat(state, Number(btn.dataset.plantVat));
      if (res.ok) renderChemLabView();
    });
  }
  $('btn-upgrade-repkit')?.addEventListener('click', () => {
    const res = upgradeRepKit(state);
    if (res.ok) {
      showToast(`Rep Kit upgraded to ${res.tier.name}!`);
      renderSidebar();
      renderChemLabView();
    } else showToast(res.error);
  });
  for (const btn of document.querySelectorAll('[data-craft-stim]')) {
    btn.addEventListener('click', () => {
      const res = craftStim(state, btn.dataset.craftStim);
      if (res.ok) { showToast('Stim crafted'); renderSidebar(); renderChemLabView(); }
      else showToast(res.error);
    });
  }
  for (const btn of document.querySelectorAll('[data-use-stim]')) {
    btn.addEventListener('click', () => {
      const res = useStim(state, btn.dataset.useStim);
      if (res.ok) { showToast('Stim active!'); renderChemLabView(); }
    });
  }
}

function renderView() {
  renderSidebar();
  if (currentView === 'scavenging') renderScavengingView();
  else if (currentView === 'loot') renderLootView();
  else if (currentView === 'gunsmith') renderGunsmithView();
  else if (currentView === 'chemlab') renderChemLabView();
  else renderCombatView();
}

function switchView(view) {
  if (view === 'gunsmith' && !state.unlocks.gunsmith) return;
  if (view === 'chemlab' && !state.unlocks.chemLab) return;
  currentView = view;
  renderView();
}

// Fast 100ms DOM patcher (never replaces focused selects/inputs!)
function updateLiveMetrics() {
  $('wallet-cash').textContent = `$${fmtNum(state.cash)}`;
  $('wallet-parts').textContent = fmtNum(state.salvageParts);

  // Sync badge counters smoothly
  const lootMeta = $('meta-loot');
  if (lootMeta) {
    lootMeta.textContent = `${state.lostLoot.length}/${LOST_LOOT_CAP}`;
    lootMeta.classList.toggle('alert', state.lostLoot.some((i) => i.rarity === 'legendary'));
  }

  if (currentView === 'scavenging') {
    const scav = state.skills.scavenging;
    const node = SCAVENGING_NODE_BY_ID[scav.activeNodeId] || SCAVENGING_NODES[0];
    const pool = getMasteryPoolBonus(state);
    const hasLead = state.materials.salvageLeads > 0;
    const interval = Math.max(0.8, node.intervalSec * pool.intervalMult * (hasLead ? 0.5 : 1));
    const pct = Math.min(100, (scav.progressSec / interval) * 100);
    const bar = $('scav-node-prog-bar');
    const txt = $('scav-node-prog-txt');
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;
    if (txt) txt.textContent = `${Math.round(pct)}%`;
    for (const k of ['scrapAlloy', 'hardenedAlloy', 'eridianAlloy', 'salvageLeads']) {
      const el = $(`mat-${k}`);
      if (el) el.textContent = fmtNum(state.materials[k]);
    }
    return;
  }

  if (currentView === 'chemlab') {
    state.chemLab.bioVats.forEach((vat, i) => {
      const bar = $(`vat-bar-${i}`);
      const txt = $(`vat-txt-${i}`);
      if (bar) bar.style.width = `${Math.min(100, (vat.progressSec / BIO_VAT_CONFIG.growSec) * 100).toFixed(1)}%`;
      if (txt) txt.textContent = `${Math.round(vat.progressSec)}/${BIO_VAT_CONFIG.growSec}s`;
    });
    const bioEl = $('mat-bioReagents');
    const spEl = $('mat-alienSpores');
    if (bioEl) bioEl.textContent = fmtNum(state.materials.bioReagents);
    if (spEl) spEl.textContent = fmtNum(state.materials.alienSpores);
    const ad = $('stim-active-adrenaline');
    const ae = $('stim-active-aegis');
    if (ad) ad.textContent = state.activeStims.adrenalineSec > 0 ? `Active: ${Math.ceil(state.activeStims.adrenalineSec)}s` : 'Inactive';
    if (ae) ae.textContent = state.activeStims.aegisSec > 0 ? `Active: ${Math.ceil(state.activeStims.aegisSec)}s` : 'Inactive';
    return;
  }

  if (currentView !== 'combat') return;

  const c = state.combat;
  const maxHp = getPlayerMaxHp(state);
  const shd = getEquippedShieldStats(state);
  const combatLv = levelFromXp(state.skills.combat.xp);
  const prevXp = xpForLevel(combatLv);
  const nextXp = xpForLevel(combatLv + 1);
  const repTier = getRepKitTier(state);

  const pLv = $('player-lv-inline');
  if (!pLv) return;
  pLv.textContent = `Lv ${combatLv}`;
  $('player-shield-txt').textContent = `${Math.round(c.playerShield)} / ${shd.capacity}`;
  $('player-shield-bar').style.width = `${Math.min(100, (c.playerShield / Math.max(1, shd.capacity)) * 100).toFixed(1)}%`;
  $('player-hp-txt').textContent = `${Math.round(c.playerHp)} / ${maxHp}`;
  $('player-hp-bar').style.width = `${Math.min(100, (c.playerHp / Math.max(1, maxHp)) * 100).toFixed(1)}%`;

  $('combat-xp-txt').textContent = `${fmtNum(state.skills.combat.xp - prevXp)} / ${fmtNum(Math.max(1, nextXp - prevXp))}`;
  $('combat-xp-bar').style.width = `${Math.min(100, ((state.skills.combat.xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100).toFixed(1)}%`;

  const w = state.loadout[c.activeSlot];
  if (w) {
    if (c.swapRemainingSec > 0) {
      $('cadence-label').textContent = `Swapping → ${w.name}`;
      $('cadence-txt').textContent = `${c.swapRemainingSec.toFixed(1)}s`;
      $('cadence-bar').style.width = `${Math.max(0, (1 - c.swapRemainingSec / Math.max(0.1, w.swapSec)) * 100).toFixed(1)}%`;
    } else if (c.reloadRemainingSec > 0) {
      $('cadence-label').textContent = `Reloading ${w.name}...`;
      $('cadence-txt').textContent = `${c.reloadRemainingSec.toFixed(1)}s`;
      $('cadence-bar').style.width = `${Math.max(0, (1 - c.reloadRemainingSec / Math.max(0.2, w.reloadSec)) * 100).toFixed(1)}%`;
    } else {
      $('cadence-label').textContent = `Mag — ${w.name}`;
      $('cadence-txt').textContent = `${c.magAmmo} / ${w.magSize}`;
      $('cadence-bar').style.width = `${Math.max(0, (c.magAmmo / Math.max(1, w.magSize)) * 100).toFixed(1)}%`;
    }
  }

  const skillBtn = $('btn-action-skill');
  if (skillBtn) {
    if (c.actionSkillActiveSec > 0) {
      skillBtn.textContent = `ACTIVE (${c.actionSkillActiveSec.toFixed(1)}s)`;
      skillBtn.disabled = true;
    } else if (c.actionSkillCooldownSec > 0) {
      skillBtn.textContent = `CD ${Math.ceil(c.actionSkillCooldownSec)}s`;
      skillBtn.disabled = true;
    } else {
      skillBtn.textContent = ACTION_SKILL.name;
      skillBtn.disabled = false;
    }
  }

  const repEl = $('repkit-readout');
  if (repEl) {
    const cd = c.repKitCharges < repTier.maxCharges && c.repKitCooldownSec > 0 ? ` (${c.repKitCooldownSec.toFixed(1)}s)` : '';
    repEl.textContent = `${repTier.name}: ${c.repKitCharges}/${repTier.maxCharges}${cd}`;
  }

  const playerBox = $('player-box');
  playerBox.classList.toggle('recoil', c.recoilPulse > 0);
  playerBox.classList.toggle('ffyl-active', c.ffylActiveSec > 0);

  const ffylWrap = $('ffyl-wrap');
  const ffylCdTxt = $('ffyl-cd-txt');
  if (c.ffylActiveSec > 0) {
    ffylWrap.classList.remove('hidden');
    $('ffyl-txt').textContent = `${c.ffylActiveSec.toFixed(1)}s`;
    $('ffyl-bar').style.width = `${Math.max(0, (c.ffylActiveSec / FFYL_CONFIG.durationSec) * 100).toFixed(1)}%`;
    ffylCdTxt.textContent = 'Kill enemy for Second Wind!';
  } else {
    ffylWrap.classList.add('hidden');
    ffylCdTxt.textContent = c.ffylCooldownSec > 0 ? `FFYL Recharging: ${Math.ceil(c.ffylCooldownSec)}s` : 'FFYL Ready (60s CD)';
  }

  // Enemy updates
  const e = c.enemy;
  const enemyBox = $('enemy-box');
  enemyBox.classList.toggle('detonate', c.detonatePulse > 0);
  if (e) {
    $('enemy-name').textContent = e.name;
    $('enemy-lv').textContent = e.isBoss ? `BOSS Lv ${e.level}` : `Lv ${e.level}`;

    $('enemy-shield-row').classList.toggle('hidden', e.shieldMax <= 0);
    $('enemy-armor-row').classList.toggle('hidden', e.armorMax <= 0);
    if (e.shieldMax > 0) {
      $('enemy-shield-txt').textContent = `${Math.ceil(e.shield)} / ${e.shieldMax}`;
      $('enemy-shield-bar').style.width = `${Math.max(0, (e.shield / e.shieldMax) * 100).toFixed(1)}%`;
    }
    if (e.armorMax > 0) {
      $('enemy-armor-txt').textContent = `${Math.ceil(e.armor)} / ${e.armorMax}`;
      $('enemy-armor-bar').style.width = `${Math.max(0, (e.armor / e.armorMax) * 100).toFixed(1)}%`;
    }
    $('enemy-flesh-txt').textContent = `${Math.ceil(e.flesh)} / ${e.fleshMax}`;
    $('enemy-flesh-bar').style.width = `${Math.max(0, (e.flesh / Math.max(1, e.fleshMax)) * 100).toFixed(1)}%`;

    $('enemy-atk-txt').textContent = `${e.atk} dmg (${e.atkTimerSec.toFixed(1)}s)`;
    $('enemy-atk-bar').style.width = `${Math.min(100, Math.max(0, (1 - e.atkTimerSec / Math.max(0.5, e.atkIntervalSec)) * 100)).toFixed(1)}%`;

    const pills = [];
    if (e.stickyCount > 0) pills.push(`<span class="chip" style="background:#4b3112;color:#ffca58;">×${e.stickyCount} STICKIES</span>`);
    const dotGroups = {};
    for (const d of e.dots) dotGroups[d.element] = (dotGroups[d.element] || 0) + 1;
    for (const [el, cnt] of Object.entries(dotGroups)) {
      pills.push(`<span class="chip" style="color:${ELEMENTS[el]?.color || '#fff'};">${ELEMENTS[el]?.short} DoT ×${cnt}</span>`);
    }
    $('enemy-status-pills').innerHTML = pills.join('');
  } else {
    $('enemy-name').textContent = 'Respawning...';
    $('enemy-lv').textContent = '—';
    $('enemy-shield-txt').textContent = '0 / 0';
    $('enemy-shield-bar').style.width = '0%';
    $('enemy-armor-txt').textContent = '0 / 0';
    $('enemy-armor-bar').style.width = '0%';
    $('enemy-flesh-txt').textContent = '0 / 0';
    $('enemy-flesh-bar').style.width = '0%';
    $('enemy-atk-txt').textContent = '—';
    $('enemy-atk-bar').style.width = '0%';
    $('enemy-status-pills').innerHTML = '';
  }

  $('retreat-banner').textContent = c.retreatedNotice || '';

  // DPS breakdown bar
  const t = state.telemetry;
  const totalDmg = t.directDmg + t.critDmg + t.dotDmg + t.stickyDmg;
  if (totalDmg > 0) {
    const pD = (t.directDmg / totalDmg) * 100;
    const pC = (t.critDmg / totalDmg) * 100;
    const pO = (t.dotDmg / totalDmg) * 100;
    const pS = (t.stickyDmg / totalDmg) * 100;
    $('seg-direct').style.width = `${pD.toFixed(1)}%`;
    $('seg-crit').style.width = `${pC.toFixed(1)}%`;
    $('seg-dot').style.width = `${pO.toFixed(1)}%`;
    $('seg-sticky').style.width = `${pS.toFixed(1)}%`;
    $('val-direct').textContent = `${pD.toFixed(0)}%`;
    $('val-crit').textContent = `${pC.toFixed(0)}%`;
    $('val-dot').textContent = `${pO.toFixed(0)}%`;
    $('val-sticky').textContent = `${pS.toFixed(0)}%`;
  }
  $('telemetry-total').textContent = `Total kills: ${fmtNum(state.stats.totalKills)} | Second Winds: ${state.stats.secondWinds} | Salvaged: ${fmtNum(state.stats.totalScrapped)}`;

  // Combat log diff check
  const head = state.combatLog[0]?.text || '';
  if (state.combatLog.length !== lastLogLen || head !== lastLogHead) {
    lastLogLen = state.combatLog.length;
    lastLogHead = head;
    $('combat-log').innerHTML = state.combatLog
      .map((entry) => `<div class="log-line ${entry.type}">${escapeHtml(entry.text)}</div>`)
      .join('');
  }
}

function showOfflineModal(summary) {
  if (!summary) return;
  const legsBanner = summary.newLegendaries.length > 0
    ? `<div class="panel" style="background:#382516;border-color:#ff9624;margin-bottom:10px;padding:10px;">
        <strong style="color:#ff9624;">★ NEW LEGENDARY DISCOVERED:</strong> ${summary.newLegendaries.map(escapeHtml).join(', ')}
       </div>`
    : '';
  const retreatBanner = summary.retreatedEarly
    ? `<div class="panel" style="background:#3e2020;border-color:#e04747;margin-bottom:10px;padding:10px;">
        <strong style="color:#ff9c9c;">Retreated Early:</strong> ${escapeHtml(summary.retreatedReason)}
       </div>`
    : '';

  const matsList = Object.entries(summary.materialsGained)
    .map(([k, v]) => `<span class="mat-pill cat">${escapeHtml(MATERIAL_LABELS[k] || k)} <strong>+${fmtNum(v)}</strong></span>`)
    .join('');

  const topDrops = summary.keptItems.slice(0, 6)
    .map((item) => `<span class="chip" style="color:${RARITIES[item.rarity]?.color || '#fff'};">${escapeHtml(item.name)} (Lv ${item.level})</span>`)
    .join('');

  $('offline-body').innerHTML = `
    ${legsBanner}
    ${retreatBanner}
    <div class="small muted" style="margin-bottom:10px;">Simulated <strong>${fmtDuration(summary.elapsedSec)}</strong> of <strong>${escapeHtml(summary.focus.toUpperCase())}</strong> catch-up using the exact Auto-Scrapper pipeline.</div>
    <div class="modal-summary-grid" style="margin-bottom:12px;">
      <div class="summary-stat"><span>Kills</span><strong>${fmtNum(summary.kills)}</strong></div>
      <div class="summary-stat"><span>XP Gained</span><strong>+${fmtNum(summary.xpGained)}</strong></div>
      <div class="summary-stat"><span>Cash</span><strong>+$${fmtNum(summary.cashGained)}</strong></div>
      <div class="summary-stat"><span>Salvage Parts</span><strong>+${fmtNum(summary.salvagePartsGained)}</strong></div>
      <div class="summary-stat"><span>Auto-Scrapped</span><strong>${fmtNum(summary.scrappedCount)}</strong></div>
      <div class="summary-stat"><span>Kept Drops</span><strong>${fmtNum(summary.keptItems.length)}</strong></div>
    </div>
    ${matsList ? `<div class="small muted" style="margin-bottom:6px;font-weight:700;">Materials &amp; Catalysts Gained</div><div class="materials-row" style="margin-bottom:12px;">${matsList}</div>` : ''}
    ${topDrops ? `<div class="small muted" style="margin-bottom:6px;font-weight:700;">Highlights Added to Lost Loot</div><div class="zone-layers">${topDrops}</div>` : ''}
  `;
  $('modal-offline').classList.remove('hidden');
}

function runSimSkip(seconds) {
  const summary = simulateOffline(state, seconds);
  saveState();
  renderView();
  showOfflineModal(summary);
}

// --- Static Global Event Bindings ---

function bindGlobalEvents() {
  for (const btn of document.querySelectorAll('#nav-list .nav-btn')) {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  }

  $('btn-sim-1h').addEventListener('click', () => runSimSkip(3600));
  $('btn-sim-8h').addEventListener('click', () => runSimSkip(8 * 3600));

  const closeOffline = () => $('modal-offline').classList.add('hidden');
  $('btn-close-offline').addEventListener('click', closeOffline);
  $('btn-offline-continue').addEventListener('click', closeOffline);
  $('btn-offline-open-loot').addEventListener('click', () => {
    closeOffline();
    switchView('loot');
  });

  $('btn-save-modal').addEventListener('click', () => {
    pendingResetConfirm = false;
    $('btn-reset-save').textContent = 'Reset Save';
    $('save-json-area').value = serializeState(state);
    $('modal-save').classList.remove('hidden');
  });
  $('btn-close-save').addEventListener('click', () => $('modal-save').classList.add('hidden'));
  $('btn-export-save').addEventListener('click', () => {
    $('save-json-area').value = serializeState(state);
    showToast('Export refreshed');
  });
  $('btn-copy-save').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('save-json-area').value);
      showToast('Save JSON copied');
    } catch {
      $('save-json-area').select();
      showToast('Selected — press Ctrl/Cmd+C');
    }
  });
  $('btn-import-save').addEventListener('click', () => {
    const parsed = deserializeState($('save-json-area').value);
    if (!parsed) {
      showToast('Invalid save JSON');
      return;
    }
    state = parsed;
    saveState();
    $('modal-save').classList.add('hidden');
    renderView();
    showToast('Save imported!');
  });
  $('btn-reset-save').addEventListener('click', () => {
    if (!pendingResetConfirm) {
      pendingResetConfirm = true;
      $('btn-reset-save').textContent = 'Confirm Wipe?';
      return;
    }
    pendingResetConfirm = false;
    $('btn-reset-save').textContent = 'Reset Save';
    state = createInitialState();
    saveState();
    currentView = 'combat';
    $('modal-save').classList.add('hidden');
    renderView();
    showToast('Fresh run started');
  });
}

// --- Boot & Main 100ms Tick Loop ---

bindGlobalEvents();
renderView();
if (state.lastOfflineSummary && state.lastOfflineSummary.elapsedSec >= 60) {
  showOfflineModal(state.lastOfflineSummary);
}

let activeSlotSnapshot = state.combat.activeSlot;
setInterval(() => {
  stepTick(state, TICK_MS);

  const unlockSig = getUnlockSig();
  const lootSig = getLootSig();
  const killsChanged = state.stats.totalKills !== lastRenderedKills;
  const slotChanged = state.combat.activeSlot !== activeSlotSnapshot;

  if (unlockSig !== lastRenderedUnlockSig) {
    lastRenderedUnlockSig = unlockSig;
    renderView();
    return;
  }

  if (slotChanged) {
    activeSlotSnapshot = state.combat.activeSlot;
    if (currentView === 'combat') {
      const cards = document.querySelectorAll('.loadout-grid .weapon-card');
      cards.forEach((el, idx) => el.classList.toggle('active-slot', idx === activeSlotSnapshot));
    }
  }

  if (killsChanged || lootSig !== lastRenderedLootSig) {
    lastRenderedKills = state.stats.totalKills;
    lastRenderedLootSig = lootSig;
    renderSidebar();
    // Refresh Can I Idle zone counts only when safe (keeps focus stable on Loot/Gunsmith)
    if (currentView === 'combat') {
      for (const z of ZONES) {
        const card = $(`zone-select-${z.id}`);
        if (card) {
          const cnt = card.querySelector('.small.tabular.muted');
          if (cnt) cnt.textContent = `Kills: ${fmtNum(state.zoneKills[z.id] || 0)}`;
        }
      }
      const idle = computeCanIIdle(state);
      const badge = $('idle-status-badge');
      if (badge) {
        badge.className = `idle-badge ${idle.status === 'SAFE' ? 'safe' : idle.status === 'RISKY' ? 'risky' : 'unsafe'}`;
        badge.textContent = idle.status === 'SAFE' ? '100% SAFE' : idle.status === 'RISKY' ? 'FFYL-DEPENDENT' : 'UNSAFE';
        $('idle-reason').textContent = idle.reason;
        $('idle-kills').textContent = fmtNum(idle.estKillsPerHr);
        $('idle-xp').textContent = fmtNum(idle.estXpPerHr);
        $('idle-cash').textContent = `$${fmtNum(idle.estCashPerHr)}`;
        $('idle-ttk').textContent = `${idle.avgTtkSec}s`;
      }
    }
  }

  updateLiveMetrics();
}, TICK_MS);

setInterval(saveState, 5000);
