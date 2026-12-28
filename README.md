# Idle Looter-RPG (Working Concept: *Borderlands × Melvor Idle*)

A game design repository for an idle progression looter-RPG that pairs **Melvor Idle**'s serene, interlocking skill-and-mastery loop with **Borderlands**' procedural guns, manufacturer gimmicks, layered elemental counters, and build-driven endgame.

This repository currently focuses on **versioned game design documentation** rather than implementation code. Changes are tracked as sequential "saves" (Git commits + annotated tags) so we can evolve, compare, and branch design ideas safely before locking a prototype stack.

---

## Repository Map

- [docs/CHECKPOINTS.md](docs/CHECKPOINTS.md) — Save-slot index and per-checkpoint changelogs
- [docs/DECISIONS.md](docs/DECISIONS.md) — Accepted Design Decision Records (`DDR-001`–`DDR-008`)
- [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) — Unresolved taste, balance, IP, and tech-stack questions
- **Living Design Specs (`docs/design/`)**
  - [00-vision-and-pillars.md](docs/design/00-vision-and-pillars.md) — Concept pitch, pillars, V2 audit guardrails, and UI vision
  - [01-combat-and-loot.md](docs/design/01-combat-and-loot.md) — Tick loop, elemental layers, guns, auto-swap, FFYL, and Loot/Scrapper architecture
  - [02-skills-and-economy.md](docs/design/02-skills-and-economy.md) — 7-skill interlocking web, resource separation, Sanctuary Hub, and action economy
  - [03-progression-and-endgame.md](docs/design/03-progression-and-endgame.md) — Progressive disclosure ladder, mastery, Vault Codex, bosses, and Mayhem/UVHM
  - [04-mvp-vertical-slice.md](docs/design/04-mvp-vertical-slice.md) — Scoped playable prototype plan to validate the core loop

---

## Checkpointing ("Saves") Workflow

Treat `docs/design/` as the **current live state** of the game design, `docs/DECISIONS.md` as the **immutable rationale log**, and `docs/OPEN_QUESTIONS.md` as the **active decision queue**.

### Saving a New Checkpoint

1. Update the affected living documents under `docs/design/` (and move resolved items from `docs/OPEN_QUESTIONS.md` into `docs/DECISIONS.md` with the next `DDR-NNN` ID).
2. Add a row to the index table and a detailed section in [docs/CHECKPOINTS.md](docs/CHECKPOINTS.md) for the next sequential save number (`NNN`).
3. Commit on `main` using the convention:
   ```bash
   git add .
   git commit -m "save(NNN): <short summary>"
   ```
4. Create an annotated Git tag marking the save slot:
   ```bash
   git tag -a save/NNN-<slug> -m "Save NNN: <short description>"
   ```
   Example: `save/001-design-foundation`
5. Push the branch and tags:
   ```bash
   git push origin main --follow-tags
   ```

### Useful Save Commands

- **List all saves and their descriptions:**
  ```bash
  git tag -l 'save/*' -n
  ```
- **Diff what changed between two saves:**
  ```bash
  git diff save/001-design-foundation save/002-<slug>
  ```
- **Branch a "what-if" design experiment from any past save:**
  ```bash
  git checkout -b experiment/<name> save/NNN-<slug>
  ```
- **Inspect a single doc as it looked at an older save:**
  ```bash
  git show save/001-design-foundation:docs/design/01-combat-and-loot.md
  ```
