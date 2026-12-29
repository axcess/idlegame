// Deterministic modular slime generator, Maturity helper, Synthesis Preview,
// and Monster Rancher / DQM Generational Fusion resolver.

import { SIM_CONFIG } from '../data/config.js';
import {
  SPECIES_BY_ID,
  GEL_BODIES,
  CORES,
  TEMPERAMENTS,
  TEMPERAMENT_BY_ID,
  CORE_BY_ID,
  RARITIES,
  RARITY_BY_ID,
  SIGNATURE_MUTATIONS,
  MUTATION_BY_ID,
  DEFAULT_SLIME_NAMES,
  findPedigreeCombo,
} from '../data/slimes.js';
import { BIOME_BY_ID } from '../data/biomes.js';
import { nextRand, pickOne, pickWeighted } from './prng.js';

export function maturityLevelFromXp(xp) {
  let lv = 1;
  for (let i = 1; i < SIM_CONFIG.maturityThresholds.length; i += 1) {
    if (xp >= SIM_CONFIG.maturityThresholds[i]) lv = i + 1;
  }
  return Math.min(SIM_CONFIG.maxMaturityLevel, lv);
}

function rollRarity(state, rareBoost = 0, minRank = 0) {
  const adjusted = RARITIES.map((r) => {
    let w = r.weight;
    if (r.rank < minRank) w = 0;
    else if (r.rank >= 2) w = r.weight * (1 + rareBoost * (r.rank === 2 ? 2.2 : 3.2));
    return { ...r, weight: w };
  });
  return pickWeighted(state, adjusted);
}

function rollSignatureMutation(state, rarityRank, extraChance = 0) {
  const eligible = SIGNATURE_MUTATIONS.filter((m) => rarityRank >= m.minRarityRank);
  if (eligible.length === 0) return null;
  const baseChance = rarityRank >= 4 ? 0.85 : rarityRank === 3 ? 0.55 : 0.28;
  if (nextRand(state) < Math.min(0.95, baseChance + extraChance)) {
    return pickOne(state, eligible).id;
  }
  return null;
}

export function createSlimeRecord(state, opts) {
  const id = `slime_${state.nextSlimeId}`;
  state.nextSlimeId += 1;

  const baseName = opts.name || pickOne(state, DEFAULT_SLIME_NAMES) || 'Bloop';
  return {
    id,
    name: baseName,
    customNamed: Boolean(opts.customNamed),
    speciesId: opts.speciesId,
    gelId: opts.gelId,
    coreId: opts.coreId,
    temperamentId: opts.temperamentId,
    rarityId: opts.rarityId,
    mutationId: opts.mutationId || null,
    generation: opts.generation || 1,
    maturityXp: opts.maturityXp || 0,
    favorite: Boolean(opts.favorite),
    enclosureId: opts.enclosureId || null,
    escaped: false,
    lineage: opts.lineage || 'Wild Capture',
  };
}

export function generateWildSlime(state, biomeId, rareBoost = 0) {
  const biome = BIOME_BY_ID[biomeId] || BIOME_BY_ID.sunlit_glade;
  const speciesPick = pickWeighted(state, biome.speciesWeights);
  const gelPick = pickWeighted(state, GEL_BODIES);
  const corePick = pickWeighted(state, CORES);
  const tempPick = pickWeighted(state, TEMPERAMENTS);
  const rarityPick = rollRarity(state, rareBoost + (biome.rareBonus || 0), 0);
  const mutationId = rollSignatureMutation(state, rarityPick.rank, 0);

  return createSlimeRecord(state, {
    speciesId: speciesPick.id,
    gelId: gelPick.id,
    coreId: corePick.id,
    temperamentId: tempPick.id,
    rarityId: rarityPick.id,
    mutationId,
    generation: 1,
    lineage: `Wild · ${biome.name}`,
  });
}

