import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  setActiveFocus,
  setTicketTier,
  setSynthSlot,
  performSynthesis,
  toggleFavoriteSlime,
  nameSlimeStrain,
  fulfillCommission,
  simulateOffline,
} from '../src/sim/state.js';
import { evaluateEnclosure, evaluateParkEconomy, stepParkTick } from '../src/sim/park.js';
import { previewSynthesis } from '../src/sim/generator.js';

describe('Oozepark Ring 1 Simulation', () => {
  it('runs deterministically with identical seeds', () => {
    const a = createInitialState(12345);
    const b = createInitialState(12345);

    for (let i = 0; i < 150; i += 1) {
      stepParkTick(a, 200, true);
      stepParkTick(b, 200, true);
    }

    expect(a.gold).toBe(b.gold);
    expect(a.slimes.length).toBe(b.slimes.length);
    expect(a.slimes.map((s) => `${s.speciesId}:${s.gelId}:${s.rarityId}`)).toEqual(
      b.slimes.map((s) => `${s.speciesId}:${s.gelId}:${s.rarityId}`),
    );
  });

  it('evaluates behavioral Borderlands Gel adjacency synergies inside enclosures', () => {
    const state = createInitialState(777);
    // Starter Meadow has Clover (moss, honey) + Bramble (pebble, crystal, spark)
    const meadow = evaluateEnclosure(state, 'meadow');
    expect(meadow.synergies.some((s) => s.includes('Honey Aura'))).toBe(true);
    expect(meadow.synergies.some((s) => s.includes('Crystal Refract'))).toBe(true);

    // Starter Tidepool has Pip (dewdrop, pudding) -> Pudding Merch gift gold
    const tidepool = evaluateEnclosure(state, 'tidepool');
    expect(tidepool.giftGold).toBeGreaterThanOrEqual(4);
  });

  it('previews and synthesizes hidden Pedigree Hybrids into Gen N+1 and respects Favorite lock', () => {
    const state = createInitialState(999);
    const clover = state.slimes[0]; // moss
    const pip = state.slimes[1];    // dewdrop

    // Preview detects undiscovered Lotus Pond hybrid (dewdrop + moss)
    const preview = previewSynthesis(state, clover, pip, 1, false);
    expect(preview.isCombo).toBe(true);
    expect(preview.comboDiscovered).toBe(false);
    expect(preview.resultSpeciesLabel).toContain('Uncharted Hybrid');
    expect(preview.nextGen).toBe(2);

    // Favorite lock prevents accidental fusion
    toggleFavoriteSlime(state, clover.id);
    expect(setSynthSlot(state, 'A', clover.id)).toBe(false);
    toggleFavoriteSlime(state, clover.id);

    // Fuse into Gen 2 Lotus Pond Slime
    expect(setSynthSlot(state, 'A', clover.id)).toBe(true);
    expect(setSynthSlot(state, 'B', pip.id)).toBe(true);
    const res = performSynthesis(state);
    expect(res.ok).toBe(true);
    expect(res.offspring.speciesId).toBe('lotus_pond');
    expect(res.offspring.generation).toBe(2);
    expect(res.isNewSpecies).toBe(true);
    expect(state.codex.lotus_pond).toBeTruthy();

    // Naming Gen 2 strain stamps Breeder's Mark and awards Renown
    const renownBefore = state.renown;
    expect(nameSlimeStrain(state, res.offspring.id, 'Sunbloom Lotus')).toBe(true);
    expect(state.renown).toBeGreaterThan(renownBefore);
  });

  it('applies DinoPark ticket pricing elasticity and SAO Named Patron Commissions', () => {
    const state = createInitialState(555);
    const fairEcon = evaluateParkEconomy(state);
    setTicketTier(state, 'vip');
    const vipEcon = evaluateParkEconomy(state);
    expect(vipEcon.priceTooHigh).toBe(true);
    expect(vipEcon.visitors).toBeLessThanOrEqual(fairEcon.visitors);

    // Starter Pip is a Showoff -> matches Naturalist Rowan's commission
    const pip = state.slimes.find((s) => s.temperamentId === 'showoff');
    const goldBefore = state.gold;
    const renownBefore = state.renown;
    const res = fulfillCommission(state, 'rowan_showoff', pip.id);
    expect(res.ok).toBe(true);
    expect(state.gold).toBeGreaterThan(goldBefore);
    expect(state.renown).toBeGreaterThan(renownBefore);
    expect(state.completedCommissions.rowan_showoff).toBeTruthy();
  });

  it('clamps offline simulation and advances expeditions & park hours cleanly', () => {
    const state = createInitialState(333);
    setActiveFocus(state, 'expedition');
    const summary = simulateOffline(state, 999999); // exceeds 12h clamp
    expect(summary.elapsedSec).toBe(12 * 3600);
    expect(summary.parkHours).toBeGreaterThan(100);
    expect(state.gold).toBeGreaterThan(180);
  });
});
