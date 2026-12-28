# Kolvak Idle

A browser-based idle looter-RPG inspired by **Borderlands** and **Melvor Idle**. Designed as a clean, light-mode, documentation-style single-page app built with vanilla HTML, CSS, and ES modules (no heavy frameworks), backed by a strict data-driven, deterministic tick simulation.

Changes are tracked as sequential "saves" (Git commits + annotated tags) on `main`.

---

## Active Repository Layout

- [AGENTS.md](AGENTS.md) — Strict architecture, UI, tech stack, and workflow rules
- [docs/ROADMAP.md](docs/ROADMAP.md) — Current focus (**Ring 1 MVP**) and deferred Rings 2–4 backlog
- [docs/TRAPS.md](docs/TRAPS.md) — Rejected ideas and technical traps
- [docs/CHECKPOINTS.md](docs/CHECKPOINTS.md) — Save-slot index and per-checkpoint changelogs
- `src/` — Placeholder for active game code (currently empty)
  - `src/data/` — All tuning numbers, weapon/enemy/zone definitions, and elemental multipliers
  - `src/sim/` *(planned)* — Pure deterministic tick simulation (no DOM, seeded PRNG)
  - `src/ui/` *(planned)* — Thin UI reading state and dispatching player actions
- `tests/` — Placeholder for Vitest simulation/loot/math tests (currently empty)
- [archive/](archive/README.md) — Superseded v0 design docs (`archive/v0-design/`) and early prototype (`archive/v0-prototype/`) kept for historical reference only

---

## Checkpointing ("Saves") Workflow

Treat [AGENTS.md](AGENTS.md), [docs/ROADMAP.md](docs/ROADMAP.md), and [docs/TRAPS.md](docs/TRAPS.md) as the active source of truth.

### Saving a New Checkpoint

1. Verify tests pass and update [docs/ROADMAP.md](docs/ROADMAP.md) / [docs/TRAPS.md](docs/TRAPS.md) as needed.
2. Add a row to the index table and a concise changelog section in [docs/CHECKPOINTS.md](docs/CHECKPOINTS.md) for the next sequential save number (`NNN`).
3. Commit on `main` using the convention:
   ```bash
   git add -A
   git commit -m "save(NNN): <short summary>"
   ```
4. Create an annotated Git tag marking the save slot:
   ```bash
   git tag -a save/NNN-<slug> -m "Save NNN: <short description>"
   ```
5. Push the branch and tags:
   ```bash
   git push origin main --follow-tags
   ```

### Useful Save Commands

- **List all saves:** `git tag -l 'save/*' -n`
- **Diff two saves:** `git diff save/002-playable-html-prototype save/003-kolvak-audit-archive`
- **Branch an experiment from any past save:** `git checkout -b experiment/<name> save/NNN-<slug>`
