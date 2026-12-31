# Oozepark — Agent Rules

## Concept & Target
- Single-page browser idle progression game using HTML, CSS, and vanilla JavaScript (ES modules via Vite). No heavy frameworks.
- **Theme:** Cozy Slime Sanctuary & Breeding Idle (*Melvor Idle* × *Borderlands* procedural uniqueness × *Monster Rancher / DQM* fusion × *DinoPark Tycoon* × *SAO* Master-Breeder renown).
- **UI Direction:** Cozy Modern Sanctuary — warm sunlit cream/linen canvas, frosted rounded cards, circular warm progress dials, and colorful illustrated SVG slimes reflecting their modular traits. Light-mode only; zero dark/neon clutter.
- **Pacing:** Active-Cozy (captures and breeds resolve in 15–60 seconds with transparent offline catch-up and zero prestige resets).

## Architecture Rules (Strict)
1. **Data-Driven Design:** Never hardcode species, combo recipes, traits, mutations, biomes, habitats, or economy formulas inside logic files. Put all tuning numbers and definitions in `/src/data/`.
2. **Deterministic Tick Loop:** Simulation runs on a fixed tick (200ms) using a seeded PRNG (Mulberry32). Zero `Math.random()` inside `/src/sim/`.
3. **Decoupled Sim vs. UI:** `/src/sim/` handles capture rolls, breeding/synthesis, park income, renown, and offline catch-up (must run cleanly in Node/Vitest with zero DOM). `/src/ui/` only reads state, renders SVG slimes/dials, and dispatches player actions.
4. **Small Files:** One clear responsibility per file. Never import from `/archive/`.

## Token & Context Efficiency Rules (Strict)
1. **Partial File Reads First:** Search/grep for the specific symbol or line range needed before reading whole files.
2. **Stay Scoped:** Only touch files tied to the current Ring/Milestone in `/docs/ROADMAP.md`.
3. **Verify Before Done:** After any `/src/sim/` or `/src/data/` change, run Vitest (`npm test`) and verify before marking done.
4. **Keep History in Docs:** Read `/docs/STATE.md` and `/docs/TRAPS.md` before planning; update them concisely when finishing a milestone.

# 1. Scope of Changes

Aim for small, focused commits by default so changes are easy to review. Prioritize engineering quality over diff size, and never force a band-aid patch when a broader fix is clearly better. Do not hunt for unrelated refactors; only expand scope or push back when you directly hit an obvious structural problem during the task.

- **Go small:** Use a localized fix or addition when it solves the problem cleanly without adding technical debt.
- **Go big:** Propose a rewrite, new architecture, reusable module, or meaningful cleanup when a localized fix would clearly degrade maintainability. Get user approval before starting unapproved broad work. Subagents should treat delegated work as already authorized, proceed within scope, and report out-of-scope refactors to the orchestrator instead of starting them so it can decide or get user approval.
- **Precedence:** This section overrides any rule, skill, or default that forces small changes at the expense of engineering quality. It never overrides safety rules, approval or git guardrails, or hard prohibitions on what may be modified. If the user or orchestrator knows the trade-off and still confirms a narrow fix, implement it.
