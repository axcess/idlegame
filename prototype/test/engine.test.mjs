import test from 'node:test';
import assert from 'node:assert/strict';

import { ELEMENTS, LOST_LOOT_CAP } from '../src/data.js';
import {
  createInitialState,
  generateWeapon,
  recomputeWeaponStats,
  stepTick,
  evaluateAutoScrapper,
  computeCanIIdle,
  simulateOffline,
  extractWeaponPart,
  tinkerWeapon,
  digistructReplica,
  serializeState,
  deserializeState,
} from '../src/engine.js';

function makeSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('1. Elemental layer multipliers and overflow Shield -> Armor -> Flesh', () => {
  const state = createInitialState();
  const shockPistol = generateWeapon(5, { manufacturer: 'maliwan', type: 'pistol', rarity: 'rare', element: 'shock' }, makeSeededRng(1));
  shockPistol.damage = 100;
  shockPistol.pellets = 1;
  shockPistol.accuracy = 1;
  shockPistol.critChance = 0;
  shockPistol.procChance = 0;
  shockPistol.fireRate = 10;
  shockPistol.layerBreakBurstMult = 0;
  shockPistol.licensedPart = null;
  shockPistol.stickyBaseRatio = 0;
  state.loadout[0] = shockPistol;
  state.combat.activeSlot = 0;
  state.combat.autoSwapMode = 'manual';
  state.combat.actionSkillMode = 'manual';
  state.combat.fireCooldownSec = 0;
  state.combat.enemy = {
    id: 'test_bot',
    name: 'Test Bot',
    level: 5,
    shieldMax: 100,
    shield: 100, // Shock 2.5x -> takes 40 raw to break!
    armorMax: 80,
    armor: 80,   // Shock 0.8x -> remaining 60 raw = 48 dmg -> armor left = 32
    fleshMax: 100,
    flesh: 100,
    atk: 0,
    atkIntervalSec: 10,
    atkTimerSec: 10,
    xp: 10,
    cash: 10,
    dots: [],
    stickyCount: 0,
    stickyDmgPool: 0,
    stickyElement: 'shock',
    stickyBonusPerStack: 0.04,
  };

  stepTick(state, 100, () => 0.5, true);
  assert.equal(state.combat.enemy.shield, 0, 'Shield should break cleanly');
  assert.ok(Math.abs(state.combat.enemy.armor - 32) < 0.05, `Expected ~32 armor left, got ${state.combat.enemy.armor}`);
  assert.equal(state.combat.enemy.flesh, 100, 'Flesh should be untouched');
  assert.equal(ELEMENTS.shock.mult.shield, 2.5);
  assert.equal(ELEMENTS.corrosive.mult.armor, 2.5);
  assert.equal(ELEMENTS.incendiary.mult.flesh, 2.5);
});

