# Oozepark — Live State (Keep Under ~35 Lines)

## Current Milestone
- **Ring 1 MVP: Complete & Verified** (5/5 Vitest passing, Vite build + live browser visual check green).

## Completed Modules
- `/src/data/` — `config.js` (pacing, Ticket/Renown tiers), `slimes.js` (4 wild + 4 hybrid species, Pedigree Combos, behavioral Gel Bodies, Cores, Temperaments, Rarities, Red-Text Mutations), `biomes.js` (4 biomes), `habitats.js` (4 enclosures), `patrons.js` (8 Named Patron Commissions + Visitor Bubbles), `duties.js` (3 Melvor Focus duties).
- `/src/sim/` — `prng.js` (Mulberry32), `generator.js` (modular generator, Maturity, Synthesis Preview, DQM `Gen N+1` fusion), `park.js` (behavioral Gel synergies, Ticket elasticity, cozy escapes, Park Hour economy), `state.js` (actions, save/load, clamped 12h offline catch-up).
- `/src/ui/` — 16-bit pixel-art game shell (`index.html`, `styles.css`, `render.js`), 16×16 pixel-art modular slimes (`slimeSvg.js`), 90×28 pixel habitats (`habitatSvg.js`), and crisp 384×156 pixelated isometric park diorama (`parkCanvas.js`).
- `/tests/sim.test.js` — 5/5 Vitest tests passing.

## Active Signals
- `npm test` → 5/5 passed (`vite.config.js` excludes `archive/**`).
- `npm run build` → clean `dist/` (`~105 KB` standalone HTML bundle).

## Immediate Next Step
- Playtest Ring 1 MVP pacing & balance (e.g., ticket revenue curve, hybrid discovery feel), then start a fresh chat for Ring 2 (Park Staff, Gift Shop stands, and VIP Collector visits).
