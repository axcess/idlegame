// Deterministic fixed-tick simulation for Oozepark:
// Active Melvor Focus, Enclosure adjacency synergies, DinoPark ticket economy,
// cozy escapes, Visitor Thought Bubbles, and SAO Patron Commission matching.

import { SIM_CONFIG, TICKET_BY_ID, getRenownTier } from '../data/config.js';
import {
  SPECIES_BY_ID,
  GEL_BY_ID,
  CORE_BY_ID,
  TEMPERAMENT_BY_ID,
  RARITY_BY_ID,
  MUTATION_BY_ID,
} from '../data/slimes.js';
import { HABITATS, HABITAT_BY_ID } from '../data/habitats.js';
import { DUTIES, dutyLevelFromXp } from '../data/duties.js';
import { BIOME_BY_ID } from '../data/biomes.js';
import { PATRON_COMMISSIONS, VISITOR_BUBBLES } from '../data/patrons.js';
import { generateWildSlime, maturityLevelFromXp } from './generator.js';
import { nextRand, pickOne } from './prng.js';

export function getCodexBonuses(state) {
  const b = {
    ticketMult: 1,
    maturityMult: 1,
    rareBonus: 0,
    upkeepReduction: 0,
    visitorMult: 1,
    happinessBonus: 0,
    renownMult: 1,
    commissionGoldMult: 1,
  };
  for (const speciesId of Object.keys(state.codex)) {
    const eff = SPECIES_BY_ID[speciesId]?.codexEffect;
    if (!eff) continue;
    if (eff.ticketMult) b.ticketMult += eff.ticketMult;
    if (eff.maturityMult) b.maturityMult += eff.maturityMult;
    if (eff.rareBonus) b.rareBonus += eff.rareBonus;
    if (eff.upkeepReduction) b.upkeepReduction += eff.upkeepReduction;
    if (eff.visitorMult) b.visitorMult += eff.visitorMult;
    if (eff.happinessBonus) b.happinessBonus += eff.happinessBonus;
    if (eff.renownMult) b.renownMult += eff.renownMult;
    if (eff.commissionGoldMult) b.commissionGoldMult += eff.commissionGoldMult;
  }
  return b;
}

export function registerCodexDiscovery(state, speciesId, silent = false) {
  if (state.codex[speciesId]) return false;
  state.codex[speciesId] = { discoveredAtHour: state.stats.parkHours };
  state.renown += SIM_CONFIG.codexDiscoveryRenown;
  const sp = SPECIES_BY_ID[speciesId];
  if (!silent && sp) {
    addFeed(state, 'codex', `Codex Discovery: ${sp.name}! (+${SIM_CONFIG.codexDiscoveryRenown} Renown · ${sp.codexPerk})`);
  }
  return true;
}

export function addFeed(state, tone, text) {
  state.feed.unshift({ hour: state.stats.parkHours, tone, text });
  if (state.feed.length > 30) state.feed.length = 30;
}

export function matchesCommission(slime, commission) {
  if (!slime || !commission) return false;
  const r = commission.req;
  if (r.speciesId && slime.speciesId !== r.speciesId) return false;
  if (r.gelId && slime.gelId !== r.gelId) return false;
  if (r.coreId && slime.coreId !== r.coreId) return false;
  if (r.temperamentId && slime.temperamentId !== r.temperamentId) return false;
  if (r.minGen && slime.generation < r.minGen) return false;
  if (r.minRarityRank && (RARITY_BY_ID[slime.rarityId]?.rank || 0) < r.minRarityRank) return false;
  return true;
}

export function getActiveCommissions(state) {
  return PATRON_COMMISSIONS.filter((c) => !state.completedCommissions[c.id]).slice(0, 3);
}