test('2. All 4 manufacturer gimmicks behave distinctly', () => {
  const dummyEnemy = () => ({
    id: 'dummy',
    name: 'Target Dummy',
    level: 10,
    shieldMax: 0,
    shield: 0,
    armorMax: 0,
    armor: 0,
    fleshMax: 10000,
    flesh: 10000,
    atk: 0,
    atkIntervalSec: 99,
    atkTimerSec: 99,
    xp: 10,
    cash: 10,
    dots: [],
    stickyCount: 0,
    stickyDmgPool: 0,
    stickyElement: 'kinetic',
    stickyBonusPerStack: 0.04,
  });

  // Jakobs: Crit Ricochet adds critDmg
  const sJak = createInitialState();
  const jak = generateWeapon(5, { manufacturer: 'jakobs', type: 'pistol', rarity: 'rare' }, makeSeededRng(2));
  jak.critChance = 1.0;
  jak.accuracy = 1.0;
  jak.fireRate = 10;
  sJak.loadout[0] = jak;
  sJak.combat.actionSkillMode = 'manual';
  sJak.combat.enemy = dummyEnemy();
  sJak.combat.fireCooldownSec = 0;
  stepTick(sJak, 100, () => 0.01, true);
  assert.ok(sJak.telemetry.critDmg > jak.damage * jak.critMult, 'Jakobs crit should include ricochet bonus damage');

  // Maliwan: stacks DoTs up to 3x
  const sMal = createInitialState();
  const mal = generateWeapon(5, { manufacturer: 'maliwan', type: 'smg', rarity: 'rare', element: 'incendiary' }, makeSeededRng(3));
  mal.procChance = 1.0;
  mal.accuracy = 1.0;
  mal.fireRate = 10;
  sMal.loadout[0] = mal;
  sMal.combat.fireCooldownSec = 0;
  sMal.combat.enemy = dummyEnemy();
  for (let i = 0; i < 6; i += 1) stepTick(sMal, 100, () => 0.05, true);
  assert.equal(sMal.combat.enemy.dots.length, 3, 'Maliwan should stack elemental DoTs up to 3x');

  // Torgue: builds sticky count and detonates on reload
  const sTrg = createInitialState();
  const trg = generateWeapon(5, { manufacturer: 'torgue', type: 'pistol', rarity: 'rare', element: 'kinetic' }, makeSeededRng(4));
  trg.magSize = 2;
  trg.pellets = 1;
  trg.accuracy = 1.0;
  trg.fireRate = 10;
  trg.reloadSec = 0.2;
  sTrg.loadout[0] = trg;
  sTrg.combat.magAmmo = 2;
  sTrg.combat.fireCooldownSec = 0;
  sTrg.combat.enemy = dummyEnemy();
  stepTick(sTrg, 100, () => 0.5, true);
  assert.equal(sTrg.combat.enemy.stickyCount, 1, 'Torgue should plant sticky on hit');
  stepTick(sTrg, 100, () => 0.5, true); // empties mag -> starts reload
  assert.equal(sTrg.combat.enemy.stickyCount, 2, 'Torgue should have 2 stickies before reload finishes');
  stepTick(sTrg, 250, () => 0.5, true); // finishes reload -> detonates!
  assert.equal(sTrg.combat.enemy.stickyCount, 0, 'Stickies should detonate on reload');
  assert.ok(sTrg.telemetry.stickyDmg > 0, 'Sticky detonation should record stickyDmg');

  // Vladof: high RPM & spin-up with infinite base ammo
  const sVld = createInitialState();
  const vld = generateWeapon(5, { manufacturer: 'vladof', type: 'smg', rarity: 'rare' }, makeSeededRng(5));
  sVld.loadout[0] = vld;
  sVld.combat.magAmmo = vld.magSize;
  sVld.combat.enemy = dummyEnemy();
  assert.ok(vld.spinUpMaxBonus > 0, 'Vladof should have spin-up bonus');
  assert.ok(vld.fireRate > 8, 'Vladof SMG should have blazing RPM');
  for (let i = 0; i < 60; i += 1) stepTick(sVld, 100, () => 0.5, true);
  assert.ok(sVld.combat.shotCounter >= 15, 'Vladof should continuously fire & reload with infinite base ammo');
});

test('3. Smart Auto-Swap switches to matching element across Shield -> Armor -> Flesh', () => {
  const state = createInitialState();
  state.unlocks.slot2 = true;
  state.unlocks.slot3 = true;
  state.combat.autoSwapMode = 'auto_layer';

  const shk = generateWeapon(10, { manufacturer: 'maliwan', type: 'smg', rarity: 'rare', element: 'shock' }, makeSeededRng(10));
  const cor = generateWeapon(10, { manufacturer: 'maliwan', type: 'smg', rarity: 'rare', element: 'corrosive' }, makeSeededRng(10));
  const inc = generateWeapon(10, { manufacturer: 'maliwan', type: 'smg', rarity: 'rare', element: 'incendiary' }, makeSeededRng(10));
  state.loadout = [inc, shk, cor, null];

  state.combat.enemy = {
    id: 'tri', name: 'Tri Layer', level: 10,
    shieldMax: 200, shield: 200, armorMax: 200, armor: 200, fleshMax: 200, flesh: 200,
    atk: 0, atkIntervalSec: 99, atkTimerSec: 99, xp: 10, cash: 10,
    dots: [], stickyCount: 0, stickyDmgPool: 0, stickyElement: 'kinetic', stickyBonusPerStack: 0.04,
  };

  stepTick(state, 100, () => 0.5, true);
  assert.equal(state.combat.activeSlot, 1, 'Should swap to Shock slot (1) against Shield');

  state.combat.enemy.shield = 0;
  stepTick(state, 100, () => 0.5, true);
  assert.equal(state.combat.activeSlot, 2, 'Should swap to Corrosive slot (2) against Armor');

  state.combat.enemy.armor = 0;
  stepTick(state, 100, () => 0.5, true);
  assert.equal(state.combat.activeSlot, 0, 'Should swap to Incendiary slot (0) against Flesh');
});

