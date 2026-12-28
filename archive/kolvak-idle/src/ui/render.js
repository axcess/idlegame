// Thin UI renderer and action dispatcher for Kolvak Idle Ring 1 MVP.
// Reads simulation state only; dispatches actions back to /src/sim/state.js.

import { ELEMENTS } from '../data/elements.js';
import { MANUFACTURERS } from '../data/manufacturers.js';
import { RARITIES, WEAPON_CHASSIS, NAMED_UNIQUES } from '../data/loot.js';
import { STARTER_ZONE, ENEMY_BY_ID } from '../data/zones.js';
import { SIM_CONFIG } from '../data/simConfig.js';

const $ = (id) => document.getElementById(id);

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function rarityCssVar(rarityId) {
  return `var(--rar-${rarityId})`;
}

export function createUiController(getState, actions) {
  let lastInventorySig = '';
  let lastEquippedId = '';
  let lastEnemyId = '';
  let lastCollectionSig = '';
  let lastLogSig = '';

  function renderEnemySelector(state) {
    const html = STARTER_ZONE.enemies.map((enemy) => {
      const active = state.combat.selectedEnemyId === enemy.id;
      const kc = state.stats.killsByEnemy[enemy.id] || 0;
      const tagClass = enemy.layers.shield > 0 ? 'shielded' : 'flesh';
      const statsLine = enemy.layers.shield > 0
        ? `SHD ${enemy.layers.shield} · FLS ${enemy.layers.flesh}`
        : `FLS ${enemy.layers.flesh}`;
      return `
        <button type="button" class="target-btn ${active ? 'active' : ''}" data-enemy-id="${enemy.id}">
          <div class="target-top">
            <span class="target-name">${escapeHtml(enemy.name)}</span>
            <span class="layer-tag ${tagClass}">${escapeHtml(enemy.tag)}</span>
          </div>
          <div class="meta-text mono">${statsLine} · KC ${kc}</div>
        </button>
      `;
    }).join('');
    $('enemy-selector').innerHTML = html;

    for (const btn of $('enemy-selector').querySelectorAll('[data-enemy-id]')) {
      btn.addEventListener('click', () => actions.onSelectEnemy(btn.dataset.enemyId));
    }
  }

  function renderEquippedSheet(state) {
    const w = state.equippedWeapon;
    if (!w) return;
    const mfr = MANUFACTURERS[w.manufacturer];
    const rar = RARITIES[w.rarity];
    const el = ELEMENTS[w.element];
    const chassis = WEAPON_CHASSIS[w.chassis];

    $('equipped-dps').textContent = `${w.dps} DPS`;
    $('equipped-sheet').innerHTML = `
      <div class="spec-sheet">
        <div class="spec-header">
          <div>
            <div class="spec-name rar-${w.rarity}">${escapeHtml(w.name)}</div>
            <div class="spec-sub">${escapeHtml(rar.label)} ${escapeHtml(mfr.name)} ${escapeHtml(chassis.label)}</div>
          </div>
          <span class="el-badge el-${w.element}">${escapeHtml(el.short)}${w.dualElement ? '/' + escapeHtml(ELEMENTS[w.dualElement].short) : ''}</span>
        </div>

        <div class="spec-grid">
          <div class="spec-cell"><span>Damage</span><strong>${w.damage}${w.pellets > 1 ? `×${w.pellets}` : ''}</strong></div>
          <div class="spec-cell"><span>Fire Rate</span><strong>${w.fireRate}/s</strong></div>
          <div class="spec-cell"><span>Crit</span><strong>${Math.round(w.critChance * 100)}% (${w.critMultiplier}×)</strong></div>
          <div class="spec-cell"><span>Magazine</span><strong>${w.magSize}</strong></div>
          <div class="spec-cell"><span>Reload</span><strong>${w.reloadSec}s</strong></div>
          <div class="spec-cell"><span>Status Proc</span><strong>${Math.round(w.procChance * 100)}%</strong></div>
        </div>

        <div class="gimmick-note">
          <strong>${escapeHtml(mfr.name)} · ${escapeHtml(mfr.gimmickName)}:</strong> ${escapeHtml(mfr.gimmickSummary)}
        </div>

        ${w.redText ? `<div class="red-text">"${escapeHtml(w.redText)}" — ${escapeHtml(w.specialSummary)}</div>` : ''}
      </div>
    `;
  }

  function renderArmory(state) {
    $('bag-count').textContent = `(${state.inventory.length}/${SIM_CONFIG.inventoryCap})`;
    $('auto-sell-select').value = state.lootFilter.autoSellUpTo;

    if (state.inventory.length === 0) {
      $('armory-list').innerHTML = '<div class="meta-text">Armory empty. Filtered drops sell automatically for Credits.</div>';
      return;
    }

    $('armory-list').innerHTML = state.inventory.map((w) => {
      const mfr = MANUFACTURERS[w.manufacturer];
      const el = ELEMENTS[w.element];
      const delta = Math.round((w.dps - state.equippedWeapon.dps) * 10) / 10;
      const deltaText = delta > 0 ? `+${delta}` : `${delta}`;
      return `
        <div class="armory-item ${w.uniqueId ? 'is-unique' : ''}" style="--item-color:${rarityCssVar(w.rarity)}">
          <div class="armory-info">
            <div class="armory-name rar-${w.rarity}">${escapeHtml(w.name)}</div>
            <div class="armory-meta mono">
              ${escapeHtml(mfr.name)} · ${escapeHtml(el.short)}${w.dualElement ? '/' + escapeHtml(ELEMENTS[w.dualElement].short) : ''} · ${w.dps} DPS (${deltaText})
            </div>
          </div>
          <button type="button" class="btn" data-equip-id="${w.id}">Equip</button>
        </div>
      `;
    }).join('');

    for (const btn of $('armory-list').querySelectorAll('[data-equip-id]')) {
      btn.addEventListener('click', () => actions.onEquipWeapon(btn.dataset.equipId));
    }
  }

  function renderCollectionLog(state) {
    const foundCount = NAMED_UNIQUES.filter((u) => (state.collectionLog[u.id] || 0) > 0).length;
    $('collection-count').textContent = `${foundCount} / ${NAMED_UNIQUES.length} Collected`;

    $('collection-list').innerHTML = NAMED_UNIQUES.map((u) => {
      const count = state.collectionLog[u.id] || 0;
      const found = count > 0;
      const sourceName = u.sourceEnemyId ? ENEMY_BY_ID[u.sourceEnemyId].name : 'Any Zone Enemy';
      return `
        <div class="collection-row ${found ? 'found' : ''}">
          <div>
            <div class="collection-title ${found ? 'rar-legendary' : ''}">${found ? escapeHtml(u.name) : 'Undiscovered Unique'}</div>
            <div class="collection-desc">${found ? escapeHtml(u.specialSummary) : `Drops from ${escapeHtml(sourceName)} (${escapeHtml(MANUFACTURERS[u.manufacturer].name)})`}</div>
          </div>
          <div class="collection-odds mono">${found ? `×${count}` : `1/${u.dropDenominator}`}</div>
        </div>
      `;
    }).join('');
  }

  function renderOfflineBanner(report) {
    const bar = $('offline-banner');
    if (!report) {
      bar.classList.add('hidden');
      return;
    }
    const mins = Math.max(1, Math.round(report.simulatedSec / 60));
    const uniqueText = report.uniqueDrops.length > 0 ? ` · Unique found: ${report.uniqueDrops.join(', ')}` : '';
    $('offline-banner-text').textContent =
      `Offline catch-up (${mins}m): ${report.kills} kills, +${report.creditsGained} credits, ${report.autoSold} auto-sold, ${report.keptCount} kept${uniqueText}.`;
    bar.classList.remove('hidden');
  }

  function syncFull() {
    const state = getState();
    lastEnemyId = state.combat.selectedEnemyId;
    lastEquippedId = state.equippedWeapon?.id || '';
    lastInventorySig = `${state.inventory.length}:${state.inventory.map((w) => w.id).join(',')}`;
    lastCollectionSig = JSON.stringify(state.collectionLog);
    lastLogSig = '';

    renderEnemySelector(state);
    renderEquippedSheet(state);
    renderArmory(state);
    renderCollectionLog(state);
    renderLive();
  }

  function renderLive() {
    const state = getState();
    const c = state.combat;

    // Header metrics
    $('hdr-credits').textContent = state.credits.toLocaleString();
    $('hdr-kills').textContent = state.stats.killsTotal.toLocaleString();
    $('hdr-xp').textContent = state.xp.toLocaleString();
    $('btn-toggle-combat').textContent = c.running ? 'Pause' : 'Resume';
    $('auto-sell-summary').textContent =
      `Auto-sold: ${state.stats.autoSoldCount} (+${state.stats.autoSoldCredits.toLocaleString()} cr) · Uniques always kept`;

    // Structural re-renders only when data changes
    const invSig = `${state.inventory.length}:${state.inventory.map((w) => w.id).join(',')}`;
    const colSig = JSON.stringify(state.collectionLog);
    if (c.selectedEnemyId !== lastEnemyId) {
      lastEnemyId = c.selectedEnemyId;
      renderEnemySelector(state);
    }
    if ((state.equippedWeapon?.id || '') !== lastEquippedId) {
      lastEquippedId = state.equippedWeapon?.id || '';
      renderEquippedSheet(state);
      renderArmory(state);
    } else if (invSig !== lastInventorySig) {
      lastInventorySig = invSig;
      renderArmory(state);
    }
    if (colSig !== lastCollectionSig) {
      lastCollectionSig = colSig;
      renderCollectionLog(state);
    }

    // Update KC labels on target buttons without re-creating buttons
    for (const btn of $('enemy-selector').querySelectorAll('[data-enemy-id]')) {
      const id = btn.dataset.enemyId;
      const def = ENEMY_BY_ID[id];
      const kc = state.stats.killsByEnemy[id] || 0;
      const statsLine = def.layers.shield > 0
        ? `SHD ${def.layers.shield} · FLS ${def.layers.flesh}`
        : `FLS ${def.layers.flesh}`;
      const meta = btn.querySelector('.meta-text');
      if (meta) meta.textContent = `${statsLine} · KC ${kc}`;
    }

    // Enemy meters
    const e = c.enemy;
    const def = ENEMY_BY_ID[c.selectedEnemyId];
    $('enemy-kc').textContent = `KC ${state.stats.killsByEnemy[c.selectedEnemyId] || 0}`;
    if (e) {
      $('enemy-name').textContent = e.name;
      $('enemy-shield-row').classList.toggle('hidden', e.shieldMax <= 0);
      if (e.shieldMax > 0) {
        $('enemy-shield-val').textContent = `${Math.ceil(e.shield)} / ${e.shieldMax}`;
        $('enemy-shield-bar').style.width = `${Math.max(0, (e.shield / e.shieldMax) * 100).toFixed(1)}%`;
      }
      $('enemy-flesh-val').textContent = `${Math.ceil(e.flesh)} / ${e.fleshMax}`;
      $('enemy-flesh-bar').style.width = `${Math.max(0, (e.flesh / e.fleshMax) * 100).toFixed(1)}%`;

      const dotSummary = e.dots.length > 0
        ? Object.entries(
          e.dots.reduce((acc, d) => {
            acc[d.element] = (acc[d.element] || 0) + 1;
            return acc;
          }, {})
        ).map(([el, count]) => `${ELEMENTS[el].label} ×${count}`).join(', ')
        : 'none';
      $('enemy-status-line').textContent = `Status: ${dotSummary}`;
      $('enemy-atk-val').textContent = `Next hit ${e.attackTimerSec.toFixed(1)}s (${e.attackDamage} dmg)`;
      $('enemy-atk-bar').style.width = `${Math.min(100, Math.max(0, (1 - e.attackTimerSec / e.attackIntervalSec) * 100)).toFixed(1)}%`;
    } else {
      $('enemy-name').textContent = `${def.name} (Respawning...)`;
      $('enemy-shield-val').textContent = '0 / 0';
      $('enemy-shield-bar').style.width = '0%';
      $('enemy-flesh-val').textContent = '0 / 0';
      $('enemy-flesh-bar').style.width = '0%';
      $('enemy-status-line').textContent = 'Status: respawning';
      $('enemy-atk-val').textContent = '—';
      $('enemy-atk-bar').style.width = '0%';
    }

    // Player cadence & vitals
    const w = state.equippedWeapon;
    if (w) {
      if (c.reloadRemainingSec > 0) {
        const total = Math.max(0.35, c.lastReloadDurationSec || w.reloadSec);
        $('cadence-label').textContent = c.reloadShaveBankSec > 0
          ? `Reloading (Deadeye -${c.reloadShaveBankSec.toFixed(2)}s)`
          : 'Reloading';
        $('cadence-val').textContent = `${c.reloadRemainingSec.toFixed(1)}s`;
        $('cadence-bar').style.width = `${Math.max(0, (1 - c.reloadRemainingSec / total) * 100).toFixed(1)}%`;
      } else {
        $('cadence-label').textContent = `Magazine — ${w.name}`;
        $('cadence-val').textContent = `${c.magAmmo} / ${w.magSize}`;
        $('cadence-bar').style.width = `${Math.max(0, (c.magAmmo / w.magSize) * 100).toFixed(1)}%`;
      }
    }

    $('player-shield-val').textContent = `${Math.round(c.playerShield)} / ${SIM_CONFIG.player.maxShield}`;
    $('player-shield-bar').style.width = `${Math.min(100, (c.playerShield / SIM_CONFIG.player.maxShield) * 100).toFixed(1)}%`;
    $('player-hp-val').textContent = `${Math.round(c.playerHp)} / ${SIM_CONFIG.player.maxHp}`;
    $('player-hp-bar').style.width = `${Math.min(100, (c.playerHp / SIM_CONFIG.player.maxHp) * 100).toFixed(1)}%`;

    // Damage breakdown
    const db = state.damageBreakdown;
    const total = db.direct + db.crit + db.dot;
    if (total > 0) {
      $('dmg-breakdown').textContent =
        `Direct ${Math.round((db.direct / total) * 100)}% · Crit ${Math.round((db.crit / total) * 100)}% · DoT ${Math.round((db.dot / total) * 100)}%`;
    }

    // Combat log diff
    const logSig = `${state.combatLog.length}:${state.combatLog[0]?.tick || 0}:${state.combatLog[0]?.text || ''}`;
    if (logSig !== lastLogSig) {
      lastLogSig = logSig;
      $('combat-log').innerHTML = state.combatLog
        .map((row) => `<div class="log-row ${row.tone}">${escapeHtml(row.text)}</div>`)
        .join('');
    }
  }

  // Bind static controls once
  $('btn-toggle-combat').addEventListener('click', () => actions.onToggleCombat());
  $('btn-offline-15m').addEventListener('click', () => actions.onSimulateOffline(15 * 60));
  $('btn-offline-1h').addEventListener('click', () => actions.onSimulateOffline(60 * 60));
  $('btn-reset').addEventListener('click', () => actions.onReset());
  $('btn-dismiss-offline').addEventListener('click', () => renderOfflineBanner(null));
  $('auto-sell-select').addEventListener('change', (e) => actions.onSetAutoSell(e.target.value));

  return { syncFull, renderLive, renderOfflineBanner };
}