// Compute behavioral enclosure metrics (Borderlands adjacency + DinoPark happiness)
export function evaluateEnclosure(state, habitatId) {
  const habDef = HABITAT_BY_ID[habitatId];
  const encState = state.enclosures[habitatId];
  const slimes = state.slimes.filter((s) => s.enclosureId === habitatId);
  const codex = getCodexBonuses(state);

  const hasHoney = slimes.some((s) => s.gelId === 'honey');
  const hasCloud = slimes.some((s) => s.gelId === 'cloud');
  const hasCrystal = slimes.some((s) => s.gelId === 'crystal');
  const hasTerrarium = slimes.some((s) => s.speciesId === 'terrarium');

  const synergies = [];
  if (hasHoney && slimes.length > 1) synergies.push('Honey Aura (+25% neighbor Appeal & Maturity)');
  if (hasCrystal && slimes.some((s) => s.speciesId === 'ember' || s.coreId === 'spark')) {
    synergies.push('Crystal Refract (+50% Ember/Spark Appeal)');
  }
  if (hasCloud && slimes.some((s) => s.temperamentId === 'bouncy')) {
    synergies.push('Cloud Calm (Bouncy escape risk neutralized)');
  }
  if (slimes.some((s) => s.gelId === 'pudding')) {
    synergies.push('Pudding Merch (+$4 Gift Gold / Park Hr)');
  }

  let totalAppeal = 0;
  let giftGold = 0;
  let happinessSum = 0;
  let ticketBonus = 0;
  let visitorBonus = 0;
  let escapedCount = 0;

  for (const s of slimes) {
    const sp = SPECIES_BY_ID[s.speciesId];
    const gel = GEL_BY_ID[s.gelId];
    const core = CORE_BY_ID[s.coreId];
    const temp = TEMPERAMENT_BY_ID[s.temperamentId];
    const rar = RARITY_BY_ID[s.rarityId];
    const mut = s.mutationId ? MUTATION_BY_ID[s.mutationId] : null;
    const matLv = maturityLevelFromXp(s.maturityXp);

    // Habitat & containment happiness
    const habitatMatch = Boolean(mut?.anyHabitat) || sp.preferredHabitats.includes(habitatId);
    let happy = habitatMatch ? 90 : 62;
    happy += (temp?.happinessBonus || 0) + (core?.happinessBonus || 0) + codex.happinessBonus;
    if (hasTerrarium) happy += 10;
    if (s.temperamentId === 'bouncy' && encState.fenceLevel < 2 && !hasCloud && s.gelId !== 'cloud') {
      happy -= 12;
    }
    if (s.escaped) {
      happy -= 25;
      escapedCount += 1;
    }
    happy = Math.max(30, Math.min(100, happy));
    happinessSum += happy;

    // Appeal formula with behavioral synergies
    let appeal = (sp.baseAppeal + (core?.appealBonus || 0)) * gel.appealMult * temp.appealMult * rar.appealMult;
    appeal *= 1 + (s.generation - 1) * 0.22; // DQM Generational power
    appeal *= 1 + (matLv - 1) * 0.1;         // Enclosure Maturity bonus
    if (s.customNamed) appeal *= 1.12;       // SAO Breeder's Mark

    // Neighbor synergies
    if (hasHoney && slimes.length > 1 && s.gelId !== 'honey') appeal *= 1.25;
    if (hasCrystal && (s.speciesId === 'ember' || s.coreId === 'spark')) appeal *= 1.5;
    if (mut?.echoAppealMult && slimes.length > 1) appeal *= 1 + mut.echoAppealMult;
    if (mut?.appealBonus) appeal *= 1 + mut.appealBonus;

    appeal *= happy / 100;
    totalAppeal += appeal;

    // Direct bonus gold & modifiers
    if (gel.giftGoldBonus) giftGold += gel.giftGoldBonus;
    if (mut?.midasGold && happy >= 90) giftGold += mut.midasGold;
    if (core?.ticketBonus) ticketBonus += core.ticketBonus;
    if (mut?.visitorBonus) visitorBonus += mut.visitorBonus;
  }

  const avgHappiness = slimes.length > 0 ? Math.round(happinessSum / slimes.length) : 100;
  const upkeep = Math.max(2, Math.round((habDef.baseUpkeep + (encState.fenceLevel - 1) * 2) * (1 - codex.upkeepReduction)));

  return {
    habitatId,
    slimes,
    synergies,
    totalAppeal: Math.round(totalAppeal),
    avgHappiness,
    giftGold,
    upkeep,
    ticketBonus,
    visitorBonus,
    escapedCount,
    hasHoney,
    hasCloud,
  };
}

