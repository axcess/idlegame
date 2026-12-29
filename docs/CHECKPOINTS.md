# Checkpoints ("Saves")

Sequential design checkpoints tracked as annotated Git tags (`save/NNN-<slug>`) on `main`. See the [README](../README.md#checkpointing-saves-workflow) for how to create, diff, and branch saves.

## Save Index

| Save | Tag | Date | Summary |
| :--- | :--- | :--- | :--- |
| **001** | `save/001-design-foundation` | 2026-12-27 | Initial *Borderlands × Melvor Idle* V2 audited design foundation *(archived in Save 003)* |
| **002** | `save/002-playable-html-prototype` | 2026-12-27 | Playable zero-dependency HTML/CSS/JS vertical slice, tests & standalone bundle *(archived in Save 003)* |
| **003** | `save/003-kolvak-audit-archive` | 2026-12-28 | Adopted **Kolvak Idle** rules (`AGENTS.md`, `ROADMAP.md`, `TRAPS.md`) and archived superseded v0 docs & prototype |
| **004** | `save/004-archive-kolvak-pivot-school` | 2026-12-28 | Archived **Kolvak Idle** Ring 1 MVP into `archive/kolvak-idle/` and cleared root for school-management idle pivot |
| **005** | `save/005-oakridge-prep-mvp` | 2026-12-28 | Built **Oakridge Prep** Ring 1 MVP (Principal Focus, cozy 4-term calendar, Program Synergies, Faculty, Alumni Hall) |
| **006** | `save/006-cozy-campus-ui` | 2026-12-28 | Redesigned UI into Cozy Campus & Warm Tactile aesthetic (floating pill nav, circular glow dial, pastel student mosaic, 4-column icon cards) |
| **007** | `save/007-archive-oakridge-fresh-start` | 2026-12-29 | Archived **Oakridge Prep** into `archive/oakridge-prep/` and cleared repository root for a fresh start |
| **008** | `save/008-oozepark-ring1-mvp` | 2026-12-29 | Built **Oozepark** Ring 1 MVP (illustrated SVG slimes & habitats, behavioral Gel synergies, DQM generational synthesis, DinoPark ticket pricing, SAO Patron Commissions) |
| **009** | `save/009-isometric-park-diorama` | 2026-12-29 | Added live 60fps isometric *DinoPark / Zoo Tycoon* park diorama (`parkCanvas.js`) with fenced pens, strolling visitors, central slime fountain, Gift Shop & Ticket Booth |
| **010** | `save/010-handcrafted-game-ui-menu` | 2026-12-29 | Rebuilt UI/UX into a handcrafted game shell with storybook Title Screen, In-Game Menu (Save/Export/Import/Reset), inline Rename modal, compact HUD, and 5 folder-style game tabs |
| **011** | `save/011-pixel-art-edition` | 2026-12-29 | Converted entire visual layer to crisp 16-bit pixel art (16×16 pixel slimes, 90×28 pixel habitats, 384×156 pixelated isometric park canvas, hard-bordered retro UI chrome) |

---

## Save 001 — `save/001-design-foundation`

- **Date:** 2026-12-27
- **Commit Message:** `save(001): initialize repo and design foundation checkpoint`
- **Status:** Superseded and archived into `archive/v0-design/` in Save 003.

### What Was Captured

- Synthesized **Borderlands** (procedural guns, manufacturer gimmicks, licensed parts, layered elemental health bars, FFYL, dedicated boss loot, Mayhem/UVHM, Badass Rank) with **Melvor Idle** (zen single-focus progression, interlocking non-combat skills, mastery checkpoints, offline calculation reliability, completionist logs).
- Audited the initial V1 concept against core game design principles (Depth-to-Complexity Ratio, Soren Johnson's Law, Anthony Pecorella's Auto-Clicker Law, Progressive Disclosure / "Squeeze & Release", Variable-Ratio Rarity Valuation, and postmortems from *Diablo 3 Loot 2.0*, *Last Epoch*, *OSRS*, *Lootun*, *Borderlands 3*, and *Melvor Idle 2*).
- Resolved 7 major structural flaws into accepted Design Decision Records (`DDR-001`–`DDR-008`) in [DECISIONS.md](../archive/v0-design/DECISIONS.md).
- Created the 5 living design documents (now archived under `archive/v0-design/`):
  - [00-vision-and-pillars.md](../archive/v0-design/00-vision-and-pillars.md)
  - [01-combat-and-loot.md](../archive/v0-design/01-combat-and-loot.md)
  - [02-skills-and-economy.md](../archive/v0-design/02-skills-and-economy.md)
  - [03-progression-and-endgame.md](../archive/v0-design/03-progression-and-endgame.md)
  - [04-mvp-vertical-slice.md](../archive/v0-design/04-mvp-vertical-slice.md)
- Logged unresolved taste, branding, and engineering choices (`OQ-001`–`OQ-005`) in [OPEN_QUESTIONS.md](../archive/v0-design/OPEN_QUESTIONS.md).

---

## Save 002 — `save/002-playable-html-prototype`

- **Date:** 2026-12-27
- **Commit Message:** `save(002): add playable HTML vertical-slice prototype and tests`
- **Status:** Superseded and archived into `archive/v0-prototype/` in Save 003.

### What Was Built

- Added `prototype/` (now [archive/v0-prototype/](../archive/v0-prototype/standalone.html)) implementing the [04-mvp-vertical-slice.md](../archive/v0-design/04-mvp-vertical-slice.md) scope (recorded in `DDR-009`, resolving `OQ-005`):
  - `src/data.js`, `src/engine.js`, `src/ui.js`, `styles.css`, `index.html`, `build-standalone.mjs`, `standalone.html`, and `test/engine.test.mjs` (8/8 passing `node:test` assertions).
- Fixed polish items surfaced during headless-browser verification (active sub-tab hover contrast, `3×2` offline modal grid, total cash parity in Combat Feed offline log, respawn bar resets, inline SVG favicon, dark scrollbar, and `.log-line` `flex-shrink: 0` fix).

---

## Save 003 — `save/003-kolvak-audit-archive`

- **Date:** 2026-12-28
- **Commit Message:** `save(003): adopt Kolvak Idle rules and archive superseded v0 docs and prototype`
- **Status:** Clean active repository aligned to **Kolvak Idle** rules; zero active game code written yet.

### What Changed

- Adopted the user's persistent AI memory and rules structure:
  - [AGENTS.md](../AGENTS.md)
  - [ROADMAP.md](ROADMAP.md)
  - [TRAPS.md](TRAPS.md)
- Audited the entire repository against `AGENTS.md` and `docs/ROADMAP.md`, and archived all conflicting pre-Kolvak exploration files using `git mv`:
  - `prototype/` → `archive/v0-prototype/` (dark cel-shaded UI, Rings 2–4 scope creep, `Math.random` defaults, monolithic files, hardcoded tuning constants, `node:test` instead of Vitest).
  - `docs/design/`, `docs/DECISIONS.md`, `docs/OPEN_QUESTIONS.md` → `archive/v0-design/` (competing MVP spec, dark UI direction, 7-skill/Drone Extractor/Mayhem designs, pre-Kolvak working title).
- Added [archive/README.md](../archive/README.md) marking archived folders historical reference only.
- Updated [TRAPS.md](TRAPS.md) with audit-derived rejected-idea guardrails and technical traps, and aligned [README.md](../README.md) to the clean Kolvak Idle layout.
- Kept empty placeholder directories `src/`, `src/data/`, and `tests/` ready for **Ring 1 MVP** (untracked by Git until files are added).

### Suggested Focus for Save 004

- Set up **Ring 1 MVP** tooling (`package.json`, Vite, Vitest) and design the pure `/src/data/` definitions (1 starter zone, 2 enemies, 2 manufacturers with distinct behaviors, elemental multipliers, and auto-sell rarity rules).

---

## Save 004 — `save/004-archive-kolvak-pivot-school`

- **Date:** 2026-12-28
- **Commit Message:** `save(004): archive Kolvak Idle Ring 1 MVP and clear root for school idle pivot`
- **Status:** Clean repo root ready for new game rules/design; entire **Kolvak Idle** Ring 1 MVP preserved intact in `archive/kolvak-idle/`.

### What Changed

- Archived **Kolvak Idle** Ring 1 MVP (`AGENTS.md`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js`, `src/`, `tests/`, `docs/{ROADMAP,STATE,TRAPS}.md`) into `archive/kolvak-idle/`.
- Removed untracked build/install folders (`dist/`, `node_modules/`) from root.
- Pivoted active exploration to a **Kairosoft *Pocket Academy* × *Melvor Idle* school-management idle game** (no tile building).

---

## Save 005 — `save/005-oakridge-prep-mvp`

- **Date:** 2026-12-28
- **Commit Message:** `save(005): build Oakridge Prep Ring 1 MVP with tests and academic almanac UI`
- **Status:** Ring 1 MVP complete, verified with 5/5 Vitest tests, Vite build, and live headless browser inspection (zero console errors).

### What Was Built

- Pure `/src/data/` definitions: `calendar.js` (45s/day cozy multi-day zen), `departments.js` (4 Melvor-style Principal Focus duties), `programs.js` (4 Academic Tracks, 4 Clubs, 4 Campus Synergies), `faculty.js` (6 interviewable teachers), `careers.js` (12 Alumni Hall careers + permanent Endowments).
- Decoupled `/src/sim/` engine (`prng.js`, `school.js`, `state.js`) with zero DOM and zero `Math.random()`.
- Light-mode Academic Almanac UI (`index.html`, `src/ui/styles.css`, `src/ui/render.js`, `src/main.js`) + `tests/school.test.js` (5/5 passing).
- Added fresh `AGENTS.md`, `docs/STATE.md`, `docs/ROADMAP.md`, and `docs/TRAPS.md` scoped to **Oakridge Prep**.

---

## Save 006 — `save/006-cozy-campus-ui`

- **Date:** 2026-12-28
- **Commit Message:** `save(006): redesign Oakridge Prep UI with cozy warm-tactile & modern school aesthetic`
- **Status:** Verified with 5/5 Vitest tests, Vite build, and live headless browser visual + interaction check (zero console errors).

### What Changed

- Redesigned `index.html`, `src/ui/styles.css`, and `src/ui/render.js` (zero changes to `/src/sim/` or `/src/data/`):
  - **Floating Pill Navigation:** Frosted white pill bar with brand crest, interactive campus view filter tabs (`All Campus`, `Academics`, `Students & Faculty`, `Alumni Hall`), and rounded action controls.
  - **Cozy Hero + Warm Glow Dial:** Sunlit linen/cream hero banner with live circular SVG School Day progress ring (honey-to-terracotta arc), metric chips, and clickable 2×2 pastel student portrait mosaic to select the advised student.
  - **4-Column Principal's Focus:** Centered icon-ring cards with thin-stroke SVG emblems, warm amber active glow, and tactile toggle pills.

---

## Save 007 — `save/007-archive-oakridge-fresh-start`

- **Date:** 2026-12-29
- **Commit Message:** `save(007): archive Oakridge Prep and clear repository root for a fresh start`
- **Status:** Clean repository root ready for a new project; entire **Oakridge Prep** codebase and docs preserved intact in `archive/oakridge-prep/`.

### What Changed

- Archived **Oakridge Prep** (`AGENTS.md`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js`, `src/`, `tests/`, `docs/{ROADMAP,STATE,TRAPS}.md`) into `archive/oakridge-prep/`.
- Removed untracked build/install directories (`dist/`, `node_modules/`) from root.
- Reset `README.md` and updated `archive/README.md` for a clean fresh start.

---

## Save 008 — `save/008-oozepark-ring1-mvp`

- **Date:** 2026-12-29
- **Commit Message:** `save(008): build Oozepark Ring 1 MVP with procedural SVG slimes and illustrated habitats`
- **Status:** Ring 1 MVP complete, verified with 5/5 Vitest tests, Vite production build, and live headless browser visual + interaction check (zero console errors).

### What Was Built

- **Pure `/src/data/`:** `config.js`, `slimes.js` (4 wild + 4 hybrid species, Pedigree Combos, behavioral Gel Bodies, floating Cores, Temperaments, Rarities, 6 Red-Text Mutations), `biomes.js`, `habitats.js`, `patrons.js` (8 Named Patron Commissions + Visitor Thought Bubbles), `duties.js` (3 Melvor Focus duties).
- **Deterministic `/src/sim/`:** `prng.js` (Mulberry32), `generator.js` (modular generator, Maturity, Synthesis Preview, DQM `Gen N+1` fusion), `park.js` (behavioral enclosure synergies, Ticket Price elasticity, cozy escapes, Park Hour economy), `state.js` (actions, save/load, clamped 12h offline catch-up).
- **Graphics & Cozy UI (`/src/ui/`):** `slimeSvg.js` (procedural illustrated SVG slimes reflecting all 5 modular layers), `habitatSvg.js` (storybook habitat backdrops + Fence Lv 1–3 art), `styles.css`, `render.js`, `src/main.js`, `index.html`.
- **Tests & Docs:** `tests/sim.test.js` (5/5 passing), `AGENTS.md`, `docs/DESIGN_BLUEPRINT.md` (v2), `docs/ROADMAP.md`, `docs/STATE.md`, `docs/TRAPS.md`.

---

## Save 009 — `save/009-isometric-park-diorama`

- **Date:** 2026-12-29
- **Commit Message:** `save(009): add live 60fps isometric DinoPark/Zoo Tycoon sanctuary diorama canvas`
- **Status:** Verified with 5/5 Vitest tests, Vite production build, and live headless browser visual check (zero console errors).

### What Changed

- Added `src/ui/parkCanvas.js` — interactive HiDPI isometric park overview inspired by *DinoPark Tycoon* (1993) and *Zoo Tycoon*:
  - 4 isometric diamond enclosures around a central cream plaza & golden Slime Fountain, plus terracotta Gift Shop and cobalt Ticket Booth.
  - Visual 3D isometric fences upgrading from Lv 1 wood → Lv 2 white viewing rail → Lv 3 gold-and-glass conservatory wall.
  - Animated strolling visitors scaled to live Park Hour turnout, hopping modular slimes inside their pens, clickable escaped-slime recalls on the walkway, and floating `+$` Park Hour coin popups.
- Positioned the Live Sanctuary Park Map right below the Hero in `index.html`, `src/ui/styles.css`, and `src/ui/render.js`.

---

## Save 010 — `save/010-handcrafted-game-ui-menu`

- **Date:** 2026-12-29
- **Commit Message:** `save(010): rebuild Oozepark into handcrafted game shell with title screen and in-game menu`
- **Status:** Verified with 5/5 Vitest tests, Vite build, and live headless browser inspection (zero console errors).

### What Changed

- Replaced the SaaS-style hero & stacked cards with a handcrafted tycoon game shell (`index.html`, `src/ui/styles.css`, `src/ui/render.js`, `src/main.js`):
  - **Storybook Title Screen:** Sits over the live running isometric park with 3 illustrated slime mascots, `Continue Sanctuary` (with save summary), `New Sanctuary`, and collapsible 4-card `Field Guide`.
  - **In-Game Menu (`Menu` / `Esc`) & Inline Rename Modal:** Resume, Save Now, Export/Import portable JSON save code, Return to Title, 2-click confirmed Reset, and inline Strain Naming (zero browser `window.prompt` popups).
  - **Compact Game HUD + Folder-Style Tabs:** Tactile beveled game buttons, parchment/walnut palette, mini circular Active Duty dial in HUD, centerpiece isometric park with overlaid visitor speech bubble & profit pill, and 5 folder tabs (`Enclosures`, `Keeper Duties`, `Synthesis Pen`, `Slime Roster`, `Patrons & Codex`).

---

## Save 011 — `save/011-pixel-art-edition`

- **Date:** 2026-12-29
- **Commit Message:** `save(011): convert Oozepark graphics and UI chrome to crisp 16-bit pixel art`
- **Status:** Verified with 5/5 Vitest tests, Vite build, and live headless browser visual inspection (zero console errors).

### What Changed

- **16×16 Pixel-Art Slimes (`src/ui/slimeSvg.js`):** Crisp integer pixel-grid sprites (`shape-rendering="crispEdges"`) with 1px dark outlines, pixel species crowns, pixel Gel textures, pixel floating Cores, pixel Temperament expressions, and 2-frame stepped idle bounce.
- **Pixel Habitat Backdrops (`src/ui/habitatSvg.js`):** 90×28 pixel-grid storybook scenery with stepped pixel Fence Lv 1–3 rails.
- **384×156 Pixelated Isometric Park (`src/ui/parkCanvas.js`):** Low-res pixel buffer scaled with `image-rendering: pixelated`, pixel-speckled grass, pixel fenced enclosures, golden pixel slime fountain, terracotta Gift Shop & cobalt Ticket Booth, and outlined strolling pixel visitors.
- **Retro 16-Bit UI Chrome (`src/ui/styles.css`):** Hard pixel borders, stepped drop shadows, beveled click-down pixel buttons, and crisp folder tabs.
