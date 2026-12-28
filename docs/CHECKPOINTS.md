# Checkpoints ("Saves")

Sequential design checkpoints tracked as annotated Git tags (`save/NNN-<slug>`) on `main`. See the [README](../README.md#checkpointing-saves-workflow) for how to create, diff, and branch saves.

## Save Index

| Save | Tag | Date | Summary |
| :--- | :--- | :--- | :--- |
| **001** | `save/001-design-foundation` | 2026-12-27 | Initial *Borderlands × Melvor Idle* V2 audited design foundation |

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

### Suggested Focus for Save 002

- Resolve `OQ-001` (finite completionist climb vs. prestige resets) and `OQ-002` (solo Vault Hunter vs. hunter squad).
- Draft initial math & balance spec: XP curves, 100ms combat DPS/TTK formulas, manufacturer stat modifiers, elemental multipliers, and offline Lost Loot simulation rules.
- Decide `OQ-004` (original IP naming pass) before prototyping UI strings.