// Transparent Park Economy Forecast (shown natively in UI so players never guess!)
export function evaluateParkEconomy(state) {
  const codex = getCodexBonuses(state);
  const ticket = TICKET_BY_ID[state.ticketTierId] || TICKET_BY_ID.fair;
  const renownTier = getRenownTier(state.renown);

  let totalAppeal = 0;
  let totalGiftGold = 0;
  let totalUpkeep = 0;
  let totalTicketBonus = 0;
  let totalVisitorBonus = 0;
  let escapedCount = 0;
  let exhibitedCount = 0;
  const uniqueSpecies = new Set();

  for (const hab of HABITATS) {
    if (!state.enclosures[hab.id]?.unlocked) continue;
    const ev = evaluateEnclosure(state, hab.id);
    totalAppeal += ev.totalAppeal;
    totalGiftGold += ev.giftGold;
    totalUpkeep += ev.upkeep;
    totalTicketBonus += ev.ticketBonus;
    totalVisitorBonus += ev.visitorBonus;
    escapedCount += ev.escapedCount;
    exhibitedCount += ev.slimes.length;
    for (const s of ev.slimes) uniqueSpecies.add(s.speciesId);
  }

  const diversityMult = 1 + Math.max(0, uniqueSpecies.size - 1) * 0.14;
  const snackActive = state.snackBuffHours > 0;
  const effectiveAppeal = totalAppeal * diversityMult * (snackActive ? 1 + SIM_CONFIG.snackAppealBoost : 1);

  // Ticket price elasticity: charging above what park Appeal justifies shrinks turnout
  const pricePenalty = effectiveAppeal < ticket.minAppeal
    ? Math.max(0.35, 0.55 + 0.45 * (effectiveAppeal / Math.max(1, ticket.minAppeal)))
    : 1.0;

  const escapePenalty = escapedCount > 0 ? Math.max(0.65, 1 - escapedCount * 0.15) : 1.0;
  const visitors = exhibitedCount === 0
    ? 0
    : Math.max(1, Math.round((1.5 + effectiveAppeal / 14) * ticket.demandMult * pricePenalty * renownTier.visitorBonus * (codex.visitorMult + totalVisitorBonus) * escapePenalty));

  const ticketRevenue = Math.round(visitors * ticket.price * (codex.ticketMult + totalTicketBonus));
  const grossRevenue = ticketRevenue + totalGiftGold;
  const netProfit = grossRevenue - totalUpkeep;

  return {
    exhibitedCount,
    uniqueSpeciesCount: uniqueSpecies.size,
    diversityMult,
    totalAppeal: Math.round(effectiveAppeal),
    visitors,
    ticketPrice: ticket.price,
    priceTooHigh: exhibitedCount > 0 && effectiveAppeal < ticket.minAppeal,
    ticketRevenue,
    giftGold: totalGiftGold,
    upkeep: totalUpkeep,
    netProfit,
    escapedCount,
    snackActive,
  };
}

export function getDutyCycleSec(state, dutyId) {
  const def = DUTIES[dutyId];
  const lv = dutyLevelFromXp(state.duties[dutyId].xp);
  let base = def.baseCycleSec;
  if (dutyId === 'expedition') {
    const biome = BIOME_BY_ID[state.activeBiomeId];
    base += biome?.cycleBonusSec || 0;
  }
  const speedReduction = Math.min(0.4, (lv - 1) * 0.012);
  return Math.max(4, base * (1 - speedReduction));
}

function resolveDutyCycle(state, silent) {
  const id = state.activeFocus;
  const def = DUTIES[id];
  state.duties[id].xp += def.xpPerCycle;
  const codex = getCodexBonuses(state);

  if (id === 'expedition') {
    const expLv = dutyLevelFromXp(state.duties.expedition.xp);
    const rareBoost = codex.rareBonus + Math.min(0.35, (expLv - 1) * 0.018);
    const slime = generateWildSlime(state, state.activeBiomeId, rareBoost);
    const rar = RARITY_BY_ID[slime.rarityId];
    registerCodexDiscovery(state, slime.speciesId, silent);

    // Smart Auto-Rehome filter if enabled & nursery is full or rarity below threshold
    const autoRank = state.autoRehomeMaxRank;
    if (autoRank >= 0 && rar.rank <= autoRank && !slime.mutationId) {
      state.gold += rar.rehomeGold;
      state.stats.totalRehomed += 1;
      if (!silent) {
        addFeed(state, 'info', `Auto-rehomed wild ${rar.name} ${SPECIES_BY_ID[slime.speciesId].shortName} (+$${rar.rehomeGold}).`);
      }
      return;
    }

    if (state.slimes.length >= SIM_CONFIG.maxNurseryCapacity) {
      state.gold += rar.rehomeGold;
      state.stats.totalRehomed += 1;
      if (!silent) {
        addFeed(state, 'info', `Nursery full — rehomed ${slime.name} the ${SPECIES_BY_ID[slime.speciesId].shortName} (+$${rar.rehomeGold}).`);
      }
      return;
    }

    state.slimes.push(slime);
    state.stats.totalCaptured += 1;
    if (!silent) {
      const mutTag = slime.mutationId ? ` · ✨ ${MUTATION_BY_ID[slime.mutationId].name}` : '';
      addFeed(state, rar.rank >= 2 ? 'rare' : 'info', `Captured ${slime.name} (${rar.name} ${SPECIES_BY_ID[slime.speciesId].shortName}${mutTag}).`);
    }
  } else if (id === 'care') {
    state.snacks += 1;
    // Automatically recall any escaped slimes & grant bonus Maturity XP
    let recalled = 0;
    for (const s of state.slimes) {
      if (s.escaped) {
        s.escaped = false;
        recalled += 1;
      }
      if (s.enclosureId) {
        s.maturityXp += 6;
      }
    }
    if (!silent && recalled > 0) {
      addFeed(state, 'info', `Habitat Care recalled ${recalled} runaway slime(s) and prepped +1 Slime Snack.`);
    }
  } else if (id === 'research') {
    state.renown += 1;
  }
}

