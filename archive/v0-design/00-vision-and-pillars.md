# 00 — Vision & Design Pillars

> **Working Note:** Manufacturer names, currencies, and NPCs (*Jakobs*, *Maliwan*, *Eridium*, *Sanctuary*, *Moxxi*, *Maurice*, etc.) are design shorthand representing archetypes. An original IP naming pass is tracked in [OQ-004](../OPEN_QUESTIONS.md#oq-004-original-setting--ip-identity).

## Concept Pitch

An **idle progression looter-RPG** that fuses **Melvor Idle**'s structured, zen, interlocking skill-and-mastery dashboard with **Borderlands**' explosive procedural gun identity, layered elemental combat counters, red-text Legendaries, and build-driven endgame.

- **From Melvor Idle:** Clean single-dashboard focus, deterministic offline-trustable tick math, interlocking skills where every non-combat track feeds combat, mastery bars/pool checkpoints, fixed-tier zone progression, and completionist logs.
- **From Borderlands:** Multi-part procedural guns with unmistakable manufacturer gimmicks, BL4-style Licensed Parts, Shield/Armor/Flesh elemental bar layering, 4-gun weapon swapping, shields/Rep Kits/Fight For Your Life, dedicated boss pools, Takedowns, opt-in Mayhem/UVHM difficulty, and account-wide Badass Rank.

---

## Core Design Pillars

1. **Every Gun Feels Distinct Without FPS Reflexes**
   Weapons are never flattened into `Damage + Speed`. Fire rate, magazine size, reload cadence, elemental proc, manufacturer gimmick, and Licensed Parts create meaningful differences inside deterministic idle math.
2. **Zen AFK Reliability, Strategic Active Play**
   Players must be able to close the tab for 8 hours and trust their setup—zero silent ammo droughts, zero surprise inventory floods, explicit `"Can I Idle?"` safety readouts, and **100% AFK farming efficiency**. Active sessions are spent making smart decisions (first-clear boss pushing, loot review, Tinkering, Auto-Swap tuning).
3. **Symbiotic Skill Web, Zero Filler**
   Only 7 focused skills exist, and every single one either generates a unique resource, transforms combat power, or unlocks new build options. Combat *accelerates* gathering via Catalysts instead of replacing it.
4. **Excitement Through Scarcity & Protected Loops**
   Orange Legendaries stay thrilling across thousands of overnight kills. Crafting elevates great drops instead of fabricating BiS gear from thin air.
5. **Complexity Arrives Only When Earned**
   The game opens calmly with one gun and two skills, revealing filters, elemental layers, swapping rules, tinkering, and endgame modifiers at the exact moment they solve a tension the player just felt.

---

## V2 Audit Guardrails (What We Deliberately Rejected)

| Pitfall Rejected | Guardrail Enforced | Reference |
| :--- | :--- | :--- |
| Bank flood from procedural loot | Day-1 Auto-Scrapper + Lost Loot Machine | [DDR-001](../DECISIONS.md#ddr-001-day-1-programmable-auto-scrapper--lost-loot-machine) |
| Crafting invalidating loot drops | 1-Slot Tinker cap (2 on Purples); detuned Codex Replicas | [DDR-002](../DECISIONS.md#ddr-002-deterministic-1-slot-tinker-cap-2-on-purples--detuned-codex-replicas) |
| Overnight ammo/food starvation | Infinite base ammo; cooldown/charge Rep Kits | [DDR-003](../DECISIONS.md#ddr-003-infinite-base-ammo-cooldowncharge-rep-kits--permanent-ammo-loaders) |
| Combat killing gathering skills | Strict raw-material separation + Catalyst drops | [DDR-004](../DECISIONS.md#ddr-004-strict-combat-vs-gathering-separation-with-catalyst-drops) |
| 12-skill menu bloat | 7 tight interlocking skills + milestone Hub | [DDR-005](../DECISIONS.md#ddr-005-7-zero-filler-interlocking-skills-trimmed-from-12) |
| Reflex click/QTE DPS bonuses | 100% AFK farming efficiency; strategic active play | [DDR-006](../DECISIONS.md#ddr-006-progressive-disclosure-squeeze--release--100-afk-farming-efficiency) |
| BL3-style legendary rain | Scarce world drops + dedicated boss loot pools | [DDR-007](../DECISIONS.md#ddr-007-scarce-world-drop-legendaries-dedicated-boss-pools--endgame-purples) |
| Mandatory campaign level scaling | Fixed campaign tiers; opt-in Mayhem/UVHM endgame | [DDR-008](../DECISIONS.md#ddr-008-fixed-zone-tiers-deterministic-cooldown-ffyl--hybrid-action-model) |

---

## Visual & UI Identity

- **Layout:** *Melvor Idle*'s scannable three-region dashboard:
  - **Left Sidebar:** Compact nav for the 7 skills, Sanctuary Hub, Vault Codex, and Lost Loot badge counter.
  - **Center Stage:** Active Combat arena / Active Skilling view with crisp progress bars, Fire/Reload cadence strip, layered enemy health bars, and the `"Can I Idle?"` readout.
  - **Right / Collapsible Drawer:** Equipped 4-gun loadout + Auto-Swap rules, Shield/Rep Kit/Class Mod slots, and stackable Bank/Materials.
- **Aesthetic Skin:** Crisp dark industrial sci-fi UI accented with comic-ink outlines, subtle cel-shaded iconography, unmistakable color-coded rarity beams (**White → Green → Blue → Purple → Orange → Pearlescent**), and iconic **Weapon Stat Cards** showcasing manufacturer branding, Licensed Part badges, elemental icons, and Legendary red flavor text.
