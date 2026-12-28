# 02 — Skills, Economy & Crafting

> Consolidates the initial 12-skill draft into **7 zero-filler interlocking skills** with strict Combat-vs-Gathering separation (`DDR-002`, `DDR-003`, `DDR-004`, `DDR-005`, `DDR-008`).

## 1. The 7-Skill Interlocking Web

| # | Skill | Category | Primary Outputs | How It Feeds the Loop |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Combat** | Action | Gear drops, Salvage Parts, Cash, Eridium, **Catalysts**, Weapon/Mfr Proficiency | Fuels the loot chase and drops Catalysts that supercharge gathering nodes |
| 2 | **Scavenging** | Gathering | **Pre-War Alloys**, Blueprints, Salvage Tech | Sole raw input source for gun frames, shields, drones, and Hub upgrades |
| 3 | **Elemental Drilling** | Gathering | **Incendiary / Shock / Corrosive / Cryo Cores**, Eridium Veins | Sole raw input source for elemental mods, Ammo Loaders, and Vaultcraft |
| 4 | **Gunsmithing** | Production | Base forged weapons, Part Extraction, **1-Slot / 2-Slot Tinkering**, Codex Replicas | Refines raw alloys + extracted parts to elevate great drops into god-rolls |
| 5 | **Techworks** | Production | **Shields**, **Permanent Ammo Loaders**, **Grenade Mods**, **Autonomous Drones** | Merges defense, permanent ordnance scaling, and passive extraction into one engineering track |
| 6 | **Chem-Lab** | Production + Passive | **Rep Kit upgrades**, Combat Stims (optional Boss bursts), built-in **Bio-Vats** | Passive Bio-Vats grow Bio-Reagents automatically (no tedious separate Farming skill) |
| 7 | **Vaultcraft** | Support / Endgame | **Anointments**, Relics, **Encore Overdrive** charges, Vault Glyphs | Consumes Eridium & Elemental Cores for permanent passives and targeted endgame boss farming |

---

## 2. Strict Resource Separation & Catalyst Flow

To prevent the *OSRS Boss Drop Paradox* (`DDR-004`), combat **never** drops raw Alloys, Elemental Cores, or Bio-Reagents directly. Instead, combat feeds gathering through **Catalysts**:

```text
  Combat ──(Salvage Parts & Gear)────────► Gunsmithing (Tinkering / Extraction)
    │
    ├──(Cash & Eridium)──────────────────► Hub / Vaultcraft / Encore Overdrive
    │
    └──(Gathering Catalysts)─────────────► Scavenging / Drilling / Bio-Vats
           • Salvage Leads                      │ (Sole source of raw inputs)
           • Rich Drill Coordinates             ▼
           • Alien Spores                Production (Gunsmithing / Techworks / Chem-Lab)
                                                │ (Better gear, loaders, shields, Rep Kits, drones)
                                                ▼
                                              Combat
```

- **Combat-to-Gathering Synergy:** Spending a *Rich Drill Coordinate* inside Elemental Drilling boosts yield and XP dramatically—making a short gathering run after a combat session feel explosive and synergistic rather than mandatory drudgery.
- **No Upkeep Starvation (`DDR-003`):**
  - Base ammunition is infinite.
  - **Ammo Loaders** crafted in Techworks are **permanent tier unlocks** (e.g., *Tier 3 Corrosive Jacket* permanently boosts Corrosive weapon damage/proc).
  - Finite **Combat Stims** from Chem-Lab are **optional boss-breaker consumables**, never required for standard AFK farming.

---

## 3. Gunsmithing & Crafting Guardrails

- **Part Extraction:** Scrapping a weapon with a desired element or Licensed Part can extract a stackable **Part Blueprint / Chip** (weighted by Gunsmithing level & mastery).
- **Deterministic Tinker Cap (`DDR-002`):**
  - **Legendaries:** **1 Tinker Slot** (swap one part, element, or accessory).
  - **Purples:** **2 Tinker Slots** (keeps Purples competitive with base Legendaries!).
  - **White / Green / Blue:** Not worth endgame Tinkering; used primarily for leveling crafting, early frames, and extraction.
  - No random Forging Potential rolls and no item bricking—players always know the exact outcome and cost before clicking Tinker.
- **Codex Replicas:** Re-printing a discovered Legendary from the Vault Codex produces a level-matched **Replica** with slightly detuned stats and **0 Tinker Slots**—great for testing synergies or recovering an old favorite, never replacing live boss farming.

---

## 4. Action Economy: 1 Primary Focus + Passive Drone Extractors

Pure *Melvor Idle* forces a strict 1-action choice: either fight OR mine. To balance Melvor's strategic opportunity cost with Borderlands' loot-driven identity (`DDR-008`):

- **1 Primary Focus Slot (100% Speed):** Choose **Combat** OR any active non-combat skill (`Scavenging`, `Elemental Drilling`, `Gunsmithing`, `Techworks`, `Chem-Lab`, `Vaultcraft`).
- **1–2 Unlockable Autonomous Drone Extractors (~25–35% Speed, TBD in [OQ-003](../OPEN_QUESTIONS.md#oq-003-passive-drone-extractor-balance)):** Crafted via **Techworks**, Drones passively run a chosen gathering/Bio-Vat node alongside Combat so your economy always trickles forward without invalidating dedicated 100%-speed skilling runs.
- **Drone Synergies:** Higher Techworks tiers unlock *pair bonuses* (e.g., *Scavenger Bot + Loader Bot* increases auto-scrap Cash yield and Catalyst discovery rate).

---

## 5. Milestone-Unlocked Hub (Replaces "Township" Skill)

Instead of an 8th bloated 1–99 skill (`DDR-005`), the **Sanctuary Outpost** is a clean **Hub Screen** whose stalls unlock organically through campaign & bounty milestones:

- **Marcus-style Vendor / SDUs:** Buy permanent capacity upgrades (Lost Loot slots, Bank tabs, Auto-Scrapper filter slots, Extractor upgrades) with Cash.
- **Crazy Earl-style Eridium Shop:** Cosmetics, respec tokens, Vaultcraft glyph boosts, and Encore Overdrive tokens.
- **Maurice-style Black Market:** Weekly rotating vendor selling a curated stock of high-tier / Legendary items for Cash (per-player inventory; creates a fun periodic check-in without forcing daily FOMO chores).
- **Bounty Board:** *Melvor Slayer*–style kill contracts awarding bonus Eridium and unlocking dedicated boss arenas & Takedown keys.
