# 01 — Combat & Loot System

> Covers core combat simulation, elemental counters, procedural gun generation, survival mechanics, rarity pacing, and offline loot filtering (`DDR-001`, `DDR-002`, `DDR-003`, `DDR-006`, `DDR-007`, `DDR-008`).

## 1. Deterministic Tick Loop

- Combat runs on a **100ms deterministic simulation tick** shared between live play and offline catch-up so browser throttling never desyncs outcomes.
- Every equipped gun operates on a **2-phase firing cadence**:
  1. **Fire Phase:** Consumes magazine rounds at the weapon's Fire Rate interval (base ammo reserve is **infinite** per `DDR-003`).
  2. **Reload Phase:** Pause lasting `Reload Time` before the next magazine begins—where manufacturer reload gimmicks trigger (sticky detonations, throw-on-reload bursts, heat venting).
- Combat tracks **Fire Rate**, **Magazine Size**, **Reload Time**, **Accuracy**, **Crit Chance / Multiplier**, **Swap Speed**, **Elemental Proc Chance**, and **DoT Scaling**—ensuring guns differ mechanically even without aiming or recoil.

---

## 2. Layered Health Bars & Elemental Counters

Replacing *Melvor Idle*'s Melee / Ranged / Magic combat triangle, enemies feature **layered health bars** matching Borderlands' visual shorthand:

| Enemy Layer | Color | Primary Counter | Notes |
| :--- | :--- | :--- | :--- |
| **Shield** | Blue | **Shock** (+150%) | Regenerates if player fails to deal sustained damage (future boss mechanic) |
| **Armor** | Yellow | **Corrosive** (+150%) | Reduces non-corrosive physical hits; iconic on mechs & heavies |
| **Flesh** | Red | **Incendiary** (+150%) | Standard unarmored health layer with strong burn DoT scaling |

### Utility Elements (Mid / Late Game)
- **Cryo:** Slows enemy attack interval and amplifies incoming critical damage.
- **Radiation:** Deals aura DoT and detonates on kill for splash damage during multi-enemy waves (Circles of Slaughter).
- **Debuff / Slag:** Amplifies damage taken from all other elements; encourages deliberate slot-rotation setups.

---

## 3. 4-Gun Loadout & Smart Auto-Swap

Players unlock up to **4 weapon slots** over the early progression ladder and configure readable priority rules:

> Example: *"Use **Shock** SMG while Enemy Shield > 0 → swap to **Corrosive** AR while Armor > 0 → finish **Flesh** with Jakobs Shotgun."*

- **Swap Speed** is an actual stat affected by weapon type, skills, Class Mods, and weapon parts—turning loadout automation into a gratifying optimization puzzle.
- Additional optional triggers (unlocked later): *"Swap on empty magazine instead of reloading"*, *"Swap to Boss-killer Hyperion slot when enemy is Elite/Boss"*.

---

## 4. Manufacturer Archetypes & Licensed Parts

Each manufacturer carries a distinct, mathematically legible idle combat gimmick:

| Manufacturer Archetype | Idle Combat Identity |
| :--- | :--- |
| **Jakobs** | Non-elemental, high base damage & crit; crits ricochet for bonus hits on waves or extra procs. |
| **Maliwan** | Guaranteed elemental (+ dual-element toggle); high DoT tick damage and proc chance. |
| **Torgue** | Sticky gyrojets stack throughout the magazine and detonate simultaneously at reload. |
| **Vladof** | Blistering fire rate & huge magazines; sustained DPS monster (never punished by ammo crafting!). |
| **Tediore** | Reload throws the gun for burst damage scaled by remaining/spent mag mechanics. |
| **Hyperion** | Accuracy & crit ramp upward over sustained fire—weak on trash mobs, devastating on Raid Bosses. |
| **COV / Ripper** | No magazine reloads; builds heat until overheating (synergizes with Cryo & cooling perks). |

### Licensed Parts (*Borderlands 4*-Inspired)
Base guns belong to a primary manufacturer and may roll **Licensed Part accessories** that graft another manufacturer's signature trait onto the frame—for example, a Maliwan elemental SMG rolling a **Jakobs Crit-Ricochet** accessory or a **Torgue Sticky Mag**. Combined with capped Gunsmith Tinkering (`DDR-002`), Licensed Parts create memorable chase rolls without requiring infinite RNG grinding.

