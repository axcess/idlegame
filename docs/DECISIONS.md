# Design Decision Records (DDR)

Accepted structural decisions established during the V1 → V2 design audit. When a decision is later revised, do not silently overwrite history—add a new `DDR-NNN` entry that marks the older record as `Superseded by DDR-NNN`.

---

## DDR-001: Day-1 Programmable Auto-Scrapper + Lost Loot Machine

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Inventory UX in procedural-loot idlers (*Lootun* community feedback) vs. *Melvor Idle*'s clean stackable bank.
- **Decision:** Ship a **Programmable Auto-Scrapper** and **Lost Loot Machine** as Day-1 core infrastructure, not a late-game unlock. Junk guns convert immediately into stackable salvage currencies/parts during combat and offline catch-up; only filtered matches (e.g., higher DPS, specific Licensed Parts, uncollected Legendaries) are instantiated and surfaced in the Lost Loot Machine.
- **Rationale:** Procedural looter games generate millions of non-stackable item permutations. Without day-one automated filtering, overnight idling floods the bank within minutes, turning a zen idle game into an inventory-sorting chore and bloating offline save calculations.

---

## DDR-002: Deterministic 1-Slot Tinker Cap (2 on Purples) & Detuned Codex Replicas

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Core Reward Loop Protection (*Diablo 3* Auction House postmortem & *Last Epoch* Forging Potential balance).
- **Decision:**
  - Every dropped Legendary gun can have **at most 1 part slot modified** via Gunsmithing tinkering; Purple guns get **2 Tinker Slots**. Limits are **deterministic** (no random bricking or random Forging Potential drain).
  - Reprinting a previously discovered Legendary from the **Vault Codex** creates a slightly detuned **Replica** with **0 Tinker Slots**.
- **Rationale:** V1's unlimited part grafting + level-synced Codex reprints would let crafting/vendors deterministically fabricate Best-in-Slot weapons from mediocre drops, turning combat enemies from exciting loot piñatas into dull material dispensers. Capped tinkering keeps live combat drops primary while preserving meaningful bad-luck protection.

---

## DDR-003: Infinite Base Ammo, Cooldown/Charge Rep Kits & Permanent Ammo Loaders

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Loss Aversion & Soren Johnson's Law (*"Given the opportunity, players will optimize the fun out of a game"*), plus *Borderlands 4* Rep Kits and *Lootun*'s revised toolbelt.
- **Decision:**
  - **Base ammo is infinite.** Rapid-fire manufacturers never stall out or drop to a DPS penalty overnight.
  - Convert Ordnance/Ammo crafting into **permanent tiered Overcharge Loaders / Weapon Mods** (crafted once per tier to permanently buff weapon archetypes). Reserve finite consumables strictly for optional high-end Boss/Takedown bursts.
  - Replace consumable Auto-Eat food stacks with a **cooldown + charge Rep Kit** upgraded via Chem-Lab.
- **Rationale:** Upkeep plate-spinning (ammo + food + stims + grenades) punishes overnight idling—running dry 30 minutes into an 8-hour AFK run causes silent wipes and nudges players to boycott fun rapid-fire manufacturers (Vladof/Tediore archetypes) just to avoid crafting chores.

---

## DDR-004: Strict Combat-vs-Gathering Separation with Catalyst Drops

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Symbiotic Economy / *Old School RuneScape* Boss Drop Paradox (and the seed-loop solution).
- **Decision:**
  - **Combat** drops Gear, Salvage Parts, Cash, Eridium, and **Gathering Catalysts** (*Rich Drill Coordinates*, *Salvage Leads*, *Alien Spores*).
  - **Gathering skills** are the **sole source of raw refining inputs**: Elemental Drilling produces Elemental Cores, Scavenging produces Pre-War Alloys & Blueprints, and Chem-Lab's built-in Bio-Vats produce Bio-Reagents.
  - Catalysts boost gathering speed/yield rather than bypassing the gathering step.
- **Rationale:** If auto-scrapped combat loot directly outputs crafting materials that duplicate gathering nodes, combat becomes strictly optimal for everything and gathering skills atrophy into dead content.

---

## DDR-005: 7 Zero-Filler Interlocking Skills (Trimmed from 12)

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Depth-to-Complexity Ratio & *Melvor Idle 2* player critique against over-designed skilling filler.
- **Decision:** Consolidate the V1 12-skill draft into **7 tightly interlocking skills**: `Combat`, `Scavenging`, `Elemental Drilling`, `Gunsmithing`, `Techworks` (merges Shieldworks + Ordnance + Drones), `Chem-Lab` (merges Rep Kits/Stims + built-in passive Bio-Vats), and `Vaultcraft` (Eridian Anointments, Relics, Encore Overdrives). Convert the Sanctuary outpost / Maurice's Black Market into a **milestone-unlocked Hub screen**, not a 1–99 skill grind.
- **Rationale:** Every skill should earn its sidebar slot with unmistakable inputs, outputs, and combat payoffs. Fewer, deeper, cross-feeding skills create more meaningful decisions with dramatically lower UI overhead.

