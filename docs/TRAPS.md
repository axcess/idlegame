# Traps, Lessons & Rejected Ideas

## Rejected Ideas (Do Not Re-Suggest)
- No 3D canvas or twitch-aiming mechanics; keep gameplay 100% menu-driven and idle/semi-idle.
- No manual one-by-one inventory deletion; auto-sell/filter rules are a core requirement.
- No dark-mode cel-shaded dashboard styling or monolithic files from `/archive/`; target a clean, minimal light-mode documentation UI with small single-responsibility modules.
- Do not pull Ring 2–4 systems (Scavenging, Gunsmithing, Chem-Lab, Bosses, Mayhem) from `/archive/v0-prototype/` while Ring 1 MVP is active.

## Technical Traps
- Always clamp offline simulation elapsed time to avoid freezing the browser on tab wake.
- Never use `Math.random()` inside `/src/sim/` (even as a default parameter); always inject a seeded PRNG so tests and offline catch-up remain deterministic.
- Never hardcode weapon stats, scaling curves, enemy HP, drop rates, or multipliers inside `/src/sim/`; keep all tuning numbers in `/src/data/`.
- In scrollable flex-column combat logs, set `flex-shrink: 0` on log rows so overflow-hidden lines never collapse to `0px` height at the log cap.
