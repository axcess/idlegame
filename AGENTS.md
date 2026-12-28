# Kolvak Idle — Agent Rules

## Tech & Target
- Single-page web app using HTML, CSS, and vanilla JavaScript (or ES modules via Vite). No heavy frameworks.
- Target a clean, light-mode/non-corporate UI inspired by crisp documentation layouts (high readability, clear visual hierarchy, responsive for laptop/Chromebook screens).
- Keep all styling minimal and modular so it stays easy to embed or host statically.

## Architecture Rules (Strict)
1. **Data-Driven Design:** NEVER hardcode weapon stats, drop rates, enemy HP, or elemental multipliers inside logic files. Put all tuning numbers and definitions in `/src/data/` JSON/JS modules.
2. **Deterministic Tick Loop:** Combat and skilling run on a fixed tick (e.g., 100ms) using a seeded PRNG. No `Math.random()` inside simulation logic so offline progress simulation and unit tests stay deterministic.
3. **Decoupled Sim vs. UI:** `/src/sim/` handles all math, inventory, loot generation, and combat ticks. `/src/ui/` only reads state and dispatches player actions. Simulation must run cleanly in Node/Vitest without a DOM.
4. **Small Files:** One clear responsibility per file. Avoid rewriting unrelated files during a task.

## Workflow Rules
- Before proposing or building a new feature, read `/docs/ROADMAP.md` and `/docs/TRAPS.md`.
- Do NOT expand scope beyond the current Ring/Milestone in `ROADMAP.md` unless explicitly asked.
- After changing any simulation, loot, or elemental math, write or update a Vitest test and run it to verify before marking the task done.
- When a bug is fixed or an idea is rejected, add a concise 1–2 line rule to `/docs/TRAPS.md`.