---

## DDR-006: Progressive Disclosure ("Squeeze & Release") & 100% AFK Farming Efficiency

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Progressive Disclosure onboarding & Anthony Pecorella's GDC 2016 Auto-Clicker Law.
- **Decision:**
  - Reveal systems along a **Squeeze & Release** unlock ladder triggered when players hit the exact friction a system solves (start with 1 gun slot, Flesh enemies, Combat + Scavenging; unlock elements, extra slots, Auto-Scrapper, Auto-Swap, and advanced skills progressively).
  - Once a zone or boss is cleared, repeat farming runs at **100% peak efficiency completely AFK**. Remove all manual click/reload/QTE DPS bonuses.
  - Reward active play strictly through **strategic agency**: manually piloting tight first-clear Boss/Takedown pushes, tuning Auto-Swap logic, reviewing Lost Loot, Tinkering, and re-speccing skill trees.
- **Rationale:** If repetitive active clicking outperforms idling, serious players feel pressured to babysit or use auto-clickers—a design flaw, not depth. Staged unlocking prevents day-one bounce from menu overload.

---

## DDR-007: Scarce World-Drop Legendaries, Dedicated Boss Pools & Endgame Purples

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** Variable-Ratio Reinforcement & *Borderlands 3* loot-inflation postmortem.
- **Decision:**
  - Tune **world-drop Legendaries** to remain genuinely scarce at idle kill velocities (target ~1–2 per 8-hour AFK session in midgame).
  - Make **Dedicated Boss Drop Tables** the primary targeted acquisition loop (*"See item → build elemental counter loadout → farm specific boss"*).
  - Keep **Purple weapons** relevant at endgame via **2 Tinker Slots** (vs. 1 on Legendaries) and/or exclusive Licensed Part combinations.
- **Rationale:** Idle games execute 5,000+ kills overnight. Even a seemingly modest 0.5% world-drop rate dumps 25 Legendaries into the morning inbox, instantly flattening emotional excitement around orange rarity.

---

## DDR-008: Fixed Zone Tiers, Deterministic Cooldown FFYL & Hybrid Action Model

- **Status:** Accepted (Save 001)
- **Principle / Precedent:** *Lootun* anti-scaling feedback, offline simulation trustworthiness, and idle opportunity-cost design.
- **Decision:**
  - Keep **fixed-tier campaign zones** (outgearing zones stays fun and fast). Move scaling difficulty into **opt-in Mayhem / UVHM tiers** unlocked post-campaign.
  - Implement **Fight For Your Life (FFYL)** as a deterministic cooldown safety net (e.g., once per 60s, lethal damage triggers 6s of +50% fire rate; a kill triggers Second Wind) and label every zone's **"Can I Idle?"** readout as `100% Safe`, `FFYL-Dependent (Risky)`, or `Unsafe`.
  - Use a **1 Primary Focus + 1–2 unlockable Autonomous Drone Extractors** action model (extractors run at ~25–35% passive efficiency alongside Combat).
- **Rationale:** Automatic campaign scaling erases progression feel; chaotic RNG revives break player trust overnight; and pure 1-action locking risks starving players of loot combat during long gathering sessions—while low-rate passive extractors preserve the strategic value of dedicated skilling runs.

---

## DDR-009: Zero-Dependency HTML/CSS/JS Vertical Slice & Headless 100ms Tick Engine

- **Status:** Accepted (Save 002 — resolves `OQ-005`)
- **Principle / Precedent:** Rapid core-loop validation with zero build-tool friction, plus deterministic offline/live parity (`DDR-001`, `DDR-006`, `DDR-008`).
- **Decision:** Build the MVP vertical slice in `prototype/` using **Vanilla HTML, CSS, and ESM JavaScript** with strict module separation:
  - `src/data.js` — pure data definitions (zero DOM).
  - `src/engine.js` — pure deterministic 100ms tick engine, procedural gun/shield generator, Auto-Scrapper, hybrid offline catch-up simulator, and Gunsmith/Chem-Lab actions (zero DOM, injectable RNG).
  - `src/ui.js` + `styles.css` + `index.html` — cel-shaded dark industrial UI that separates fast 100ms bar/metric patches from structural panel renders so inputs never lose focus.
  - `build-standalone.mjs` — zero-dependency Node bundler emitting a single self-contained `prototype/standalone.html` with zero external CDN requests (compatible with offline browser play and strict artifact CSP).
  - `test/engine.test.mjs` — built-in `node:test` verification suite covering combat math, gimmicks, Auto-Swap, FFYL, Auto-Scrapper, Tinker caps, Bio-Vats, and 8-hour offline simulation performance.
- **Rationale:** Eliminates bundler/framework overhead while keeping simulation logic cleanly decoupled, unit-testable in Node.js, and instantly playable as a single HTML file anywhere.

