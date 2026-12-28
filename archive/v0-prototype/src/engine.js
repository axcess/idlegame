// Pure deterministic headless simulation engine for the Borderlands × Melvor Idle prototype.
// Zero DOM dependencies. Shared by live browser ticks, offline catch-up, and Node tests.

import { SAVE_VERSION, TICK_MS, LOST_LOOT_CAP, MAX_SKILL_LEVEL, RARITY_ORDER, RARITIES, LAYER_ORDER, ELEMENTS, ELEMENTAL_ONLY, MANUFACTURER_ORDER, MANUFACTURERS, WEAPON_TYPE_ORDER, WEAPON_TYPES, PART_SLOT_ORDER, WEAPON_PARTS, LICENSED_PARTS, LICENSED_PART_ORDER, LEGENDARY_SPECS, LEGENDARY_BY_ID, SHIELD_ARCHETYPES, SHIELD_ARCHETYPE_ORDER, ZONES, ZONE_BY_ID, MAYHEM_TIERS, SCAVENGING_NODES, SCAVENGING_NODE_BY_ID, FORGE_RECIPES, REP_KIT_TIERS, STIM_BY_ID, ACTION_SKILL, FFYL_CONFIG, BIO_VAT_CONFIG, xpForLevel, levelFromXp, getMasteryPoolBonus } from './data.js';

let _uidCounter = 1;

