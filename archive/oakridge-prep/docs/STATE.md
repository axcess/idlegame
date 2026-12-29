# Oakridge Prep — Live State (Keep Under ~35 Lines)

## Current Milestone
- Ring 1 MVP: **Complete & Verified** (5/5 Vitest passing, Vite build + live browser check green).

## Completed Modules
- `/src/data/` — `calendar.js` (cozy 45s/day, 4-term year), `departments.js` (4 Principal Focus duties), `programs.js` (4 tracks, 4 clubs, 4 synergies), `faculty.js` (6 teachers), `careers.js` (12 Alumni Hall careers + student pools).
- `/src/sim/` — `prng.js` (Mulberry32), `school.js` (Principal focus, daily classes, terms, graduation, Alumni Endowments), `state.js` (actions, save/load, clamped offline catch-up).
- `/src/ui/` — `styles.css` (Cozy Campus & Warm Tactile UI: sunlit linen, floating pill nav, circular honey-amber day dial, pastel student mosaic, 4-column icon cards), `render.js` (read-only DOM + action dispatchers + section view pills), `src/main.js`, `index.html`.
- `/tests/school.test.js` — 5 Vitest tests passing.

## Active Signals
- `npm test` → 5/5 passed (`vite.config.js` excludes `archive/**`).
- `npm run build` → clean `dist/` (`~60 KB` standalone bundle).

## Immediate Next Step
- Playtest pacing & balance (1h/year stat growth vs. career tier thresholds; Lesson Plan consumption rate), then start a fresh chat for Ring 2 (School Festivals, Club Nationals, and Expanded Roster/Classrooms).