function resolveParkHour(state, silent) {
  state.stats.parkHours += 1;
  const codex = getCodexBonuses(state);
  const econ = evaluateParkEconomy(state);

  state.gold = Math.max(0, state.gold + econ.netProfit);
  if (econ.netProfit > 0) state.stats.totalGoldEarned += econ.netProfit;
  state.stats.totalVisitors += econ.visitors;

  if (state.snackBuffHours > 0) state.snackBuffHours -= 1;

  // Mature exhibited slimes & check cozy Bouncy escape mishaps
  for (const hab of HABITATS) {
    if (!state.enclosures[hab.id]?.unlocked) continue;
    const enc = state.enclosures[hab.id];
    const ev = evaluateEnclosure(state, hab.id);

    for (const s of ev.slimes) {
      const mut = s.mutationId ? MUTATION_BY_ID[s.mutationId] : null;
      let matGain = SIM_CONFIG.maturityXpPerParkHour * codex.maturityMult;
      if (ev.hasHoney && ev.slimes.length > 1 && s.gelId !== 'honey') matGain *= 1.25;
      if (mut?.maturityBonus) matGain *= 1 + mut.maturityBonus;
      s.maturityXp += matGain;

      // Cozy escape check: Bouncy slime in Lv 1 fence with no Cloud neighbor
      if (
        !s.escaped &&
        s.temperamentId === 'bouncy' &&
        s.gelId !== 'cloud' &&
        enc.fenceLevel < 2 &&
        !ev.hasCloud
      ) {
        if (nextRand(state) < TEMPERAMENT_BY_ID.bouncy.escapeRisk) {
          s.escaped = true;
          if (!silent) {
            addFeed(state, 'warn', `${s.name} bounced over the Lv 1 ${hab.name} fence toward the snack bar!`);
          }
        }
      }
    }
  }

  // Generate a fresh Visitor Thought Bubble
  if (!silent) {
    const exhibited = state.slimes.filter((s) => s.enclosureId);
    const escaped = exhibited.find((s) => s.escaped);
    if (exhibited.length === 0) {
      state.lastVisitorBubble = pickOne(state, VISITOR_BUBBLES.empty);
    } else if (escaped) {
      const tpl = pickOne(state, VISITOR_BUBBLES.escaped);
      state.lastVisitorBubble = tpl.replace('{name}', escaped.name);
    } else if (econ.priceTooHigh) {
      state.lastVisitorBubble = pickOne(state, VISITOR_BUBBLES.pricey);
    } else {
      const star = pickOne(state, exhibited);
      const tpl = pickOne(state, VISITOR_BUBBLES.delighted);
      state.lastVisitorBubble = tpl
        .replace('{name}', star.name)
        .replace('{species}', SPECIES_BY_ID[star.speciesId].name)
        .replace('{core}', CORE_BY_ID[star.coreId].name);
    }
  }
}

export function stepParkTick(state, dtMs = SIM_CONFIG.tickMs, silent = false) {
  if (state.paused) return;
  const dtSec = dtMs / 1000;

  // 1. Active Melvor Focus progress
  state.focusProgressSec += dtSec;
  const cycleSec = getDutyCycleSec(state, state.activeFocus);
  while (state.focusProgressSec >= cycleSec) {
    state.focusProgressSec -= cycleSec;
    resolveDutyCycle(state, silent);
  }

  // 2. Continuous Park Hour clock
  state.parkHourProgressSec += dtSec;
  while (state.parkHourProgressSec >= SIM_CONFIG.parkHourSec) {
    state.parkHourProgressSec -= SIM_CONFIG.parkHourSec;
    resolveParkHour(state, silent);
  }
}
