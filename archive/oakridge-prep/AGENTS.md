# Oakridge Prep — Agent Rules

## Tech & Target
- Single-page web app using HTML, CSS, and vanilla ES modules via Vite. No heavy frameworks.
- Clean, light-mode Academic Almanac UI (warm ivory paper, deep navy-charcoal ink, prep forest green & academic burgundy accents, responsive for laptop/Chromebook screens).

## Architecture Rules (Strict)
1. **Data-Driven Design:** Put all calendar pacing, department XP/intervals, tracks/clubs/synergies, faculty, and career definitions in `/src/data/`.
2. **Deterministic Tick Loop:** Fixed tick (`200ms`) with a seeded Mulberry32 PRNG. Zero `Math.random()` inside `/src/sim/`.
3. **Decoupled Sim vs. UI:** `/src/sim/` runs cleanly in Node/Vitest without a DOM. `/src/ui/` only reads state and dispatches actions.
4. **Small Files:** One clear responsibility per file.

## Token & Context Efficiency Rules (Strict)
1. **Partial File Reads First:** Search/grep for specific symbols or line ranges before reading full files.
2. **Stay Scoped:** Only touch files tied to the current Ring/task; never import from `/archive/`.
3. **Session Cap:** Complete 1–3 small tasks per session, then update `/docs/STATE.md` and start a fresh chat when context grows.
4. **Keep History in Docs, Not Chat:** Read `/docs/STATE.md` and `/docs/TRAPS.md` before planning; log completed work and new technical traps at session end.
