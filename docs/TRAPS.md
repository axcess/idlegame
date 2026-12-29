# Oozepark — Traps, Lessons & Rejected Ideas

## Rejected Ideas (Do Not Re-Suggest)
- No prestige/ascension wipes; every discovered species, named strain, Patron, and park upgrade is permanent.
- No flat "+5% stat" clones for modular parts; Gel Bodies and Red-Text Mutations must have distinct enclosure/economy behaviors.
- No zero-cost breeding spam that floods inventory; use Maturity + generational `Gen N+1` fusion with a clear Synthesis Preview.
- No manual one-by-one slime inventory chores; include a 1-click Rehome button and an Auto-Rehome rarity filter.
- No dark-mode neon or cluttered spreadsheet UI; keep the Cozy Modern Sanctuary light-mode aesthetic.

## Technical Traps
- Always provide a Favorite/Lock toggle and clear Synthesis Preview before fusing 2 parent slimes so players never lose a prized Mythic by accident.
- Always exclude `archive/**` in `vite.config.js` (`test.exclude`) so Vitest never runs archived test files.
- Never use `Math.random()` inside `/src/sim/`; always pass/use the seeded Mulberry32 PRNG so offline catch-up and tests stay deterministic.
- Always clamp offline elapsed time (12h max) so waking a background tab never freezes the browser.
- Separate fast 200ms live progress updates (dials/bars/income) from structural DOM re-renders so dropdowns and buttons never lose focus.