export function computeMutationOdds(parentA, parentB, researchLv = 1, useSnack = false) {
  const matA = maturityLevelFromXp(parentA.maturityXp);
  const matB = maturityLevelFromXp(parentB.maturityXp);
  const tA = TEMPERAMENT_BY_ID[parentA.temperamentId];
  const tB = TEMPERAMENT_BY_ID[parentB.temperamentId];
  const cA = CORE_BY_ID[parentA.coreId];
  const cB = CORE_BY_ID[parentB.coreId];
  const mA = parentA.mutationId ? MUTATION_BY_ID[parentA.mutationId] : null;
  const mB = parentB.mutationId ? MUTATION_BY_ID[parentB.mutationId] : null;

  let odds = 0.14;
  odds += (matA + matB - 2) * 0.035;
  odds += Math.min(0.25, (researchLv - 1) * 0.015);
  odds += (tA?.mutationBonus || 0) + (tB?.mutationBonus || 0);
  odds += (cA?.mutationBonus || 0) + (cB?.mutationBonus || 0);
  odds += (mA?.mutationBonus || 0) + (mB?.mutationBonus || 0);
  if (useSnack) odds += SIM_CONFIG.snackMutationBoost;

  return Math.min(0.92, odds);
}

export function previewSynthesis(state, parentA, parentB, researchLv = 1, useSnack = false) {
  if (!parentA || !parentB || parentA.id === parentB.id) return null;

  const combo = findPedigreeCombo(parentA.speciesId, parentB.speciesId);
  const nextGen = Math.max(parentA.generation, parentB.generation) + 1;
  const mutationOdds = computeMutationOdds(parentA, parentB, researchLv, useSnack);
  const discovered = combo ? Boolean(state.codex[combo.result]) : false;

  const spA = SPECIES_BY_ID[parentA.speciesId];
  const spB = SPECIES_BY_ID[parentB.speciesId];
  const comboSp = combo ? SPECIES_BY_ID[combo.result] : null;

  return {
    nextGen,
    mutationOdds,
    isCombo: Boolean(combo),
    comboDiscovered: discovered,
    comboHint: combo ? combo.hint : null,
    resultSpeciesLabel: combo
      ? (discovered ? comboSp.name : '??? Uncharted Hybrid!')
      : `${spA.shortName} or ${spB.shortName}`,
    gelChoices: parentA.gelId === parentB.gelId ? [parentA.gelId] : [parentA.gelId, parentB.gelId],
    coreChoices: parentA.coreId === parentB.coreId ? [parentA.coreId] : [parentA.coreId, parentB.coreId],
  };
}

export function synthesizeSlimes(state, parentA, parentB, researchLv = 1, useSnack = false) {
  const combo = findPedigreeCombo(parentA.speciesId, parentB.speciesId);
  const nextGen = Math.max(parentA.generation, parentB.generation) + 1;
  const mutationOdds = computeMutationOdds(parentA, parentB, researchLv, useSnack);

  const speciesId = combo
    ? combo.result
    : (nextRand(state) < 0.5 ? parentA.speciesId : parentB.speciesId);

  // Inherit Gel Body (80% from parents, 20% wild/mutated roll)
  const gelId = nextRand(state) < 0.8
    ? (nextRand(state) < 0.5 ? parentA.gelId : parentB.gelId)
    : pickWeighted(state, GEL_BODIES).id;

  // Inherit Core Inclusion (75% from parents, 25% fresh roll)
  const coreId = nextRand(state) < 0.75
    ? (nextRand(state) < 0.5 ? parentA.coreId : parentB.coreId)
    : pickWeighted(state, CORES).id;

  // Inherit Temperament (65% from parents, 35% fresh roll)
  const temperamentId = nextRand(state) < 0.65
    ? (nextRand(state) < 0.5 ? parentA.temperamentId : parentB.temperamentId)
    : pickWeighted(state, TEMPERAMENTS).id;

  // Rarity scales up with parent rarity & mutation odds
  const rankA = RARITY_BY_ID[parentA.rarityId]?.rank || 0;
  const rankB = RARITY_BY_ID[parentB.rarityId]?.rank || 0;
  const highestParentRank = Math.max(rankA, rankB);
  let targetMinRank = Math.max(0, highestParentRank - 1);
  if (nextRand(state) < mutationOdds) {
    targetMinRank = Math.min(4, highestParentRank + 1);
  }
  const rarityPick = rollRarity(state, mutationOdds * 1.4, targetMinRank);
  const mutationId = rollSignatureMutation(state, rarityPick.rank, mutationOdds * 0.35);

  return createSlimeRecord(state, {
    speciesId,
    gelId,
    coreId,
    temperamentId,
    rarityId: rarityPick.id,
    mutationId,
    generation: nextGen,
    lineage: `${parentA.name} × ${parentB.name}`,
  });
}