---

## 5. Shields, Rep Kits, Action Skill & FFYL

### Shield Slot
Tracks **Capacity**, **Recharge Rate**, and **Recharge Delay**, plus archetype effects:
- **Nova:** AoE elemental blast when the shield breaks.
- **Amp:** Bonus shot damage while shield is full.
- **Absorb:** Bonus Shield/Charge recovery or cash/trigger effect on incoming hits.
- **Turtle:** Massive capacity with mild HP penalty for high AFK stability.

### Rep Kits (Cooldown + Charge Auto-Heal)
- Replaces consumable Melvor food stacks (`DDR-003`).
- Triggers automatically when HP crosses a player-configured threshold (e.g., `< 50%`).
- Upgraded via **Chem-Lab** for stronger heals, faster recharge cooldowns, extra charges, and secondary buffs (brief Fire Rate burst, DR, DoT cleanse).

### Action Skill & Active Play Boundary
- Auto-casts on cooldown during farming at **100% full efficiency** (`DDR-006`).
- Manual hold/trigger is available strictly for timing tight **first-clear Boss/Takedown pushes**—never for a flat DPS multiplier over AFK farming.

### Fight For Your Life (FFYL) — Deterministic Safety Net
- On a fixed cooldown (target: **once per 60s**), lethal damage puts the Hunter into FFYL instead of instant death: **6 seconds at +50% fire rate**.
- Killing an enemy before the timer expires triggers **Second Wind** and resumes combat; failing ends the fight and retreats safely (no overnight wipe-loop item loss).
- Fixed cooldown guarantees players cannot indefinitely cheese undergeared bosses and makes idle safety calculable.

### Built-In `"Can I Idle?"` Readout
Displayed directly on the Combat panel:
- **Zone Status:** `100% Safe` / `FFYL-Dependent (Risky)` / `Unsafe` (derived from Enemy Max Hit vs. Shield + Rep Kit threshold + FFYL cooldown).
- **Estimated Kills/Hr**, **XP/Hr**, **Cash/Hr**, and **Expected Filter Keep Rate**.

---

## 6. Rarity Pacing & Dedicated Loot Pools

Rarity tiers: **White (Common) → Green (Uncommon) → Blue (Rare) → Purple (Epic) → Orange (Legendary) → Pearlescent (Ultra-Endgame)**.

- **Scarce World Drops (`DDR-007`):** World-drop Legendaries are calibrated to stay thrilling at idle kill rates (target **~1–2 per 8-hour AFK session** in midgame, not dozens).
- **Dedicated Boss Pools:** Every named boss owns a transparent drop table of specific Red-Text Legendaries. Players pursue specific upgrades intentionally rather than pulling an undifferentiated world-drop lever.
- **Endgame-Relevant Purples (`DDR-002`, `DDR-007`):** Purples roll with **2 Tinker Slots** (vs. **1** on Legendaries) and can spawn rare Licensed Part combinations, keeping non-orange drops exciting late into progression.
- **Codex Replicas:** Discovered Legendaries can be printed from the Vault Codex at current level, but as slightly detuned **Replicas with 0 Tinker Slots** so live drops stay BiS.

---

## 7. Auto-Scrapper & Lost Loot Machine (Offline Architecture)

Offline catch-up **never instantiates thousands of junk weapon objects**. During both live combat and offline simulation:

1. Roll drops against the zone/boss table inline.
2. Evaluate each drop against the player's **Programmable Auto-Scrapper** rules (e.g., *auto-scrap White/Green*, *keep Blue+ only if higher estimated DPS than equipped*, *always keep uncollected Legendaries*, *keep any weapon carrying a starred Licensed Part*).
3. **Scrapped items** immediately convert into stackable **Cash, Salvage Parts, and Manufacturer Loyalty credit**.
4. **Kept items** land in the **Lost Loot Machine** (bounded top-priority queue, e.g., Top 20–40 filtered drops + guaranteed slot for newly discovered Legendaries). On login, players see one crisp summary: totals earned, parts extracted, and curated gun cards worth inspecting.