test('4. Rep Kit cooldown auto-heal and deterministic FFYL + Second Wind recovery', () => {
  const state = createInitialState();
  state.combat.playerHp = 40; // below 50% threshold
  state.combat.repKitCharges = 2;
  state.combat.enemy.atk = 0;
  stepTick(state, 100, () => 0.5, true);
  assert.ok(state.combat.playerHp > 40, 'Rep Kit should auto-heal when HP below threshold');
  assert.equal(state.combat.repKitCharges, 1, 'Rep Kit should consume 1 charge');

  // Force lethal hit to enter FFYL
  state.combat.playerShield = 0;
  state.combat.playerHp = 1;
  state.combat.repKitCharges = 0;
  state.combat.ffylCooldownSec = 0;
  state.combat.enemy.atk = 50;
  state.combat.enemy.atkTimerSec = 0.05;
  state.combat.enemy.shield = 0;
  state.combat.enemy.armor = 0;
  state.combat.enemy.flesh = 500;
  state.combat.fireCooldownSec = 10; // don't shoot yet

  stepTick(state, 100, () => 0.5, true);
  assert.ok(state.combat.ffylActiveSec > 0, 'Lethal damage should trigger FFYL');
  assert.equal(state.combat.ffylCooldownSec, 60, 'FFYL should enter 60s cooldown');

  // Kill enemy during FFYL -> Second Wind!
  state.combat.enemy.flesh = 1;
  state.combat.fireCooldownSec = 0;
  stepTick(state, 100, () => 0.1, true);
  assert.equal(state.combat.ffylActiveSec, 0, 'Kill during FFYL should exit FFYL');
  assert.ok(state.combat.playerHp > 0, 'Second Wind should restore HP');
  assert.equal(state.stats.secondWinds, 1, 'Second Wind count should increment');
});

test('5. Auto-Scrapper filters junk, protects new Legendaries & Licensed Parts, respects cap', () => {
  const state = createInitialState();
  state.scrapper.minKeepRarity = 'rare';
  state.scrapper.alwaysKeepNewLegendary = true;
  state.scrapper.alwaysKeepLicensed = true;

  const common = generateWeapon(3, { rarity: 'common' }, makeSeededRng(7));
  assert.equal(evaluateAutoScrapper(state, common).action, 'scrap', 'Common should be auto-scrapped');

  const newLeg = generateWeapon(15, { legendaryId: 'hellwalker' }, makeSeededRng(8));
  assert.equal(evaluateAutoScrapper(state, newLeg).action, 'keep', 'Uncollected Legendary must always be kept');

  const licensedRare = generateWeapon(10, { rarity: 'rare', manufacturer: 'maliwan' }, makeSeededRng(9));
  licensedRare.licensedPart = 'jakobs_ricochet';
  recomputeWeaponStats(licensedRare);
  assert.equal(evaluateAutoScrapper(state, licensedRare).action, 'keep', 'Licensed rare should be kept');

  // Verify bounded Lost Loot cap via simulateOffline
  simulateOffline(state, 8 * 3600, makeSeededRng(99));
  assert.ok(state.lostLoot.length <= LOST_LOOT_CAP, `Lost Loot (${state.lostLoot.length}) exceeded cap ${LOST_LOOT_CAP}`);
});

