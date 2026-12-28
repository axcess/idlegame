# Checkpoints ("Saves")

Sequential design checkpoints tracked as annotated Git tags (`save/NNN-<slug>`) on `main`. See the [README](../README.md#checkpointing-saves-workflow) for how to create, diff, and branch saves.

## Save Index

| Save | Tag | Date | Summary |
| :--- | :--- | :--- | :--- |
| **001** | `save/001-design-foundation` | 2026-12-27 | Initial *Borderlands × Melvor Idle* V2 audited design foundation |
| **002** | `save/002-playable-html-prototype` | 2026-12-27 | Playable zero-dependency HTML/CSS/JS vertical slice, tests & standalone bundle |

---

## Save 001 — `save/001-design-foundation`

- **Date:** 2026-12-27
- **Commit Message:** `save(001): initialize repo and design foundation checkpoint`
- **Status:** Baseline design locked after initial genre research and V1 → V2 game design audit. No implementation code or build tooling scaffolded yet.

### What Was Captured

- Synthesized **Borderlands** (procedural guns, manufacturer gimmicks, licensed parts, layered elemental health bars, FFYL, dedicated boss loot, Mayhem/UVHM, Badass Rank) with **Melvor Idle** (zen single-focus progression, interlocking non-combat skills, mastery checkpoints, offline calculation reliability, completionist logs).
- Audited the initial V1 concept against core game design principles (Depth-to-Complexity Ratio, Soren Johnson's Law, Anthony Pecorella's Auto-Clicker Law, Progressive Disclosure / "Squeeze & Release", Variable-Ratio Rarity Valuation, and postmortems from *Diablo 3 Loot 2.0*, *Last Epoch*, *OSRS*, *Lootun*, *Borderlands 3*, and *Melvor Idle 2*).
- Resolved 7 major structural flaws into accepted Design Decision Records (`DDR-001`–`DDR-008`) in [DECISIONS.md](DECISIONS.md).
- Created the 5 living design documents under `docs/design/`:
  - [00-vision-and-pillars.md](design/00-vision-and-pillars.md)
  - [01-combat-and-loot.md](design/01-combat-and-loot.md)
  - [02-skills-and-economy.md](design/02-skills-and-economy.md)
  - [03-progression-and-endgame.md](design/03-progression-and-endgame.md)
  - [04-mvp-vertical-slice.md](design/04-mvp-vertical-slice.md)
- Logged unresolved taste, branding, and engineering choices (`OQ-001`–`OQ-005`) in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).

---

## Save 002 — `save/002-playable-html-prototype`

- **Date:** 2026-12-27
- **Commit Message:** `save(002): add playable HTML vertical-slice prototype and tests`
- **Status:** Vertical-slice prototype playable in any browser via `prototype/standalone.html`, with automated Node.js unit tests and live headless-browser verification.

### What Was Built

- Added `prototype/` implementing the [04-mvp-vertical-slice.md](design/04-mvp-vertical-slice.md) scope (recorded in `DDR-009`, resolving `OQ-005`):
  - `prototype/src/data.js` — Rarities (Epic = 2 Tinkers, Legendary = 1 Tinker), elements (`kinetic`, `shock`, `corrosive`, `incendiary`), 4 manufacturers (`jakobs`, `maliwan`, `torgue`, `vladof`), 3 weapon types (`pistol`, `smg`, `shotgun`), 4 part slots + Licensed Parts, 8 Red-Text Legendaries (3 dedicated to Foreman Kragg, 5 scarce world drops), 4 Shield archetypes, 4 fixed-tier Act 1 zones + Mayhem 1–3, Scavenging, Gunsmithing, and Chem-Lab data.
  - `prototype/src/engine.js` — Pure headless 100ms tick engine with 2-phase Fire/Reload cadence, infinite base ammo, elemental Shield → Armor → Flesh overflow, Smart Auto-Swap, Rep Kit cooldown/charges, deterministic 60s FFYL + Second Wind, Day-1 Auto-Scrapper + bounded Lost Loot Machine, hybrid offline catch-up simulator (`+1h Sim` / `+8h Sim`), Part Extraction, deterministic Tinkering, Base Frame Forging, Vault Codex Replicas (85% dmg, 0 Tinkers), passive Bio-Vats, and safe JSON persistence.
  - `prototype/src/ui.js`, `prototype/styles.css`, `prototype/index.html` — Cel-shaded dark industrial comic-ink UI separating fast 100ms live bar updates from structural panel renders, with inline SVG weapon icons, DPS breakdown chart, Combat Feed, inline SVG favicon, and responsive desktop/side-pane/mobile layouts.
  - `prototype/build-standalone.mjs` → builds self-contained `prototype/standalone.html` (zero external CDNs, verified zero JS errors).
  - `prototype/test/engine.test.mjs` — 8/8 passing `node:test` assertions (8h offline sim completes in ~33–38ms).
- Fixed polish items surfaced during headless-browser verification: active sub-tab hover contrast (`.btn-active:hover`), `3×2` offline summary modal grid, total cash parity in Combat Feed offline log, clean enemy bar resets during respawn, inline SVG favicon (eliminated 404), and dark horizontal nav scrollbar.

### Suggested Focus for Save 003

- Playtest balance pass: starter weapon DPS vs. Zone 1 HP and XP curve pacing (1h sim currently leaps Combat Lv 1 → Lv 38+ in Dustbowl).
- Resolve `OQ-001` (finite climb vs. prestige), `OQ-002` (solo vs. squad), and `OQ-004` (original IP naming pass).
- Expand vertical slice toward full V2 scope if playtest validates the core loop (add `torgue`/`jakobs`/`maliwan`/`vladof` balance tuning, remaining manufacturers, `Elemental Drilling`, `Techworks`, and `Vaultcraft`).

