# Kolvak Idle — Live State (Keep Under ~35 Lines)

## Current Milestone
- Ring 1 MVP: **Complete & Verified** (5/5 Vitest passing, Vite build + browser check green).

## Completed Modules
- `/src/data/` — `elements.js`, `manufacturers.js` (Valkor & Syrinx), `loot.js` (rarities + 3 Uniques), `zones.js` (Red Mesa Outpost: Flesh + Shielded), `simConfig.js`.
- `/src/sim/` — `prng.js` (Mulberry32, zero `Math.random()`), `loot.js` (procedural gen + auto-sell + Collection Log), `combat.js` (100ms tick + elemental overflow + gimmicks), `state.js` (actions, save/load, clamped offline catch-up).
- `/src/ui/` — `styles.css` (light-mode paper/ink doc layout), `render.js` (read-only DOM + action dispatchers), plus `src/main.js` & `index.html`.
- `/tests/sim.test.js` — 5 Vitest tests (determinism, elemental overflow, Valkor vs Syrinx, auto-sell + Collection Log, save/offline clamp).

## Active Files / Signals
- `npm test` → 5/5 passed (`vite.config.js` excludes `archive/**`).
- `npm run build` → clean static `dist/` (`~35 KB` uncompressed).

## Immediate Next Step
- Playtest Ring 1 feel (loot dopamine, auto-sell sweep on filter change, TTK pacing), checkpoint as Save 004, then start a fresh chat before Ring 2.
