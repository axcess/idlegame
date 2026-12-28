# Idle Game Repo — School Management × Melvor Idle Pivot

This repository tracks our browser-based idle game design and prototypes as sequential Git checkpoints ("saves").

- **Current Direction:** Exploring a **Melvor Idle–inspired school management idle game** (inspired by Kairosoft's *Pocket Academy* — recruiting staff, setting up clubs & activities, guiding students from Freshman to Senior year, without tile-building).
- **Save History:** [docs/CHECKPOINTS.md](docs/CHECKPOINTS.md)
- **Archived Projects:** [archive/README.md](archive/README.md) (`kolvak-idle/`, `v0-design/`, `v0-prototype/`)

---

## Checkpointing ("Saves") Workflow

- **List saves:** `git tag -l 'save/*' -n`
- **Save a checkpoint:** Update `docs/CHECKPOINTS.md`, commit `save(NNN): <summary>`, tag `save/NNN-<slug>`, and push `git push origin main --follow-tags`.