test('6. Deterministic Tinker caps (Purple=2, Legendary=1, Replica=0 & 85% dmg)', () => {
  const state = createInitialState();
  state.cash = 10000;

  const epic = generateWeapon(10, { rarity: 'epic' }, makeSeededRng(11));
  const leg = generateWeapon(10, { legendaryId: 'hellwalker' }, makeSeededRng(12));
  assert.equal(epic.maxTinkers, 2, 'Epic should allow 2 tinkers');
  assert.equal(leg.maxTinkers, 1, 'Legendary should allow 1 tinker');

  // Extract 3 barrel chips into inventory
  for (let i = 0; i < 3; i += 1) {
    const donor = generateWeapon(5, { rarity: 'rare' }, makeSeededRng(20 + i));
    state.lostLoot.push(donor);
    const ex = extractWeaponPart(state, donor.id, 'barrel');
    assert.ok(ex.ok, 'Part extraction should succeed');
  }
  const availableKeys = Object.keys(state.partChips).filter((k) => state.partChips[k] > 0);
  const chipPartId = availableKeys[0].split(':')[1];
  state.partChips[availableKeys[0]] = 5;

  state.loadout[0] = leg;
  assert.ok(tinkerWeapon(state, { where: 'loadout', index: 0 }, 'barrel', chipPartId).ok, '1st Legendary tinker succeeds');
  assert.equal(tinkerWeapon(state, { where: 'loadout', index: 0 }, 'barrel', chipPartId).ok, false, '2nd Legendary tinker must fail');

  state.loadout[1] = epic;
  assert.ok(tinkerWeapon(state, { where: 'loadout', index: 1 }, 'barrel', chipPartId).ok, '1st Epic tinker succeeds');
  assert.ok(tinkerWeapon(state, { where: 'loadout', index: 1 }, 'barrel', chipPartId).ok, '2nd Epic tinker succeeds');
  assert.equal(tinkerWeapon(state, { where: 'loadout', index: 1 }, 'barrel', chipPartId).ok, false, '3rd Epic tinker must fail');

  state.codex.hellwalker = { discovered: true, count: 1 };
  const repRes = digistructReplica(state, 'hellwalker');
  assert.ok(repRes.ok, 'Replica digistruct should succeed');
  assert.equal(repRes.item.maxTinkers, 0, 'Replica must have 0 tinker slots');
  assert.ok(repRes.item.isReplica, 'Replica flag must be set');
  const fullLv = generateWeapon(repRes.item.level, { legendaryId: 'hellwalker', isReplica: false }, () => 0.35);
  assert.ok(Math.abs(repRes.item.damage / fullLv.damage - 0.85) < 0.03, 'Replica damage should be ~85% of full copy');
});

test('7. Scavenging Catalyst consumption and passive Bio-Vats run alongside Combat', () => {
  const state = createInitialState();
  state.focus = 'combat';
  state.chemLab.bioVats[0].active = true;
  state.chemLab.bioVats[0].usingSpore = true;
  state.chemLab.bioVats[0].progressSec = 29;
  const bioBefore = state.materials.bioReagents;
  stepTick(state, 1500, makeSeededRng(15), true);
  assert.equal(state.materials.bioReagents, bioBefore + 3, 'Passive Bio-Vat should yield 3 reagents with spore during Combat');

  // Switch to Scavenging with Salvage Lead
  state.focus = 'scavenging';
  state.materials.salvageLeads = 2;
  state.skills.scavenging.progressSec = 0;
  simulateOffline(state, 10, makeSeededRng(16));
  assert.ok(state.materials.salvageLeads < 2, 'Salvage Leads should be consumed during Scavenging');
  assert.ok(state.materials.scrapAlloy > 0, 'Scavenging should produce Scrap Alloy');
});

test('8. 8-hour offline sim runs in < 200ms with valid totals, scarce Legendaries, zero NaNs', () => {
  const state = createInitialState();
  const rng = makeSeededRng(2026);
  const t0 = performance.now();
  const summary = simulateOffline(state, 8 * 3600, rng);
  const elapsedMs = performance.now() - t0;

  assert.ok(elapsedMs < 200, `8h sim took ${elapsedMs.toFixed(1)}ms, expected < 200ms`);
  assert.ok(summary.kills > 100, `Expected substantial kills in 8h, got ${summary.kills}`);
  assert.ok(summary.cashGained > 0 && Number.isFinite(summary.cashGained));
  assert.ok(summary.salvagePartsGained > 0 && Number.isFinite(summary.salvagePartsGained));
  assert.ok(summary.newLegendaries.length <= 5, `World drop Legendaries should remain scarce, got ${summary.newLegendaries.length}`);
  assert.ok(Number.isFinite(computeCanIIdle(state).estKillsPerHr));

  const json = serializeState(state);
  assert.ok(!json.includes('NaN'), 'Serialized state must never contain NaN');
  const restored = deserializeState(json);
  assert.ok(restored && restored.stats.totalKills === state.stats.totalKills);
});