function nextId(prefix) {
  _uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${_uidCounter.toString(36)}`;
}

function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function safeNum(val, fallback = 0) {
  return Number.isFinite(val) ? val : fallback;
}

function pick(arr, rng) {
  return arr[Math.floor(clamp(rng(), 0, 0.999999) * arr.length)];
}

function pickWeighted(entries, rng) {
  let total = 0;
  for (const e of entries) total += Math.max(0, e.weight);
  if (total <= 0) return entries[0].value;
  let roll = rng() * total;
  for (const e of entries) {
    roll -= Math.max(0, e.weight);
    if (roll <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

function pushLog(state, text, type = 'info') {
  if (!state.combatLog) state.combatLog = [];
  state.combatLog.unshift({ text, type, t: Math.floor(state.totalPlaySec) });
  if (state.combatLog.length > 36) state.combatLog.length = 36;
}

export function getPlayerMaxHp(state) {
  const combatLv = levelFromXp(state.skills.combat.xp);
  return Math.round(120 + (combatLv - 1) * 18);
}

export function getUnlockedWeaponSlots(state) {
  let slots = 1;
  if (state.unlocks.slot2) slots = 2;
  if (state.unlocks.slot3) slots = 3;
  if (state.unlocks.slot4) slots = 4;
  return slots;
}

export function getEquippedShieldStats(state) {
  const s = state.equippedShield;
  if (!s) return { capacity: 50, rechargeRate: 12, rechargeDelaySec: 2.5, archetype: 'standard', novaDmg: 0, ampBonus: 0 };
  return {
    capacity: safeNum(s.capacity, 50),
    rechargeRate: safeNum(s.rechargeRate, 12),
    rechargeDelaySec: safeNum(s.rechargeDelaySec, 2.5),
    archetype: s.archetype || 'standard',
    novaDmg: safeNum(s.novaDmg, 0),
    ampBonus: safeNum(s.ampBonus, 0),
  };
}

export function getRepKitTier(state) {
  const idx = clamp((state.chemLab.repKitTier || 1) - 1, 0, REP_KIT_TIERS.length - 1);
  return REP_KIT_TIERS[idx];
}

export function findPartDef(slot, partId) {
  const list = WEAPON_PARTS[slot];
  if (!list) return null;
  return list.find((p) => p.id === partId) || list[0];
}

export function recomputeWeaponStats(weapon) {
  const mfr = MANUFACTURERS[weapon.manufacturer] || MANUFACTURERS.jakobs;
  const wType = WEAPON_TYPES[weapon.type] || WEAPON_TYPES.pistol;
  const rarity = RARITIES[weapon.rarity] || RARITIES.common;
  const legSpec = weapon.legendaryId ? LEGENDARY_BY_ID[weapon.legendaryId] : null;
  const level = Math.max(1, safeNum(weapon.level, 1));
  const levelScale = Math.pow(1.135, level - 1);

  let dmgMult = 1;
  let rpmMult = 1;
  let reloadMult = 1;
  let magMult = 1;
  let swapMult = 1;
  let critAdd = 0;
  let procAdd = 0;

  for (const slot of PART_SLOT_ORDER) {
    const partId = weapon.parts ? weapon.parts[slot] : null;
    const p = partId ? findPartDef(slot, partId) : null;
    if (!p) continue;
    dmgMult *= p.dmgMult;
    rpmMult *= p.rpmMult;
    reloadMult *= p.reloadMult;
    magMult *= p.magMult;
    swapMult *= p.swapMult;
    critAdd += p.critAdd;
    procAdd += p.procAdd;
  }

  if (legSpec) {
    dmgMult *= legSpec.dmgMult || 1;
    rpmMult *= legSpec.rpmMult || 1;
    reloadMult *= legSpec.reloadMult || 1;
    critAdd += legSpec.critAdd || 0;
  }

  const replicaMult = weapon.isReplica ? 0.85 : 1.0;
  const pellets = legSpec?.pelletsOverride || wType.pellets;
  const rawPelletDmg = wType.baseDmg * levelScale * rarity.mult * mfr.dmgMult * dmgMult * replicaMult;
  const damagePerPellet = Math.max(1, Math.round(rawPelletDmg * 10) / 10);
  const fireRate = Math.max(0.5, Math.round(wType.rpm * mfr.rpmMult * rpmMult * 100) / 100);
  const magSize = legSpec?.magOverride || Math.max(2, Math.round(wType.mag * mfr.magMult * magMult));
  const reloadSec = Math.max(0.45, Math.round(wType.reloadSec * mfr.reloadMult * reloadMult * 100) / 100);
  const swapSec = Math.max(0.15, Math.round(wType.swapSec * swapMult * 100) / 100);

  const licensed = weapon.licensedPart ? LICENSED_PARTS[weapon.licensedPart] : null;
  const critChance = clamp(wType.critBase + mfr.critBonus + critAdd + (licensed?.critAdd || 0), 0.05, 0.85);
  const critMult = mfr.critMult;

  const elDef = ELEMENTS[weapon.element] || ELEMENTS.kinetic;
  const procChance = elDef.id === 'kinetic'
    ? 0
    : clamp(elDef.baseProcChance * mfr.procMult + procAdd + (licensed?.procAdd || 0), 0.05, 0.95);

  const dotMult = mfr.dotMult + (licensed?.dotMultAdd || 0);
  const maxDotStacks = (mfr.maxDotStacks || 1) + (licensed?.extraDotStack || 0);

  weapon.pellets = pellets;
  weapon.damage = damagePerPellet;
  weapon.fireRate = fireRate;
  weapon.magSize = magSize;
  weapon.reloadSec = reloadSec;
  weapon.swapSec = swapSec;
  weapon.critChance = Math.round(critChance * 1000) / 1000;
  weapon.critMult = critMult;
  weapon.accuracy = wType.accuracy;
  weapon.procChance = Math.round(procChance * 1000) / 1000;
  weapon.dotMult = Math.round(dotMult * 100) / 100;
  weapon.maxDotStacks = maxDotStacks;

  // Derived gimmick params (also usable by Licensed Parts!)
  weapon.ricochetPct = Math.max(mfr.ricochetPct || 0, licensed?.ricochetPct || 0);
  weapon.stickyBaseRatio = legSpec?.stickyBaseRatio || Math.max(mfr.stickyBaseRatio || 0, licensed?.stickyBaseRatio || 0);
  weapon.stickyBonusPerStack = Math.max(mfr.stickyBonusPerStack || 0, licensed?.stickyBonusPerStack || 0);
  weapon.spinUpMaxBonus = legSpec?.spinUpMaxBonus || Math.max(mfr.spinUpMaxBonus || 0, licensed?.spinUpMaxBonus || 0);
  weapon.layerBreakBurstMult = mfr.layerBreakBurstMult || 0;
  weapon.dualElement = legSpec?.dualElement || null;
  weapon.guaranteedCritDot = Boolean(legSpec?.guaranteedCritDot);
  weapon.refundMagChance = legSpec?.refundMagChance || 0;
  weapon.arcEveryN = legSpec?.arcEveryN || 0;
  weapon.arcMult = legSpec?.arcMult || 0;
  weapon.airburstArmorMult = legSpec?.airburstArmorMult || 1;
  weapon.redText = legSpec?.redText || null;
  weapon.effectSummary = legSpec?.effectSummary || null;

  weapon.dps = computeWeaponEffectiveDps(weapon);
  weapon.score = computeWeaponScore(weapon);
  return weapon;
}

export function computeWeaponEffectiveDps(weapon) {
  if (!weapon) return 0;
  const dmg = safeNum(weapon.damage, 1);
  const pellets = Math.max(1, safeNum(weapon.pellets, 1));
  const fr = Math.max(0.2, safeNum(weapon.fireRate, 1));
  const mag = Math.max(1, safeNum(weapon.magSize, 1));
  const reload = Math.max(0.25, safeNum(weapon.reloadSec, 1));
  const critChance = clamp(weapon.critChance, 0, 0.9);
  const critMult = Math.max(1, safeNum(weapon.critMult, 1.8));
  const acc = clamp(weapon.accuracy || 0.9, 0.5, 1.0);

  const effMag = weapon.refundMagChance ? mag / Math.max(0.2, 1 - weapon.refundMagChance) : mag;
  const spinUpMult = weapon.spinUpMaxBonus ? 1 + weapon.spinUpMaxBonus * 0.45 : 1;
  const fireWindow = effMag / (fr * spinUpMult);
  const cycleSec = fireWindow + reload;

  const avgCritFactor = 1 + critChance * (critMult - 1);
  const shotDmg = dmg * pellets * acc * avgCritFactor;

  let gimmickMult = 1.0;
  if (weapon.ricochetPct > 0) gimmickMult += critChance * weapon.ricochetPct * 0.7;
  if (weapon.stickyBaseRatio > 0) {
    const avgStacks = Math.min(20, effMag * pellets * acc * 0.7);
    gimmickMult += weapon.stickyBaseRatio * (1 + avgStacks * weapon.stickyBonusPerStack) * 0.45;
  }
  if (weapon.procChance > 0 && weapon.element !== 'kinetic') {
    gimmickMult += weapon.procChance * (ELEMENTS[weapon.element]?.dotPct || 0.4) * (weapon.dotMult || 1) * 0.5;
  }
  if (weapon.arcEveryN > 0) gimmickMult += (weapon.arcMult || 1) / weapon.arcEveryN;
  if (weapon.dualElement) gimmickMult *= 1.15;

  return Math.round(((shotDmg * effMag * gimmickMult) / Math.max(0.25, cycleSec)) * 10) / 10;
}

export function computeWeaponScore(weapon) {
  if (!weapon) return 0;
  const dps = computeWeaponEffectiveDps(weapon);
  const tinkerBonus = (weapon.maxTinkers || 0) * 0.04;
  const licensedBonus = weapon.licensedPart ? 0.08 : 0;
  const legBonus = weapon.rarity === 'legendary' ? 0.1 : 0;
  return Math.round(dps * (1 + tinkerBonus + licensedBonus + legBonus) * 10) / 10;
}

export function generateWeapon(level, options = {}, rng = Math.random) {
  const safeLevel = Math.max(1, Math.round(safeNum(level, 1)));
  const legSpec = options.legendaryId ? LEGENDARY_BY_ID[options.legendaryId] : null;
  const rarityId = legSpec ? 'legendary' : (options.rarity || 'common');
  const rarity = RARITIES[rarityId] || RARITIES.common;

  const mfrId = legSpec?.manufacturer || options.manufacturer || pick(MANUFACTURER_ORDER, rng);
  const mfr = MANUFACTURERS[mfrId] || MANUFACTURERS.jakobs;

  const typeId = legSpec?.type || options.type || pick(WEAPON_TYPE_ORDER, rng);
  const wType = WEAPON_TYPES[typeId] || WEAPON_TYPES.pistol;

  let element = legSpec?.element || options.element || null;
  if (!element) {
    if (mfr.forceElemental) {
      element = pick(ELEMENTAL_ONLY, rng);
    } else if (mfr.allowElemental && rng() < (mfr.elementalChance || 0.35)) {
      element = pick(ELEMENTAL_ONLY, rng);
    } else {
      element = 'kinetic';
    }
  }

  const parts = {};
  for (const slot of PART_SLOT_ORDER) {
    const pDef = pick(WEAPON_PARTS[slot], rng);
    parts[slot] = pDef.id;
  }

  // Licensed Part roll (rare+, boosted by options.licensedBonus)
  let licensedPart = null;
  const licChance = rarity.licensedChance + safeNum(options.licensedBonus, 0);
  if (!options.isReplica && licChance > 0 && rng() < licChance) {
    const candidates = LICENSED_PART_ORDER.filter((id) => LICENSED_PARTS[id].manufacturer !== mfrId);
    licensedPart = pick(candidates, rng);
  }

  const prefix = legSpec ? '' : `${pick(mfr.prefixes, rng)} `;
  const name = legSpec ? legSpec.name : `${prefix}${pick(wType.names, rng)}`;
  const isReplica = Boolean(options.isReplica);

  const weapon = {
    id: nextId('wpn'),
    kind: 'weapon',
    name,
    level: safeLevel,
    rarity: rarity.id,
    manufacturer: mfr.id,
    type: wType.id,
    element,
    parts,
    licensedPart,
    legendaryId: legSpec?.id || null,
    isReplica,
    maxTinkers: isReplica ? 0 : rarity.tinkerSlots,
    tinkersUsed: 0,
    tinkeredSlots: [],
  };

  return recomputeWeaponStats(weapon);
}

export function generateShield(level, options = {}, rng = Math.random) {
  const safeLevel = Math.max(1, Math.round(safeNum(level, 1)));
  const rarityId = options.rarity || 'common';
  const rarity = RARITIES[rarityId] || RARITIES.common;
  const archetypeId = options.archetype || pick(SHIELD_ARCHETYPE_ORDER, rng);
  const arch = SHIELD_ARCHETYPES[archetypeId] || SHIELD_ARCHETYPES.standard;
  const levelScale = Math.pow(1.13, safeLevel - 1);

  const capacity = Math.round(48 * levelScale * rarity.mult * arch.capMult);
  const rechargeRate = Math.round(11 * levelScale * rarity.mult * arch.rateMult * 10) / 10;
  const rechargeDelaySec = Math.max(1.2, Math.round(2.7 * arch.delayMult * (1 - (RARITY_ORDER.indexOf(rarity.id) * 0.04)) * 100) / 100);
  const novaElement = arch.id === 'nova' ? pick(ELEMENTAL_ONLY, rng) : null;
  const novaDmg = arch.id === 'nova' ? Math.round(28 * levelScale * rarity.mult) : 0;
  const ampBonus = arch.id === 'amp' ? arch.ampBonus : 0;

  return {
    id: nextId('shd'),
    kind: 'shield',
    name: `${arch.label} Barrier Mk.${Math.max(1, Math.ceil(safeLevel / 3))}`,
    level: safeLevel,
    rarity: rarity.id,
    archetype: arch.id,
    capacity,
    rechargeRate,
    rechargeDelaySec,
    novaElement,
    novaDmg,
    ampBonus,
    effect: arch.effect,
    score: Math.round(capacity * (1 + (ampBonus ? 0.45 : 0) + (novaDmg ? 0.25 : 0))),
  };
}

function spawnEnemy(state, zoneIdOverride, mayhemOverride, rng = Math.random) {
  const zone = ZONE_BY_ID[zoneIdOverride || state.combat.zoneId] || ZONES[0];
  const mayhemLv = mayhemOverride !== undefined ? mayhemOverride : state.combat.mayhemLevel;
  const mayhem = MAYHEM_TIERS[clamp(mayhemLv, 0, MAYHEM_TIERS.length - 1)] || MAYHEM_TIERS[0];
  const template = pick(zone.enemies, rng);

  const shieldMax = Math.round(template.shield * mayhem.hpMult);
  const armorMax = Math.round(template.armor * mayhem.hpMult);
  const fleshMax = Math.round(template.flesh * mayhem.hpMult);

  return {
    id: template.id,
    name: template.name,
    level: template.level,
    isBoss: Boolean(template.isBoss),
    zoneId: zone.id,
    shieldMax,
    shield: shieldMax,
    armorMax,
    armor: armorMax,
    fleshMax,
    flesh: fleshMax,
    atk: Math.max(1, Math.round(template.atk * mayhem.dmgMult)),
    atkIntervalSec: template.atkIntervalSec,
    atkTimerSec: template.atkIntervalSec,
    xp: Math.round(template.xp * mayhem.xpMult),
    cash: Math.round(template.cash * mayhem.cashMult),
    catalystChance: template.catalystChance,
    dots: [],
    stickyCount: 0,
    stickyDmgPool: 0,
    stickyElement: 'kinetic',
    stickyBonusPerStack: 0.04,
  };
}

export function createInitialState() {
  const starterWeapon = generateWeapon(1, { manufacturer: 'jakobs', type: 'pistol', rarity: 'uncommon', element: 'kinetic' }, () => 0.15);
  starterWeapon.name = 'Frontier Sidearm';
  const starterShield = generateShield(1, { archetype: 'standard', rarity: 'common' }, () => 0.2);

  const state = {
    version: SAVE_VERSION,
    lastSavedAt: Date.now(),
    totalPlaySec: 0,
    focus: 'combat', // 'combat' | 'scavenging'
    cash: 60,
    salvageParts: 4,
    materials: {
      scrapAlloy: 0,
      hardenedAlloy: 0,
      eridianAlloy: 0,
      salvageLeads: 0,
      alienSpores: 0,
      bioReagents: 0,
    },
    partChips: {}, // key: `${slot}:${partId}` => count
    licensedChips: {}, // key: licensedPartId => count
    stimsOwned: { adrenaline: 0, aegis: 0 },
    activeStims: { adrenalineSec: 0, aegisSec: 0 },
    skills: {
      combat: { xp: 0 },
      scavenging: {
        xp: 0,
        activeNodeId: 'rust_pile',
        progressSec: 0,
        mastery: { rust_pile: 0, convoy_hull: 0, vault_debris: 0 },
        masteryPool: 0,
      },
      gunsmith: { xp: 0 },
      chemlab: { xp: 0 },
    },
    manufacturerLoyalty: { jakobs: 0, maliwan: 0, torgue: 0, vladof: 0 },
    chemLab: {
      repKitTier: 1,
      bioVats: [
        { active: true, usingSpore: false, progressSec: 0 },
        { active: false, usingSpore: false, progressSec: 0 },
      ],
      autoReplantSpores: true,
    },
    unlocks: {
      slot2: false,
      slot3: false,
      slot4: false,
      relayYard: false,
      foundry: false,
      kraggBoss: false,
      gunsmith: false,
      chemLab: false,
      autoSwapRules: false,
      mayhem: false,
    },
    zoneKills: { dustbowl: 0, relay_yard: 0, foundry: 0, kragg_boss: 0 },
    loadout: [starterWeapon, null, null, null],
    equippedShield: starterShield,
    lostLoot: [],
    scrapper: {
      minKeepRarity: 'rare',
      onlyKeepHigherDps: false,
      alwaysKeepNewLegendary: true,
      alwaysKeepLicensed: true,
      autoScrapShieldsBelowScore: true,
    },
    codex: {}, // legendaryId => { discovered: true, count: N }
    combat: {
      zoneId: 'dustbowl',
      mayhemLevel: 0,
      activeSlot: 0,
      autoSwapMode: 'auto_layer', // 'auto_layer' | 'custom' | 'manual'
      layerSlots: { shield: 0, armor: 0, flesh: 0 },
      magAmmo: starterWeapon.magSize,
      fireCooldownSec: 0.15,
      reloadRemainingSec: 0,
      swapRemainingSec: 0,
      shotsInMag: 0,
      shotCounter: 0,
      playerHp: 120,
      playerShield: starterShield.capacity,
      shieldDelayTimerSec: 0,
      repKitCharges: 2,
      repKitCooldownSec: 0,
      repKitThreshold: 0.5,
      actionSkillMode: 'auto', // 'auto' | 'manual'
      actionSkillCooldownSec: 0,
      actionSkillActiveSec: 0,
      ffylActiveSec: 0,
      ffylCooldownSec: 0,
      enemy: null,
      enemyRespawnSec: 0,
      retreatedNotice: null,
      recoilPulse: 0,
      detonatePulse: 0,
    },
    telemetry: {
      kills: 0,
      directDmg: 0,
      critDmg: 0,
      dotDmg: 0,
      stickyDmg: 0,
      elapsedSec: 0,
    },
    stats: {
      totalKills: 0,
      totalScrapped: 0,
      totalDrops: 0,
      totalLegendariesFound: 0,
      totalTinkers: 0,
      secondWinds: 0,
    },
    combatLog: [],
    lastOfflineSummary: null,
  };

  state.combat.enemy = spawnEnemy(state, 'dustbowl', 0, () => 0.1);
  pushLog(state, 'Deployed to Dustbowl Outskirts. Auto-Scrapper online.', 'system');
  return state;
}

export function canAccessZone(state, zoneId) {
  const zone = ZONE_BY_ID[zoneId];
  if (!zone) return false;
  if (!zone.unlockReq) return true;
  const combatLv = levelFromXp(state.skills.combat.xp);
  const prevKills = state.zoneKills[zone.unlockReq.prevZoneId] || 0;
  return prevKills >= zone.unlockReq.prevKills || combatLv >= zone.unlockReq.orCombatLevel;
}

export function evaluateUnlocks(state) {
  const combatLv = levelFromXp(state.skills.combat.xp);
  const newlyUnlocked = [];

  if (!state.unlocks.relayYard && ((state.zoneKills.dustbowl || 0) >= 8 || combatLv >= 3)) {
    state.unlocks.relayYard = true;
    state.unlocks.slot2 = true;
    state.unlocks.gunsmith = true;
    newlyUnlocked.push('Static Relay Yard, Weapon Slot 2 & Gunsmithing unlocked!');
  }

  if (!state.unlocks.foundry && ((state.zoneKills.relay_yard || 0) >= 12 || combatLv >= 6)) {
    state.unlocks.foundry = true;
    state.unlocks.slot3 = true;
    state.unlocks.autoSwapRules = true;
    state.unlocks.chemLab = true;
    if (state.chemLab.bioVats[1]) state.chemLab.bioVats[1].active = true;
    newlyUnlocked.push('Ironclad Foundry, Weapon Slot 3, Auto-Swap Rules & Chem-Lab unlocked!');
  }

  if (!state.unlocks.kraggBoss && ((state.zoneKills.foundry || 0) >= 12 || combatLv >= 9)) {
    state.unlocks.kraggBoss = true;
    newlyUnlocked.push('Boss Arena unlocked: Foreman Kragg, Foundry Warden!');
  }

  if (!state.unlocks.mayhem && (state.zoneKills.kragg_boss || 0) >= 1) {
    state.unlocks.mayhem = true;
    state.unlocks.slot4 = true;
    newlyUnlocked.push('Foreman Kragg defeated! Weapon Slot 4 & Mayhem 1–3 unlocked!');
  }

  for (const msg of newlyUnlocked) pushLog(state, msg, 'system');
  return newlyUnlocked;
}

function getActiveLayer(enemy) {
  if (!enemy) return 'flesh';
  if (enemy.shield > 0) return 'shield';
  if (enemy.armor > 0) return 'armor';
  return 'flesh';
}

function findBestSlotForLayer(state, layer) {
  const maxSlots = getUnlockedWeaponSlots(state);
  const mode = state.combat.autoSwapMode || 'auto_layer';

  if (mode === 'manual') {
    const idx = clamp(state.combat.activeSlot, 0, maxSlots - 1);
    return state.loadout[idx] ? idx : 0;
  }

  if (mode === 'custom') {
    const desired = clamp(state.combat.layerSlots?.[layer] ?? 0, 0, maxSlots - 1);
    if (state.loadout[desired]) return desired;
  }

  // auto_layer: pick equipped weapon with highest effective DPS × layer elemental multiplier
  let bestSlot = 0;
  let bestScore = -1;
  for (let i = 0; i < maxSlots; i += 1) {
    const w = state.loadout[i];
    if (!w) continue;
    const el1 = ELEMENTS[w.element] || ELEMENTS.kinetic;
    let layerMult = el1.mult[layer] ?? 1.0;
    if (w.dualElement && ELEMENTS[w.dualElement]) {
      layerMult = Math.max(layerMult, ELEMENTS[w.dualElement].mult[layer] ?? 1.0);
    }
    if (layer === 'armor' && w.airburstArmorMult > 1) {
      layerMult *= w.airburstArmorMult;
    }
    const eff = computeWeaponEffectiveDps(w) * layerMult;
    if (eff > bestScore) {
      bestScore = eff;
      bestSlot = i;
    }
  }
  return bestSlot;
}

function recordDamageTelemetry(state, bucket, amount) {
  if (!state.telemetry || amount <= 0) return;
  if (bucket === 'crit') state.telemetry.critDmg += amount;
  else if (bucket === 'dot') state.telemetry.dotDmg += amount;
  else if (bucket === 'sticky') state.telemetry.stickyDmg += amount;
  else state.telemetry.directDmg += amount;
}

function applyDamageToEnemy(state, enemy, rawAmount, elementId, bucket = 'direct', isQuiet = false) {
  if (!enemy || rawAmount <= 0) return 0;
  const el = ELEMENTS[elementId] || ELEMENTS.kinetic;
  let remainingRaw = rawAmount;
  let totalDealt = 0;

  for (const layer of LAYER_ORDER) {
    if (remainingRaw <= 0) break;
    const cur = enemy[layer] || 0;
    if (cur <= 0) continue;

    const mult = el.mult[layer] ?? 1.0;
    const effective = remainingRaw * mult;

    if (effective >= cur) {
      enemy[layer] = 0;
      totalDealt += cur;
      remainingRaw -= cur / Math.max(0.1, mult);

      // Maliwan layer break burst
      const activeWeapon = state.loadout[state.combat.activeSlot];
      if (activeWeapon && activeWeapon.layerBreakBurstMult > 0 && remainingRaw >= 0 && (layer === 'shield' || layer === 'armor')) {
        const bonus = activeWeapon.damage * activeWeapon.layerBreakBurstMult;
        if (!isQuiet) pushLog(state, `${activeWeapon.name} shattered ${layer.toUpperCase()} (+${Math.round(bonus)} burst)`, 'detonate');
        totalDealt += applyDamageToEnemy(state, enemy, bonus, activeWeapon.element, 'dot', isQuiet);
      }
    } else {
      enemy[layer] = cur - effective;
      totalDealt += effective;
      remainingRaw = 0;
    }
  }

  recordDamageTelemetry(state, bucket, totalDealt);
  return totalDealt;
}

function detonateStickies(state, enemy, isQuiet = false) {
  if (!enemy || enemy.stickyCount <= 0 || enemy.stickyDmgPool <= 0) return 0;
  const count = enemy.stickyCount;
  const bonusMult = 1 + count * (enemy.stickyBonusPerStack || 0.04);
  const dmg = enemy.stickyDmgPool * bonusMult;
  const el = enemy.stickyElement || 'kinetic';

  enemy.stickyCount = 0;
  enemy.stickyDmgPool = 0;
  state.combat.detonatePulse = 3;

  const dealt = applyDamageToEnemy(state, enemy, dmg, el, 'sticky', isQuiet);
  if (!isQuiet) pushLog(state, `Detonated x${count} Stickies for ${Math.round(dealt)} dmg!`, 'detonate');
  return dealt;
}

function addDotStack(enemy, elementId, dmgPerSec, maxStacks) {
  const el = ELEMENTS[elementId];
  if (!el || el.dotDurationSec <= 0 || dmgPerSec <= 0) return;

  const existing = enemy.dots.filter((d) => d.element === elementId);
  if (existing.length < maxStacks) {
    enemy.dots.push({
      element: elementId,
      dmgPerSec,
      remainingSec: el.dotDurationSec,
    });
  } else {
    // Refresh shortest remaining DoT stack, upgrading DPS if stronger
    existing.sort((a, b) => a.remainingSec - b.remainingSec);
    existing[0].remainingSec = el.dotDurationSec;
    existing[0].dmgPerSec = Math.max(existing[0].dmgPerSec, dmgPerSec);
  }
}

export function evaluateAutoScrapper(state, item) {
  const rules = state.scrapper || {};
  const rarity = RARITIES[item.rarity] || RARITIES.common;
  const minIdx = RARITY_ORDER.indexOf(rules.minKeepRarity || 'rare');
  const itemIdx = RARITY_ORDER.indexOf(item.rarity);

  // Guaranteed keep checks
  if (item.kind === 'weapon' && item.legendaryId && rules.alwaysKeepNewLegendary && !state.codex[item.legendaryId]) {
    return { action: 'keep', reason: 'New Legendary', cash: 0, parts: 0 };
  }
  if (item.kind === 'weapon' && item.licensedPart && rules.alwaysKeepLicensed && itemIdx >= RARITY_ORDER.indexOf('rare')) {
    return { action: 'keep', reason: 'Licensed Part', cash: 0, parts: 0 };
  }

  let keep = itemIdx >= minIdx;

  if (keep && item.kind === 'weapon' && rules.onlyKeepHigherDps && item.rarity !== 'legendary') {
    const equippedDps = state.loadout
      .filter(Boolean)
      .map((w) => computeWeaponEffectiveDps(w));
    const floor = equippedDps.length > 0 ? Math.min(...equippedDps) : 0;
    if (computeWeaponEffectiveDps(item) <= floor) {
      keep = false;
    }
  }

  if (keep && item.kind === 'shield' && rules.autoScrapShieldsBelowScore) {
    const eqScore = state.equippedShield ? state.equippedShield.score : 0;
    if (item.score <= eqScore) keep = false;
  }

  if (!keep) {
    const lvFactor = 1 + (Math.max(1, item.level) - 1) * 0.14;
    return {
      action: 'scrap',
      reason: 'Filtered Junk',
      cash: Math.round(rarity.scrapCash * lvFactor),
      parts: Math.max(1, Math.round(rarity.scrapParts * (1 + (item.level - 1) * 0.06))),
    };
  }

  return { action: 'keep', reason: `${rarity.label} Keep`, cash: 0, parts: 0 };
}

function addItemToLostLoot(state, item) {
  if (!state.lostLoot) state.lostLoot = [];
  if (state.lostLoot.length < LOST_LOOT_CAP) {
    state.lostLoot.push(item);
    return { added: true, evictedCash: 0, evictedParts: 0 };
  }

  // Never evict an uncollected Legendary if a lower-priority item exists
  let evictIdx = -1;
  let lowestPriority = Infinity;
  for (let i = 0; i < state.lostLoot.length; i += 1) {
    const cur = state.lostLoot[i];
    const isProtectedLeg = cur.kind === 'weapon' && cur.legendaryId && !state.codex[cur.legendaryId];
    const priority = RARITY_ORDER.indexOf(cur.rarity) * 10000 + (cur.score || cur.dps || 0) + (isProtectedLeg ? 1e8 : 0);
    if (priority < lowestPriority) {
      lowestPriority = priority;
      evictIdx = i;
    }
  }

  const newProtected = item.kind === 'weapon' && item.legendaryId && !state.codex[item.legendaryId];
  const newPriority = RARITY_ORDER.indexOf(item.rarity) * 10000 + (item.score || item.dps || 0) + (newProtected ? 1e8 : 0);

  if (evictIdx >= 0 && newPriority >= lowestPriority) {
    const [evicted] = state.lostLoot.splice(evictIdx, 1);
    const rar = RARITIES[evicted.rarity] || RARITIES.common;
    const cash = Math.round(rar.scrapCash * (1 + (evicted.level - 1) * 0.14));
    const parts = Math.max(1, Math.round(rar.scrapParts * (1 + (evicted.level - 1) * 0.06)));
    state.cash += cash;
    state.salvageParts += parts;
    state.lostLoot.push(item);
    return { added: true, evictedCash: cash, evictedParts: parts };
  }

  // Otherwise scrap incoming item inline
  const rar = RARITIES[item.rarity] || RARITIES.common;
  const cash = Math.round(rar.scrapCash * (1 + (item.level - 1) * 0.14));
  const parts = Math.max(1, Math.round(rar.scrapParts * (1 + (item.level - 1) * 0.06)));
  state.cash += cash;
  state.salvageParts += parts;
  return { added: false, evictedCash: cash, evictedParts: parts };
}

function rollRarity(lootBonus, isBoss, mayhem, rng) {
  // World-drop Legendary rate tuned strictly scarce per DDR-007 (~1-2 per 8h AFK midgame)
  const worldLegChance = (isBoss ? 0.025 : 0.00038) * (mayhem.worldLegMult || 1);
  if (rng() < worldLegChance) return 'legendary';

  const bonus = safeNum(lootBonus, 0);
  const r = rng();
  if (r < (isBoss ? 0.24 : 0.05) + bonus * 0.12) return 'epic';
  if (r < (isBoss ? 0.65 : 0.24) + bonus * 0.25) return 'rare';
  if (r < (isBoss ? 1.0 : 0.6) + bonus * 0.15) return 'uncommon';
  return 'common';
}

export function rollEnemyDrop(state, enemy, zone, mayhem, rng = Math.random) {
  const items = [];
  const dropCount = zone.isBossZone ? (zone.bossDropCount || 2) : (rng() < zone.dropChance ? 1 : 0);

  for (let i = 0; i < dropCount; i += 1) {
    // Dedicated boss Legendary roll first
    if (zone.isBossZone && zone.dedicatedPool && zone.dedicatedPool.length > 0) {
      const dedChance = (zone.dedicatedChance || 0.1) + (mayhem.dedicatedBonus || 0);
      if (rng() < dedChance) {
        const legId = pick(zone.dedicatedPool, rng);
        items.push(generateWeapon(enemy.level, { legendaryId: legId, licensedBonus: mayhem.lootBonus * 0.35 }, rng));
        continue;
      }
    }

    // Small chance to drop a Shield instead of a weapon
    if (rng() < 0.17) {
      const rarity = rollRarity(mayhem.lootBonus, Boolean(zone.isBossZone), mayhem, rng);
      items.push(generateShield(enemy.level, { rarity: rarity === 'legendary' ? 'epic' : rarity }, rng));
      continue;
    }

    const rarity = rollRarity(mayhem.lootBonus, Boolean(zone.isBossZone), mayhem, rng);
    if (rarity === 'legendary') {
      const worldLegs = LEGENDARY_SPECS.filter((l) => l.source === 'world').map((l) => l.id);
      items.push(generateWeapon(enemy.level, { legendaryId: pick(worldLegs, rng), licensedBonus: mayhem.lootBonus * 0.3 }, rng));
    } else {
      items.push(generateWeapon(enemy.level, { rarity, licensedBonus: mayhem.lootBonus * 0.3 }, rng));
    }
  }

  return items;
}

function handleDroppedItem(state, item, summary = null, isQuiet = false) {
  state.stats.totalDrops += 1;
  if (item.kind === 'weapon' && item.legendaryId) {
    const isNew = !state.codex[item.legendaryId];
    if (isNew) {
      state.codex[item.legendaryId] = { discovered: true, count: 1 };
      state.stats.totalLegendariesFound += 1;
      if (summary) summary.newLegendaries.push(item.name);
      if (!isQuiet) pushLog(state, `★ NEW LEGENDARY: ${item.name}!`, 'legendary');
    } else {
      state.codex[item.legendaryId].count += 1;
      state.stats.totalLegendariesFound += 1;
      if (!isQuiet) pushLog(state, `★ Legendary drop: ${item.name}`, 'legendary');
    }
  }

  const verdict = evaluateAutoScrapper(state, item);
  if (verdict.action === 'scrap') {
    state.cash += verdict.cash;
    state.salvageParts += verdict.parts;
    state.stats.totalScrapped += 1;
    if (item.kind === 'weapon' && state.manufacturerLoyalty[item.manufacturer] !== undefined) {
      state.manufacturerLoyalty[item.manufacturer] += 1;
    }
    if (summary) {
      summary.scrappedCount += 1;
      summary.cashGained += verdict.cash;
      summary.salvagePartsGained += verdict.parts;
    }
  } else {
    const res = addItemToLostLoot(state, item);
    if (res.evictedCash || res.evictedParts) {
      if (summary) {
        summary.cashGained += res.evictedCash;
        summary.salvagePartsGained += res.evictedParts;
        summary.scrappedCount += 1;
      }
    }
    if (res.added && summary) {
      summary.keptItems.push({ id: item.id, name: item.name, rarity: item.rarity, level: item.level, kind: item.kind });
    }
    if (!isQuiet && item.rarity !== 'legendary') {
      pushLog(state, `Loot kept → ${item.name} (${RARITIES[item.rarity]?.label})`, 'drop');
    }
  }
}

function handleEnemyKill(state, enemy, zone, mayhem, rng, isQuiet = false) {
  state.skills.combat.xp += enemy.xp;
  state.cash += enemy.cash;
  state.telemetry.kills += 1;
  state.stats.totalKills += 1;
  state.zoneKills[zone.id] = (state.zoneKills[zone.id] || 0) + 1;

  // Gathering Catalyst drops (DDR-004: Combat feeds Gathering via Catalysts, never raw alloys)
  if (rng() < (enemy.catalystChance || 0.15)) {
    if (rng() < 0.65) {
      state.materials.salvageLeads += 1;
      if (!isQuiet) pushLog(state, 'Catalyst drop: +1 Salvage Lead', 'system');
    } else {
      state.materials.alienSpores += 1;
      if (!isQuiet) pushLog(state, 'Catalyst drop: +1 Alien Spore', 'system');
    }
  }

  // Second Wind recovery if killing during FFYL
  if (state.combat.ffylActiveSec > 0) {
    const maxHp = getPlayerMaxHp(state);
    const shd = getEquippedShieldStats(state);
    state.combat.ffylActiveSec = 0;
    state.combat.playerHp = Math.max(state.combat.playerHp, Math.round(maxHp * FFYL_CONFIG.secondWindHpPct));
    state.combat.playerShield = Math.max(state.combat.playerShield, Math.round(shd.capacity * FFYL_CONFIG.secondWindShieldPct));
    state.stats.secondWinds += 1;
    if (!isQuiet) pushLog(state, 'SECOND WIND! Back in the fight!', 'ffyl');
  }

  // Roll weapon & shield loot through Auto-Scrapper
  const drops = rollEnemyDrop(state, enemy, zone, mayhem, rng);
  for (const d of drops) handleDroppedItem(state, d, null, isQuiet);

  evaluateUnlocks(state);
  state.combat.enemy = null;
  state.combat.enemyRespawnSec = zone.isBossZone ? 1.2 : 0.6;
}

function tickBioVats(state, dtSec) {
  for (const vat of state.chemLab.bioVats) {
    if (!vat.active) continue;
    vat.progressSec += dtSec;
    while (vat.progressSec >= BIO_VAT_CONFIG.growSec) {
      vat.progressSec -= BIO_VAT_CONFIG.growSec;
      const gain = vat.usingSpore ? BIO_VAT_CONFIG.sporeOutputQty : BIO_VAT_CONFIG.ambientOutputQty;
      state.materials.bioReagents += gain;
      state.skills.chemlab.xp += BIO_VAT_CONFIG.xpPerHarvest;
      vat.usingSpore = false;
      if (state.chemLab.autoReplantSpores && state.materials.alienSpores > 0) {
        state.materials.alienSpores -= 1;
        vat.usingSpore = true;
      }
    }
  }
}

function tickScavenging(state, dtSec, rng) {
  const scav = state.skills.scavenging;
  const node = SCAVENGING_NODE_BY_ID[scav.activeNodeId] || SCAVENGING_NODES[0];
  const poolBonus = getMasteryPoolBonus(state);
  const nodeMastery = levelFromXp(scav.mastery[node.id] || 0);
  const hasLead = state.materials.salvageLeads > 0;
  const interval = Math.max(
    0.8,
    node.intervalSec * poolBonus.intervalMult * (1 - Math.min(0.25, (nodeMastery - 1) * 0.008)) * (hasLead ? 0.5 : 1.0)
  );

  scav.progressSec += dtSec;
  let cycles = 0;
  while (scav.progressSec >= interval && cycles < 50000) {
    scav.progressSec -= interval;
    cycles += 1;
    const leadActive = state.materials.salvageLeads > 0;
    if (leadActive) state.materials.salvageLeads -= 1;

    const leadYieldMult = leadActive ? 2 : 1;
    const doubleRoll = rng() < poolBonus.doubleChance ? 2 : 1;
    const qty = Math.max(1, Math.round(node.outputQty * leadYieldMult * doubleRoll * poolBonus.yieldMult));
    const xp = Math.round(node.xp * poolBonus.xpMult * (leadActive ? 1.5 : 1));

    state.materials[node.output] = (state.materials[node.output] || 0) + qty;
    state.cash += node.cashBonus * leadYieldMult;
    scav.xp += xp;
    scav.mastery[node.id] = (scav.mastery[node.id] || 0) + xp;
    scav.masteryPool = Math.min(SCAVENGING_NODES.length * 100 * 100, (scav.masteryPool || 0) + Math.round(xp * 0.35));
  }
  return cycles;
}

function tickCombat(state, dtSec, rng, isQuiet = false) {
  const c = state.combat;
  const zone = ZONE_BY_ID[c.zoneId] || ZONES[0];
  const mayhem = MAYHEM_TIERS[clamp(c.mayhemLevel, 0, MAYHEM_TIERS.length - 1)] || MAYHEM_TIERS[0];
  const maxHp = getPlayerMaxHp(state);
  const shdStats = getEquippedShieldStats(state);
  const repTier = getRepKitTier(state);

  // Decay visual pulses
  if (c.recoilPulse > 0) c.recoilPulse = Math.max(0, c.recoilPulse - 1);
  if (c.detonatePulse > 0) c.detonatePulse = Math.max(0, c.detonatePulse - 1);

  // Cooldowns & buffs
  if (c.actionSkillCooldownSec > 0) c.actionSkillCooldownSec = Math.max(0, c.actionSkillCooldownSec - dtSec);
  if (c.actionSkillActiveSec > 0) c.actionSkillActiveSec = Math.max(0, c.actionSkillActiveSec - dtSec);
  if (c.ffylCooldownSec > 0) c.ffylCooldownSec = Math.max(0, c.ffylCooldownSec - dtSec);

  if (c.actionSkillMode === 'auto' && c.actionSkillCooldownSec <= 0 && c.enemy) {
    c.actionSkillActiveSec = ACTION_SKILL.durationSec;
    c.actionSkillCooldownSec = ACTION_SKILL.cooldownSec;
    if (!isQuiet) pushLog(state, `${ACTION_SKILL.name} engaged!`, 'system');
  }

  // Rep Kit recharge & auto-trigger
  if (c.repKitCharges < repTier.maxCharges) {
    c.repKitCooldownSec -= dtSec;
    if (c.repKitCooldownSec <= 0) {
      c.repKitCharges += 1;
      c.repKitCooldownSec = c.repKitCharges < repTier.maxCharges ? repTier.cooldownSec : 0;
    }
  }
  if (c.ffylActiveSec <= 0 && c.repKitCharges > 0 && c.playerHp < maxHp * clamp(c.repKitThreshold || 0.5, 0.2, 0.9)) {
    const heal = Math.round(maxHp * repTier.healPct);
    c.playerHp = Math.min(maxHp, c.playerHp + heal);
    c.repKitCharges -= 1;
    if (c.repKitCooldownSec <= 0) c.repKitCooldownSec = repTier.cooldownSec;
    if (!isQuiet) pushLog(state, `Rep Kit healed +${heal} HP`, 'system');
  }

  // Shield recharge
  if (c.shieldDelayTimerSec > 0) {
    c.shieldDelayTimerSec = Math.max(0, c.shieldDelayTimerSec - dtSec);
  } else if (c.playerShield < shdStats.capacity) {
    const regenMult = state.activeStims.aegisSec > 0 ? (STIM_BY_ID.aegis.shieldRegenMult || 1.5) : 1;
    c.playerShield = Math.min(shdStats.capacity, c.playerShield + shdStats.rechargeRate * regenMult * dtSec);
  }

  // Spawn next enemy if waiting
  if (!c.enemy) {
    c.enemyRespawnSec -= dtSec;
    if (c.enemyRespawnSec <= 0) {
      c.enemy = spawnEnemy(state, zone.id, mayhem.level, rng);
      c.shotsInMag = 0;
    }
    return;
  }

  const enemy = c.enemy;
  state.telemetry.elapsedSec += dtSec;

  // Smart Auto-Swap check
  const activeLayer = getActiveLayer(enemy);
  const desiredSlot = findBestSlotForLayer(state, activeLayer);
  if (desiredSlot !== c.activeSlot && state.loadout[desiredSlot]) {
    // Detonate stickies before swapping off a Torgue weapon!
    if (enemy.stickyCount > 0) detonateStickies(state, enemy, isQuiet);
    c.activeSlot = desiredSlot;
    const nextWpn = state.loadout[desiredSlot];
    c.magAmmo = nextWpn.magSize;
    c.reloadRemainingSec = 0;
    c.shotsInMag = 0;
    c.swapRemainingSec = nextWpn.swapSec;
    if (!isQuiet) pushLog(state, `Swapped → Slot ${desiredSlot + 1}: ${nextWpn.name} (${activeLayer})`, 'system');
  }

  const weapon = state.loadout[c.activeSlot] || state.loadout.find(Boolean);
  if (!weapon) return;

  // Enemy DoT ticks
  if (enemy.dots.length > 0) {
    for (let i = enemy.dots.length - 1; i >= 0; i -= 1) {
      const d = enemy.dots[i];
      d.remainingSec -= dtSec;
      applyDamageToEnemy(state, enemy, d.dmgPerSec * dtSec, d.element, 'dot', isQuiet);
      if (d.remainingSec <= 0) enemy.dots.splice(i, 1);
    }
    if (enemy.shield <= 0 && enemy.armor <= 0 && enemy.flesh <= 0) {
      handleEnemyKill(state, enemy, zone, mayhem, rng, isQuiet);
      return;
    }
  }

  // Player FFYL bleedout countdown
  if (c.ffylActiveSec > 0) {
    c.ffylActiveSec -= dtSec;
    if (c.ffylActiveSec <= 0) {
      // Safe retreat (no item loss overnight per DDR-008)
      c.ffylActiveSec = 0;
      c.playerHp = maxHp;
      c.playerShield = shdStats.capacity;
      c.enemy = null;
      c.enemyRespawnSec = 1.5;
      c.retreatedNotice = `FFYL expired vs ${enemy.name} — safely retreated.`;
      if (!isQuiet) pushLog(state, c.retreatedNotice, 'ffyl');
      return;
    }
  }

  // Swap / Reload / Fire cadence
  if (c.swapRemainingSec > 0) {
    c.swapRemainingSec = Math.max(0, c.swapRemainingSec - dtSec);
  } else if (c.reloadRemainingSec > 0) {
    c.reloadRemainingSec -= dtSec;
    if (c.reloadRemainingSec <= 0) {
      c.reloadRemainingSec = 0;
      c.magAmmo = weapon.magSize;
      c.shotsInMag = 0;
      if (enemy.stickyCount > 0) {
        detonateStickies(state, enemy, isQuiet);
        if (enemy.shield <= 0 && enemy.armor <= 0 && enemy.flesh <= 0) {
          handleEnemyKill(state, enemy, zone, mayhem, rng, isQuiet);
          return;
        }
      }
    }
  } else {
    c.fireCooldownSec -= dtSec;
    if (c.fireCooldownSec <= 0) {
      const combatLv = levelFromXp(state.skills.combat.xp);
      const lvDmgMult = 1 + (combatLv - 1) * 0.025;
      const stimRpm = state.activeStims.adrenalineSec > 0 ? STIM_BY_ID.adrenaline.rpmMult : 1;
      const stimCrit = state.activeStims.adrenalineSec > 0 ? STIM_BY_ID.adrenaline.critDmgAdd : 0;
      const skillRpm = c.actionSkillActiveSec > 0 ? ACTION_SKILL.rpmMult : 1;
      const skillDmg = c.actionSkillActiveSec > 0 ? ACTION_SKILL.dmgMult : 1;
      const ffylRpm = c.ffylActiveSec > 0 ? FFYL_CONFIG.rpmMult : 1;
      const ampMult = shdStats.archetype === 'amp' && c.playerShield >= shdStats.capacity * 0.99 ? (1 + shdStats.ampBonus) : 1;

      // Vladof Spin-Up Barrage ramp across the magazine
      const magRatio = clamp(c.shotsInMag / Math.max(1, weapon.magSize), 0, 1);
      const spinUpMult = weapon.spinUpMaxBonus > 0 ? 1 + weapon.spinUpMaxBonus * magRatio : 1;

      const effectiveRpm = Math.max(0.4, weapon.fireRate * spinUpMult * stimRpm * skillRpm * ffylRpm);
      c.fireCooldownSec = 1 / effectiveRpm;
      c.shotsInMag += 1;
      c.shotCounter += 1;
      c.recoilPulse = 2;

      // Resolve pellets
      const pellets = Math.max(1, weapon.pellets || 1);
      let anyCrit = false;
      for (let p = 0; p < pellets; p += 1) {
        if (rng() > (weapon.accuracy || 0.9)) continue;
        const isCrit = rng() < weapon.critChance;
        if (isCrit) anyCrit = true;

        const baseHit = weapon.damage * lvDmgMult * skillDmg * ampMult * (isCrit ? (weapon.critMult + stimCrit) : 1);
        const elementToUse = weapon.dualElement && (p % 2 === 1 || c.shotCounter % 2 === 1) ? weapon.dualElement : weapon.element;

        if (weapon.stickyBaseRatio > 0) {
          // Torgue: direct impact + sticky gyrojet planted for reload detonation
          applyDamageToEnemy(state, enemy, baseHit * 0.52, elementToUse, isCrit ? 'crit' : 'direct', isQuiet);
          enemy.stickyCount += 1;
          enemy.stickyDmgPool += baseHit * weapon.stickyBaseRatio;
          enemy.stickyElement = elementToUse;
          enemy.stickyBonusPerStack = weapon.stickyBonusPerStack || 0.04;
        } else {
          applyDamageToEnemy(state, enemy, baseHit, elementToUse, isCrit ? 'crit' : 'direct', isQuiet);
        }

        // Jakobs Crit Ricochet (or Licensed Jakobs part)
        if (isCrit && weapon.ricochetPct > 0) {
          applyDamageToEnemy(state, enemy, baseHit * weapon.ricochetPct, elementToUse, 'crit', isQuiet);
        }

        // Elemental DoT proc (Maliwan stacks up to 3x!)
        const procEl = elementToUse;
        const elDef = ELEMENTS[procEl];
        const forceBurn = isCrit && weapon.guaranteedCritDot;
        if (elDef && elDef.dotPct > 0 && (forceBurn || rng() < weapon.procChance)) {
          const dotDps = weapon.damage * lvDmgMult * elDef.dotPct * (weapon.dotMult || 1);
          addDotStack(enemy, procEl, dotDps, weapon.maxDotStacks || 1);
        }
      }

      // Storm Front Legendary arc every 3rd shot
      if (weapon.arcEveryN > 0 && c.shotCounter % weapon.arcEveryN === 0) {
        const arcDmg = weapon.damage * pellets * lvDmgMult * (weapon.arcMult || 1.2);
        applyDamageToEnemy(state, enemy, arcDmg, 'shock', 'dot', isQuiet);
        if (!isQuiet) pushLog(state, `${weapon.name} Shock Arc! (+${Math.round(arcDmg)})`, 'crit');
      }

      if (anyCrit && weapon.ricochetPct > 0 && !isQuiet && c.shotCounter % 3 === 0) {
        pushLog(state, `${weapon.name} Crit Ricochet!`, 'crit');
      }

      // The Butcher magazine refund chance (55%)
      const refunded = weapon.refundMagChance > 0 && rng() < weapon.refundMagChance;
      if (!refunded) c.magAmmo = Math.max(0, c.magAmmo - 1);

      if (enemy.shield <= 0 && enemy.armor <= 0 && enemy.flesh <= 0) {
        if (enemy.stickyCount > 0) detonateStickies(state, enemy, isQuiet);
        handleEnemyKill(state, enemy, zone, mayhem, rng, isQuiet);
        return;
      }

      if (c.magAmmo <= 0) {
        c.reloadRemainingSec = weapon.reloadSec;
      }
    }
  }

  // Enemy attack cadence
  enemy.atkTimerSec -= dtSec;
  if (enemy.atkTimerSec <= 0) {
    enemy.atkTimerSec = enemy.atkIntervalSec;
    const stimDr = state.activeStims.aegisSec > 0 ? (STIM_BY_ID.aegis.drAdd || 0.25) : 0;
    const totalDr = clamp((repTier.bonusDr || 0) + stimDr, 0, 0.65);
    const incoming = Math.max(1, Math.round(enemy.atk * (1 - totalDr)));
    c.shieldDelayTimerSec = shdStats.rechargeDelaySec;

    if (c.playerShield > 0) {
      const prevShield = c.playerShield;
      const absorbed = Math.min(c.playerShield, incoming);
      c.playerShield -= absorbed;
      const bleed = incoming - absorbed;
      if (bleed > 0) c.playerHp = Math.max(0, c.playerHp - bleed);

      // Nova Shield blast on break!
      if (prevShield > 0 && c.playerShield <= 0 && shdStats.archetype === 'nova' && shdStats.novaDmg > 0) {
        const el = state.equippedShield?.novaElement || 'shock';
        const dealt = applyDamageToEnemy(state, enemy, shdStats.novaDmg, el, 'sticky', isQuiet);
        if (!isQuiet) pushLog(state, `NOVA BLAST triggered! (${Math.round(dealt)} ${el})`, 'detonate');
        if (enemy.shield <= 0 && enemy.armor <= 0 && enemy.flesh <= 0) {
          handleEnemyKill(state, enemy, zone, mayhem, rng, isQuiet);
          return;
        }
      }
    } else {
      c.playerHp = Math.max(0, c.playerHp - incoming);
    }

    if (c.playerHp <= 0 && c.ffylActiveSec <= 0) {
      if (c.ffylCooldownSec <= 0) {
        c.ffylActiveSec = FFYL_CONFIG.durationSec;
        c.ffylCooldownSec = FFYL_CONFIG.cooldownSec;
        if (!isQuiet) pushLog(state, 'FIGHT FOR YOUR LIFE! +50% Fire Rate (6s)!', 'ffyl');
      } else {
        // FFYL on cooldown -> safe retreat
        c.playerHp = maxHp;
        c.playerShield = shdStats.capacity;
        c.enemy = null;
        c.enemyRespawnSec = 1.5;
        c.retreatedNotice = `Overwhelmed by ${enemy.name} while FFYL on cooldown — safely retreated.`;
        if (!isQuiet) pushLog(state, c.retreatedNotice, 'ffyl');
      }
    }
  }
}

export function stepTick(state, dtMs = TICK_MS, rng = Math.random, isQuiet = false) {
  const dtSec = clamp(dtMs / 1000, 0.001, 2.0);
  state.totalPlaySec += dtSec;

  if (state.activeStims.adrenalineSec > 0) state.activeStims.adrenalineSec = Math.max(0, state.activeStims.adrenalineSec - dtSec);
  if (state.activeStims.aegisSec > 0) state.activeStims.aegisSec = Math.max(0, state.activeStims.aegisSec - dtSec);

  // Passive Bio-Vats always tick alongside Combat or Scavenging!
  tickBioVats(state, dtSec);

  if (state.focus === 'scavenging') {
    tickScavenging(state, dtSec, rng);
  } else {
    tickCombat(state, dtSec, rng, isQuiet);
  }
}

export function computeCanIIdle(state, zoneIdOverride, mayhemOverride) {
  const zone = ZONE_BY_ID[zoneIdOverride || state.combat.zoneId] || ZONES[0];
  const mayhemLv = mayhemOverride !== undefined ? mayhemOverride : state.combat.mayhemLevel;
  const mayhem = MAYHEM_TIERS[clamp(mayhemLv, 0, MAYHEM_TIERS.length - 1)] || MAYHEM_TIERS[0];
  const maxHp = getPlayerMaxHp(state);
  const shdStats = getEquippedShieldStats(state);
  const repTier = getRepKitTier(state);
  const combatLv = levelFromXp(state.skills.combat.xp);
  const lvDmgMult = 1 + (combatLv - 1) * 0.025;
  const stimDr = state.activeStims.aegisSec > 0 ? (STIM_BY_ID.aegis.drAdd || 0.25) : 0;
  const totalDr = clamp((repTier.bonusDr || 0) + stimDr, 0, 0.65);

  let avgEnemyHp = 0;
  let avgXp = 0;
  let avgCash = 0;
  let maxEnemyDps = 0;
  let avgTtk = 0;

  for (const e of zone.enemies) {
    const shd = e.shield * mayhem.hpMult;
    const arm = e.armor * mayhem.hpMult;
    const fls = e.flesh * mayhem.hpMult;
    avgEnemyHp += shd + arm + fls;
    avgXp += e.xp * mayhem.xpMult;
    avgCash += e.cash * mayhem.cashMult;
    const eDps = (e.atk * mayhem.dmgMult * (1 - totalDr)) / Math.max(0.5, e.atkIntervalSec);
    maxEnemyDps = Math.max(maxEnemyDps, eDps);

    // Estimate TTK with current best weapon per layer
    let ttk = 0;
    for (const [layer, amount] of [['shield', shd], ['armor', arm], ['flesh', fls]]) {
      if (amount <= 0) continue;
      const slot = findBestSlotForLayer(state, layer);
      const w = state.loadout[slot] || state.loadout.find(Boolean);
      const baseDps = w ? computeWeaponEffectiveDps(w) * lvDmgMult : 5;
      const elMult = w ? (ELEMENTS[w.element]?.mult[layer] ?? 1.0) : 1;
      const dualMult = w?.dualElement ? (ELEMENTS[w.dualElement]?.mult[layer] ?? 1.0) : 0;
      ttk += amount / Math.max(1, baseDps * Math.max(elMult, dualMult));
    }
    avgTtk += ttk;
  }

  const n = Math.max(1, zone.enemies.length);
  avgEnemyHp /= n;
  avgXp /= n;
  avgCash /= n;
  avgTtk /= n;

  const respawn = zone.isBossZone ? 1.2 : 0.6;
  const estCycleSec = Math.max(0.9, avgTtk + respawn);
  const estKillsPerHr = Math.round(3600 / estCycleSec);
  const estXpPerHr = Math.round(estKillsPerHr * avgXp);
  const estCashPerHr = Math.round(estKillsPerHr * avgCash);

  const repHealPerSec = (maxHp * repTier.healPct) / Math.max(1, repTier.cooldownSec);
  const sustainPerSec = repHealPerSec + shdStats.rechargeRate * 0.35;
  const maxSingleHit = Math.max(...zone.enemies.map((e) => e.atk * mayhem.dmgMult * (1 - totalDr)));
  const ehpPool = maxHp + shdStats.capacity;
  const expectedFightDmg = maxEnemyDps * avgTtk;

  let status = 'SAFE';
  let reason = 'Rep Kit & shield outpace incoming damage.';

  if (maxSingleHit >= ehpPool * 0.9 || (maxEnemyDps > sustainPerSec * 2.1 && expectedFightDmg > ehpPool * 1.15)) {
    status = 'UNSAFE';
    reason = 'Enemy hits exceed safe shield + Rep Kit buffer.';
  } else if (maxEnemyDps > sustainPerSec * 1.15 && expectedFightDmg > ehpPool * 0.62) {
    status = 'RISKY';
    reason = 'Relies on FFYL / burst damage to survive sustained runs.';
  }

  return {
    status,
    reason,
    estKillsPerHr,
    estXpPerHr,
    estCashPerHr,
    enemyDps: Math.round(maxEnemyDps * 10) / 10,
    sustainPerSec: Math.round(sustainPerSec * 10) / 10,
    avgTtkSec: Math.round(avgTtk * 10) / 10,
    avgEnemyHp: Math.round(avgEnemyHp),
  };
}

export function simulateOffline(state, seconds, rng = Math.random) {
  const elapsedSec = clamp(Math.floor(safeNum(seconds, 0)), 0, 24 * 3600);
  if (elapsedSec <= 0) return null;

  const startCash = state.cash;
  const startParts = state.salvageParts;
  const startXp = state.focus === 'scavenging' ? state.skills.scavenging.xp : state.skills.combat.xp;
  const startMats = { ...state.materials };
  const startKills = state.stats.totalKills;

  const summary = {
    focus: state.focus,
    elapsedSec,
    kills: 0,
    xpGained: 0,
    cashGained: 0,
    salvagePartsGained: 0,
    scrappedCount: 0,
    keptItems: [],
    newLegendaries: [],
    catalystsGained: { salvageLeads: 0, alienSpores: 0 },
    materialsGained: {},
    retreatedEarly: false,
    retreatedReason: null,
  };

  if (state.focus === 'scavenging') {
    state.totalPlaySec += elapsedSec;
    tickBioVats(state, elapsedSec);
    tickScavenging(state, elapsedSec, rng);
    summary.xpGained = state.skills.scavenging.xp - startXp;
    summary.cashGained = state.cash - startCash;
    for (const k of Object.keys(state.materials)) {
      const diff = (state.materials[k] || 0) - (startMats[k] || 0);
      if (diff > 0) summary.materialsGained[k] = diff;
    }
    state.lastOfflineSummary = summary;
    return summary;
  }

  // Combat hybrid offline sim: calibrate on exact 100ms ticks (up to 120s / 12 kills), then fast-roll every kill's loot inline.
  const zone = ZONE_BY_ID[state.combat.zoneId] || ZONES[0];
  const mayhem = MAYHEM_TIERS[clamp(state.combat.mayhemLevel, 0, MAYHEM_TIERS.length - 1)] || MAYHEM_TIERS[0];

  const calibState = JSON.parse(JSON.stringify(state));
  calibState.combat.retreatedNotice = null;
  const calibTargetSec = Math.min(elapsedSec, 120);
  let calibSec = 0;
  while (calibSec < calibTargetSec && (calibState.stats.totalKills - startKills) < 12) {
    stepTick(calibState, TICK_MS, rng, true);
    calibSec += TICK_MS / 1000;
    if (calibState.combat.retreatedNotice) {
      // Honesty rule: if build actually wipes in calibration, stop at that exact moment.
      state.cash = calibState.cash;
      state.salvageParts = calibState.salvageParts;
      state.skills.combat.xp = calibState.skills.combat.xp;
      state.stats.totalKills = calibState.stats.totalKills;
      state.stats.secondWinds = calibState.stats.secondWinds;
      state.zoneKills = calibState.zoneKills;
      state.lostLoot = calibState.lostLoot;
      state.codex = calibState.codex;
      state.totalPlaySec += calibSec;
      state.combat.retreatedNotice = calibState.combat.retreatedNotice;
      tickBioVats(state, calibSec);
      summary.kills = state.stats.totalKills - startKills;
      summary.xpGained = state.skills.combat.xp - startXp;
      summary.cashGained = state.cash - startCash;
      summary.salvagePartsGained = state.salvageParts - startParts;
      summary.retreatedEarly = true;
      summary.retreatedReason = calibState.combat.retreatedNotice;
      state.lastOfflineSummary = summary;
      return summary;
    }
  }

  const calibKills = calibState.stats.totalKills - startKills;
  const avgKillSec = calibKills > 0 ? calibSec / calibKills : Math.max(4, computeCanIIdle(state).avgTtkSec + 0.8);
  const projectedKills = Math.min(25000, Math.max(calibKills, Math.floor(elapsedSec / Math.max(0.75, avgKillSec))));

  state.totalPlaySec += elapsedSec;
  state.activeStims.adrenalineSec = Math.max(0, state.activeStims.adrenalineSec - elapsedSec);
  state.activeStims.aegisSec = Math.max(0, state.activeStims.aegisSec - elapsedSec);
  tickBioVats(state, elapsedSec);

  let totalXp = 0;
  let totalCash = 0;
  let leads = 0;
  let spores = 0;

  for (let i = 0; i < projectedKills; i += 1) {
    const template = pick(zone.enemies, rng);
    const enemy = {
      level: template.level,
      isBoss: Boolean(template.isBoss),
      xp: Math.round(template.xp * mayhem.xpMult),
      cash: Math.round(template.cash * mayhem.cashMult),
      catalystChance: template.catalystChance,
    };
    totalXp += enemy.xp;
    totalCash += enemy.cash;

    if (rng() < (enemy.catalystChance || 0.15)) {
      if (rng() < 0.65) leads += 1;
      else spores += 1;
    }

    const drops = rollEnemyDrop(state, enemy, zone, mayhem, rng);
    for (const d of drops) handleDroppedItem(state, d, summary, true);
  }

  state.skills.combat.xp += totalXp;
  state.cash += totalCash;
  state.materials.salvageLeads += leads;
  state.materials.alienSpores += spores;
  state.stats.totalKills += projectedKills;
  state.zoneKills[zone.id] = (state.zoneKills[zone.id] || 0) + projectedKills;
  state.telemetry.kills += projectedKills;
  state.telemetry.elapsedSec += elapsedSec;

  evaluateUnlocks(state);

  summary.kills = projectedKills;
  summary.xpGained = state.skills.combat.xp - startXp;
  summary.cashGained = state.cash - startCash;
  summary.salvagePartsGained = state.salvageParts - startParts;
  summary.catalystsGained = { salvageLeads: leads, alienSpores: spores };
  for (const k of Object.keys(state.materials)) {
    const diff = (state.materials[k] || 0) - (startMats[k] || 0);
    if (diff > 0) summary.materialsGained[k] = diff;
  }

  pushLog(state, `Offline catch-up: ${projectedKills} kills, +$${summary.cashGained.toLocaleString()} cash, ${summary.keptItems.length} kept.`, 'system');
  state.lastOfflineSummary = summary;
  return summary;
}

// --- Loadout & Lost Loot Actions ---

export function equipItem(state, lootItemId, slotIndex = 0) {
  const idx = state.lostLoot.findIndex((i) => i.id === lootItemId);
  if (idx < 0) return { ok: false, error: 'Item not found in Lost Loot.' };
  const item = state.lostLoot[idx];

  if (item.kind === 'shield') {
    const oldShield = state.equippedShield;
    state.lostLoot.splice(idx, 1);
    state.equippedShield = item;
    state.combat.playerShield = Math.min(item.capacity, state.combat.playerShield);
    if (oldShield) state.lostLoot.push(oldShield);
    pushLog(state, `Equipped Shield: ${item.name}`, 'system');
    return { ok: true };
  }

  const maxSlots = getUnlockedWeaponSlots(state);
  const slot = clamp(slotIndex, 0, maxSlots - 1);
  const oldWpn = state.loadout[slot];
  state.lostLoot.splice(idx, 1);
  state.loadout[slot] = item;
  if (slot === state.combat.activeSlot) {
    state.combat.magAmmo = item.magSize;
    state.combat.reloadRemainingSec = 0;
    state.combat.shotsInMag = 0;
  }
  if (oldWpn) state.lostLoot.push(oldWpn);
  pushLog(state, `Equipped Slot ${slot + 1}: ${item.name}`, 'system');
  return { ok: true };
}

export function scrapLootItem(state, lootItemId) {
  const idx = state.lostLoot.findIndex((i) => i.id === lootItemId);
  if (idx < 0) return { ok: false, error: 'Item not found.' };
  const [item] = state.lostLoot.splice(idx, 1);
  const rar = RARITIES[item.rarity] || RARITIES.common;
  const cash = Math.round(rar.scrapCash * (1 + (item.level - 1) * 0.14));
  const parts = Math.max(1, Math.round(rar.scrapParts * (1 + (item.level - 1) * 0.06)));
  state.cash += cash;
  state.salvageParts += parts;
  state.stats.totalScrapped += 1;
  if (item.kind === 'weapon' && state.manufacturerLoyalty[item.manufacturer] !== undefined) {
    state.manufacturerLoyalty[item.manufacturer] += 1;
  }
  return { ok: true, cash, parts, name: item.name };
}

export function scrapAllNonLegendary(state) {
  let cash = 0;
  let parts = 0;
  let count = 0;
  const kept = [];
  for (const item of state.lostLoot) {
    if (item.rarity === 'legendary') {
      kept.push(item);
      continue;
    }
    const rar = RARITIES[item.rarity] || RARITIES.common;
    cash += Math.round(rar.scrapCash * (1 + (item.level - 1) * 0.14));
    parts += Math.max(1, Math.round(rar.scrapParts * (1 + (item.level - 1) * 0.06)));
    count += 1;
  }
  state.lostLoot = kept;
  state.cash += cash;
  state.salvageParts += parts;
  state.stats.totalScrapped += count;
  return { count, cash, parts };
}

// --- Gunsmithing Actions (DDR-002 deterministic Tinker cap) ---

function getWeaponRef(state, targetRef) {
  if (!targetRef) return null;
  if (targetRef.where === 'loadout') return state.loadout[targetRef.index] || null;
  if (targetRef.where === 'loot') return state.lostLoot.find((i) => i.id === targetRef.id && i.kind === 'weapon') || null;
  return null;
}

export function extractWeaponPart(state, lootItemId, slotOrLicensed = 'licensed') {
  const idx = state.lostLoot.findIndex((i) => i.id === lootItemId && i.kind === 'weapon');
  if (idx < 0) return { ok: false, error: 'Weapon not found in Lost Loot.' };
  const weapon = state.lostLoot[idx];

  if (slotOrLicensed === 'licensed') {
    if (!weapon.licensedPart) return { ok: false, error: 'Weapon has no Licensed Part.' };
    const lp = weapon.licensedPart;
    state.licensedChips[lp] = (state.licensedChips[lp] || 0) + 1;
    state.lostLoot.splice(idx, 1);
    state.skills.gunsmith.xp += 35 + weapon.level * 3;
    return { ok: true, label: LICENSED_PARTS[lp].label };
  }

  if (!PART_SLOT_ORDER.includes(slotOrLicensed)) return { ok: false, error: 'Invalid part slot.' };
  const partId = weapon.parts[slotOrLicensed];
  const key = `${slotOrLicensed}:${partId}`;
  state.partChips[key] = (state.partChips[key] || 0) + 1;
  state.lostLoot.splice(idx, 1);
  state.skills.gunsmith.xp += 22 + weapon.level * 2;
  return { ok: true, label: findPartDef(slotOrLicensed, partId).name };
}

export function previewTinkerWeapon(weapon, slotType, replacementId) {
  if (!weapon || weapon.kind !== 'weapon') return null;
  const copy = JSON.parse(JSON.stringify(weapon));
  if (slotType === 'licensed') {
    copy.licensedPart = replacementId;
  } else {
    copy.parts[slotType] = replacementId;
  }
  return recomputeWeaponStats(copy);
}

export function tinkerWeapon(state, targetRef, slotType, replacementId) {
  const weapon = getWeaponRef(state, targetRef);
  if (!weapon || weapon.kind !== 'weapon') return { ok: false, error: 'Weapon not found.' };
  if (weapon.isReplica) return { ok: false, error: 'Codex Replicas have 0 Tinker Slots.' };
  if ((weapon.tinkersUsed || 0) >= (weapon.maxTinkers || 0)) {
    return { ok: false, error: `Tinker limit reached (${weapon.tinkersUsed}/${weapon.maxTinkers}).` };
  }

  const fee = 60 + weapon.level * 12;
  if (state.cash < fee) return { ok: false, error: `Need $${fee} Cash.` };

  if (slotType === 'licensed') {
    if (!LICENSED_PARTS[replacementId]) return { ok: false, error: 'Unknown Licensed Part.' };
    if ((state.licensedChips[replacementId] || 0) <= 0) return { ok: false, error: 'No matching Licensed Part chip.' };
    state.licensedChips[replacementId] -= 1;
    weapon.licensedPart = replacementId;
  } else {
    if (!PART_SLOT_ORDER.includes(slotType)) return { ok: false, error: 'Invalid slot.' };
    const key = `${slotType}:${replacementId}`;
    if ((state.partChips[key] || 0) <= 0) return { ok: false, error: 'No matching part chip.' };
    state.partChips[key] -= 1;
    weapon.parts[slotType] = replacementId;
  }

  state.cash -= fee;
  weapon.tinkersUsed = (weapon.tinkersUsed || 0) + 1;
  weapon.tinkeredSlots.push(slotType);
  state.skills.gunsmith.xp += 48 + weapon.level * 4;
  state.stats.totalTinkers += 1;
  recomputeWeaponStats(weapon);
  return { ok: true, weapon, fee };
}

export function forgeWeapon(state, recipeId, rng = Math.random) {
  const recipe = FORGE_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, error: 'Unknown recipe.' };
  const gsLv = levelFromXp(state.skills.gunsmith.xp);
  if (gsLv < recipe.levelReq) return { ok: false, error: `Requires Gunsmithing Lv ${recipe.levelReq}.` };
  if ((state.materials[recipe.alloy] || 0) < recipe.qty) return { ok: false, error: `Not enough ${recipe.alloy}.` };
  if (state.salvageParts < recipe.parts) return { ok: false, error: `Need ${recipe.parts} Salvage Parts.` };

  state.materials[recipe.alloy] -= recipe.qty;
  state.salvageParts -= recipe.parts;
  state.skills.gunsmith.xp += recipe.xp;

  const combatLv = levelFromXp(state.skills.combat.xp);
  const minIdx = RARITY_ORDER.indexOf(recipe.guaranteedMinRarity);
  const rolledIdx = Math.min(3, minIdx + (rng() < 0.25 ? 1 : 0)); // Forged frames max at Epic to protect Legendary boss drops!
  const item = generateWeapon(
    Math.max(1, Math.min(15, combatLv + 1)),
    { type: recipe.type === 'random' ? undefined : recipe.type, rarity: RARITY_ORDER[rolledIdx], licensedBonus: 0.15 },
    rng
  );
  addItemToLostLoot(state, item);
  return { ok: true, item };
}

export function digistructReplica(state, legendaryId) {
  const spec = LEGENDARY_BY_ID[legendaryId];
  if (!spec) return { ok: false, error: 'Unknown Legendary.' };
  if (!state.codex[legendaryId]) return { ok: false, error: 'Discover this Legendary first!' };
  const cost = 350 + levelFromXp(state.skills.combat.xp) * 40;
  if (state.cash < cost) return { ok: false, error: `Need $${cost} Cash.` };

  state.cash -= cost;
  const lv = Math.max(1, Math.min(15, levelFromXp(state.skills.combat.xp)));
  const replica = generateWeapon(lv, { legendaryId, isReplica: true }, () => 0.35);
  replica.name = `${spec.name} (Replica)`;
  addItemToLostLoot(state, replica);
  return { ok: true, item: replica, cost };
}

// --- Chem-Lab Actions (DDR-003) ---

export function upgradeRepKit(state) {
  const curTier = state.chemLab.repKitTier || 1;
  if (curTier >= REP_KIT_TIERS.length) return { ok: false, error: 'Rep Kit already maxed.' };
  const next = REP_KIT_TIERS[curTier];
  if ((state.materials.bioReagents || 0) < next.costBio) return { ok: false, error: `Need ${next.costBio} Bio-Reagents.` };
  if (state.cash < next.costCash) return { ok: false, error: `Need $${next.costCash} Cash.` };

  state.materials.bioReagents -= next.costBio;
  state.cash -= next.costCash;
  state.chemLab.repKitTier = next.tier;
  state.combat.repKitCharges = next.maxCharges;
  state.combat.repKitCooldownSec = 0;
  state.skills.chemlab.xp += next.xp;
  return { ok: true, tier: next };
}

export function craftStim(state, stimId) {
  const stim = STIM_BY_ID[stimId];
  if (!stim) return { ok: false, error: 'Unknown stim.' };
  if ((state.materials.bioReagents || 0) < stim.costBio) return { ok: false, error: `Need ${stim.costBio} Bio-Reagents.` };
  if (state.cash < stim.costCash) return { ok: false, error: `Need $${stim.costCash} Cash.` };

  state.materials.bioReagents -= stim.costBio;
  state.cash -= stim.costCash;
  state.stimsOwned[stimId] = (state.stimsOwned[stimId] || 0) + 1;
  state.skills.chemlab.xp += stim.xp;
  return { ok: true };
}

export function useStim(state, stimId) {
  const stim = STIM_BY_ID[stimId];
  if (!stim) return { ok: false, error: 'Unknown stim.' };
  if ((state.stimsOwned[stimId] || 0) <= 0) return { ok: false, error: 'None owned.' };
  state.stimsOwned[stimId] -= 1;
  const key = stimId === 'adrenaline' ? 'adrenalineSec' : 'aegisSec';
  state.activeStims[key] = (state.activeStims[key] || 0) + stim.durationSec;
  pushLog(state, `Stim activated: ${stim.name} (${stim.durationSec}s)`, 'system');
  return { ok: true };
}

export function plantBioVat(state, vatIndex) {
  const vat = state.chemLab.bioVats[vatIndex];
  if (!vat || !vat.active) return { ok: false, error: 'Bio-Vat locked.' };
  if (vat.usingSpore) return { ok: false, error: 'Spore already planted.' };
  if ((state.materials.alienSpores || 0) <= 0) return { ok: false, error: 'No Alien Spores available.' };
  state.materials.alienSpores -= 1;
  vat.usingSpore = true;
  return { ok: true };
}

// --- Settings & Controls ---

export function selectZone(state, zoneId) {
  if (!canAccessZone(state, zoneId)) return { ok: false, error: 'Zone locked.' };
  state.combat.zoneId = zoneId;
  state.combat.enemy = spawnEnemy(state, zoneId, state.combat.mayhemLevel);
  state.combat.enemyRespawnSec = 0;
  state.combat.retreatedNotice = null;
  state.focus = 'combat';
  return { ok: true };
}

export function setMayhemLevel(state, level) {
  if (!state.unlocks.mayhem && level > 0) return { ok: false, error: 'Defeat Foreman Kragg first.' };
  state.combat.mayhemLevel = clamp(Math.round(level), 0, MAYHEM_TIERS.length - 1);
  state.combat.enemy = spawnEnemy(state, state.combat.zoneId, state.combat.mayhemLevel);
  return { ok: true };
}

export function setFocus(state, focus, scavengingNodeId = null) {
  if (focus === 'scavenging') {
    if (scavengingNodeId && SCAVENGING_NODE_BY_ID[scavengingNodeId]) {
      const node = SCAVENGING_NODE_BY_ID[scavengingNodeId];
      if (levelFromXp(state.skills.scavenging.xp) >= node.levelReq) {
        state.skills.scavenging.activeNodeId = scavengingNodeId;
      }
    }
    state.focus = 'scavenging';
    return { ok: true };
  }
  state.focus = 'combat';
  return { ok: true };
}

export function triggerManualActionSkill(state) {
  if (state.combat.actionSkillCooldownSec > 0) return { ok: false };
  state.combat.actionSkillActiveSec = ACTION_SKILL.durationSec;
  state.combat.actionSkillCooldownSec = ACTION_SKILL.cooldownSec;
  pushLog(state, `${ACTION_SKILL.name} manually triggered!`, 'system');
  return { ok: true };
}

export function setActionSkillMode(state, mode) {
  state.combat.actionSkillMode = mode === 'manual' ? 'manual' : 'auto';
}

export function setAutoSwapMode(state, mode) {
  if (mode === 'custom' || mode === 'manual' || mode === 'auto_layer') {
    state.combat.autoSwapMode = mode;
  }
}

export function setLayerSlot(state, layer, slotIndex) {
  if (!['shield', 'armor', 'flesh'].includes(layer)) return;
  const maxSlots = getUnlockedWeaponSlots(state);
  state.combat.layerSlots[layer] = clamp(slotIndex, 0, maxSlots - 1);
}

export function setScrapperRule(state, patch) {
  Object.assign(state.scrapper, patch);
}

export function resetTelemetry(state) {
  state.telemetry = { kills: 0, directDmg: 0, critDmg: 0, dotDmg: 0, stickyDmg: 0, elapsedSec: 0 };
}

// --- Persistence ---

export function serializeState(state) {
  state.lastSavedAt = Date.now();
  return JSON.stringify(state);
}

export function deserializeState(json) {
  if (typeof json !== 'string' || !json.trim()) return null;
  try {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SAVE_VERSION) return null;
    const base = createInitialState();
    const merged = {
      ...base,
      ...parsed,
      materials: { ...base.materials, ...(parsed.materials || {}) },
      stimsOwned: { ...base.stimsOwned, ...(parsed.stimsOwned || {}) },
      activeStims: { ...base.activeStims, ...(parsed.activeStims || {}) },
      unlocks: { ...base.unlocks, ...(parsed.unlocks || {}) },
      zoneKills: { ...base.zoneKills, ...(parsed.zoneKills || {}) },
      scrapper: { ...base.scrapper, ...(parsed.scrapper || {}) },
      telemetry: { ...base.telemetry, ...(parsed.telemetry || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      skills: {
        combat: { ...base.skills.combat, ...(parsed.skills?.combat || {}) },
        scavenging: {
          ...base.skills.scavenging,
          ...(parsed.skills?.scavenging || {}),
          mastery: { ...base.skills.scavenging.mastery, ...(parsed.skills?.scavenging?.mastery || {}) },
        },
        gunsmith: { ...base.skills.gunsmith, ...(parsed.skills?.gunsmith || {}) },
        chemlab: { ...base.skills.chemlab, ...(parsed.skills?.chemlab || {}) },
      },
      chemLab: { ...base.chemLab, ...(parsed.chemLab || {}) },
      combat: { ...base.combat, ...(parsed.combat || {}) },
    };
    merged.cash = Math.max(0, safeNum(merged.cash, 0));
    merged.salvageParts = Math.max(0, safeNum(merged.salvageParts, 0));
    merged.combat.playerHp = Math.max(1, safeNum(merged.combat.playerHp, getPlayerMaxHp(merged)));
    if (!Array.isArray(merged.loadout) || merged.loadout.length !== 4) merged.loadout = base.loadout;
    if (!Array.isArray(merged.lostLoot)) merged.lostLoot = [];
    if (!merged.combat.enemy) merged.combat.enemy = spawnEnemy(merged, merged.combat.zoneId, merged.combat.mayhemLevel);
    return merged;
  } catch {
    return null;
  }
}
