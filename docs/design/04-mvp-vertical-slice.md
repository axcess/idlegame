# 04 — MVP Vertical Slice

> Goal: Validate whether the **V2 *Borderlands × Melvor Idle* loop** actually feels addictive before building out all 7 skills, 7 manufacturers, or endgame raids. Keep scope ruthless and playable.

## 1. Vertical Slice Contents

### Combat Engine
- Headless **100ms deterministic tick engine** (shared by live play & offline catch-up).
- 2-phase weapon cadence (`Fire → Reload`) with **infinite base ammo** (`DDR-003`).
- Layered health bars: **Shield (Blue)**, **Armor (Yellow)**, **Flesh (Red)** + 3 core elements (**Shock**, **Corrosive**, **Incendiary**) + non-elemental.
- **4-Gun Loadout** with simple Auto-Swap rules (e.g., *match active enemy bar layer*).
- Basic **Shield** (Capacity / Recharge / Delay + Nova & Amp archetypes), **cooldown Rep Kit** (auto-heal threshold), and **deterministic cooldown FFYL** (60s CD, 6s @ +50% fire rate).
- Combat HUD **`"Can I Idle?"`** status badge (`100% Safe` / `FFYL-Dependent` / `Unsafe`) + Kills/Hr & XP/Hr estimates.

### Procedural Gun Generator
- **4 Distinct Manufacturer Archetypes:**
  - *Jakobs* (high crit + ricochet)
  - *Maliwan* (elemental + DoT)
  - *Torgue* (sticky detonations on reload)
  - *Vladof* (high RPM / big mag, no ammo punishment)
- **3 Weapon Types:** Pistol, SMG, Shotgun.
- **4 Part Slots** (Barrel, Mag, Grip, Accessory) with **1 Licensed Part** roll chance in mid/boss tiers.
- **5–10 Red-Text Legendaries** with genuinely rule-breaking effects.
- **Rarity Tiers:** White, Green, Blue, Purple (**2 Tinker Slots**), Orange (**1 Tinker Slot**).

### Auto-Scrapper & Lost Loot Machine
- Day-1 **rarity + DPS threshold Auto-Scrapper** that converts junk immediately into Cash + Salvage Parts (`DDR-001`).
- **Lost Loot Machine** storing curated kept drops + new Legendaries, backed by an inline offline catch-up simulator (tested against simulated 1-hour & 8-hour skips).

### 3 Core Non-Combat Skills
- **Scavenging** — Produces Pre-War Alloys (fed by *Salvage Lead* Catalyst drops from Combat).
- **Gunsmithing** — Part extraction + deterministic **1-Slot Legendary / 2-Slot Purple Tinkering** (`DDR-002`) + base frame forging.
- **Chem-Lab** — Cooldown Rep Kit tier upgrades + 1–2 optional Boss Stims (simple built-in passive Bio-Vat timer).

### Content Slice
- **1 Campaign Act** (3–4 fixed-tier zones progressing Flesh → Shield → Armor).
- **1 Dedicated Boss** with a transparent Legendary drop table (2–3 dedicated Legendaries).
- **Opt-In Mayhem 1–3 toggle** unlocked after first boss clear to test endgame risk/reward scaling.

---

## 2. Explicit Non-Goals for MVP

Do **not** include these in the vertical slice:
- All 7 skills (`Elemental Drilling`, `Techworks`, `Vaultcraft`, and autonomous Drone Extractors wait until the core combat/tinker loop proves fun).
- Weekly Black Market, Bounty Board, Circles of Slaughter, Takedown Raids, Badass Rank.
- Multi-hunter squads or prestige systems.
- Complex custom art pipelines (crisp SVG icons, rarity beams, and stylized comic-ink Weapon Stat Cards carry the feel first).

---

## 3. Validation Criteria ("Is It Fun?")

Before expanding past MVP, verify:
1. Do the **4 manufacturers feel unmistakably different** when watching combat logs and DPS breakdowns?
2. Does **tuning Auto-Swap rules** across Shield → Armor → Flesh produce a clear, satisfying TTK jump?
3. Does an **8-hour simulated offline catch-up** feel rewarding (clean summary + 1–2 exciting Lost Loot drops, zero bank bloat, accurate safety prediction)?
4. Does **finding a great Purple/Legendary and Tinkering 1 slot** feel exciting without making live boss drops feel obsolete?
5. Does the **Squeeze & Release onboarding** feel calm during the first 10 minutes with no wiki required?

---

## 4. Prerequisite Before Coding

- Resolve [OQ-005](../OPEN_QUESTIONS.md#oq-005-prototype-tech-stack--architecture) (stack choice) and run a lightweight math check on XP curves, HP/DPS scaling across Act 1 + Mayhem 1–3, and drop-rate calibration.
