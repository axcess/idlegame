# Kolvak Idle — Agent Rules

## Tech & Target
- Single-page web app using HTML, CSS, and vanilla JavaScript (or ES modules via Vite). No heavy frameworks.
- Clean, light-mode/non-corporate UI inspired by crisp documentation layouts (high readability, clear hierarchy, responsive for laptop/Chromebook screens).

## Architecture Rules (Strict)
1. **Data-Driven Design:** Never hardcode weapon stats, drop rates, enemy HP, or elemental multipliers inside logic files. Put all tuning numbers in `/src/data/`.
2. **Deterministic Tick Loop:** Combat and skilling run on a fixed tick (e.g., 100ms) using a seeded PRNG. No `Math.random()` inside `/src/sim/`.
3. **Decoupled Sim vs. UI:** `/src/sim/` handles math, inventory, loot generation, and combat ticks (must run in Node/Vitest with no DOM). `/src/ui/` only reads state and dispatches actions.
4. **Small Files:** One clear responsibility per file.

## Token & Context Efficiency Rules (Strict)
1. **Partial File Reads First:** Do NOT read entire files by default. Search/grep for the specific function, symbol, or line range you need, and only read full files when strictly required.
2. **Stay Scoped:** Only inspect or edit the files directly tied to the current prompt. Never scan the whole repo unless asked.
3. **Session Cap:** Complete only 1–3 small tasks per session. When finishing a task, remind me to update `/docs/STATE.md` and start a fresh chat if context is growing.
4. **Keep History in Docs, Not Chat:** Before planning, read `/docs/STATE.md` and `/docs/TRAPS.md`. At the end of a session, summarize completed work and any new bugs/lessons concisely into those two files.
