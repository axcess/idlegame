# Open Questions

Unresolved design, identity, and technical decisions waiting to be finalized in future saves. Once resolved, move the final choice to [DECISIONS.md](DECISIONS.md) as a new `DDR-NNN` entry.

---

## OQ-001: Progression Arc — Finite Climb vs. Prestige Resets

- **Question:** Should the overarching progression be a **finite Melvor-style completionist climb** (Levels 1–99 across the 7 skills, Takedown Raids, full Vault Codex, Mayhem 10) or a **Prestige/Ascension loop** (resetting Vault Hunter progress for permanent Badass Rank multipliers)?
- **Current Leaning:** Finite Melvor-style climb + opt-in Mayhem/UVHM + infinite account-wide Badass Rank / Specializations. Losing hard-earned god-roll Legendaries feels terrible in a looter-RPG, whereas horizontal/account-wide meta-progression preserves item attachment.
- **Target Resolution:** Save 002.

## OQ-002: Character Model — Solo Hunter vs. Hunter Squad

- **Question:** Should the player command a **single Vault Hunter** (with swappable Class Cores / 3 Skill Trees + Class Mods) or a **3–4 Hunter Squad** (closer to *Lootun*)?
- **Current Leaning:** Solo Vault Hunter first. It stays closer to Melvor's serene management loop, dramatically cuts gear micromanagement (4 guns vs. 12–16 guns), and still allows build variety via swappable trees and Class Mods. A multi-hunter dispatch or squad mode could remain a future expansion idea.
- **Target Resolution:** Save 002.

## OQ-003: Passive Drone Extractor Balance

- **Question:** Under `DDR-008` (1 Primary Focus + 1–2 Autonomous Drone Extractors), what exact **slot count**, **unlock timing**, and **efficiency %** (~25–35%?) keeps the base humming during combat without making dedicated gathering runs feel pointless?
- **Considerations:** Needs quick spreadsheet/simulation modeling once base XP and material curves are drafted.
- **Target Resolution:** Save 002 / Math Spec.

## OQ-004: Original Setting & IP Identity

- **Question:** We are using *Borderlands* terminology (Jakobs, Maliwan, Eridium, Vault Hunter, Sanctuary, Mayhem, Moxxi, Maurice) as **design shorthand** while iterating. What is the original cel-shaded sci-fi wasteland IP?
- **Needed Naming Pass:**
  - Game title & world/planet name
  - 4–7 weapon manufacturer brands & taglines
  - Rare endgame crystal currency (replacing *Eridium*)
  - Hub outpost & rotating black-market vendor names
  - Player archetype & class names
- **Target Resolution:** Before vertical-slice UI polish.

## OQ-005: Prototype Tech Stack & Architecture

- **Question:** Which web stack and state/simulation architecture should we use when starting the playable vertical slice in [04-mvp-vertical-slice.md](design/04-mvp-vertical-slice.md)?
- **Key Requirements:** Clean headless deterministic 100ms tick engine (reusable between live browser play and offline catch-up simulation), strongly typed item/part generation tables, versioned save-state serialization (`localStorage` + export/import JSON), zero backend required for MVP.
- **Target Resolution:** When moving from design saves to prototype scaffolding.
