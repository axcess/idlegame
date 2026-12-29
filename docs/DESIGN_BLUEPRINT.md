# Oozepark — Design & Data Blueprint (v2)

> **Elevator Pitch:** Run a sunlit slime sanctuary where you capture wild slimes, raise them in *DinoPark Tycoon* synergy enclosures, fuse them via *Monster Rancher / DQM* generational synthesis to hunt *Borderlands*-style behavioral god-rolls and hidden hybrids, and build *SAO*-style Master-Breeder Renown through Named Patron Commissions—all on a zero-prestige *Melvor Idle* progression web.

---

## 1. Design Philosophy & Multi-Clock Pacing
Grounded in idle-game research (*Playing to Wait* CHI 2018; Pecorella; Eric Guan; Melvor Idle):
- **From Playing to Planning:** Every system feeds the next—Named Patron Commissions drive Wild Expeditions, Enclosures mature slimes while earning Ticket Gold, and Synthesis fuses raised parents into `Gen N+1` hybrids.
- **Zero Prestige / No Wipes:** Every Codex discovery, named strain, enclosure upgrade, Patron unlocked, and Renown tier is permanent.
- **Layered Multi-Clock Pacing:**
  - **Short Clock (15–30s):** Active Focus cycles (*Wild Expedition*, *Habitat Care*) for active tab play.
  - **Medium Clock (Minutes):** Raising slimes in Enclosures to increase **Maturity / Bond** before Synthesis.
  - **Long Clock (Hours / 12h Offline):** Sanctuary Park Hour revenue, Species Diversity bonuses, and long-term Codex & Renown climbing.

---

## 2. Core Loop (Melvor 1-Active-Focus + Continuous Sanctuary)

### Player's Active Focus (Pick 1 at a time — Lv 1–99)
1. **Wild Expedition** *(20s base)* — Explore an unlocked biome to capture a wild Gen 1 slime (or rare wild genes/cores). Higher level unlocks deeper biomes and improves Rare+ roll odds.
2. **Habitat Care** *(15s base)* — Tidy enclosures, boost slime Maturity growth & Happiness, and brew **Slime Snacks** (consumables that boost Exhibit Appeal or Synthesis mutation odds).
3. **Synthesis Research** *(25s base)* — Study lineages to raise **Synthesis Mastery** (improves trait-inheritance odds, unlocks higher mutation chances, and reduces synthesis prep time).

### Background Sanctuary (Always Running — Even Offline)
- Every **10s** ("Park Hour"), visitors tour your active **Enclosures**:
  - **Ticket Price Lever** (*DinoPark Tycoon*): Choose `Bargain ($6)`, `Fair ($10)`, `Premium ($16)`, or `VIP ($24)`. Pricing transparently interacts with your Park's **Appeal & Renown**—too high reduces visitor turnout and triggers honest feedback; sweet-spot pricing maximizes net profit.
  - **Live Visitor Thought Bubbles:** Short, readable reactions in the Park Feed (*"Whoa, a Crystal Steamcore!"*, *"Tickets feel pricey for 2 exhibits."*, *"Bloop bounced near the snack bar!"*).
  - **Transparent Net Forecast:** Always show live `Est. Revenue / Park Hr`, `Upkeep`, `Net Profit`, and `Enclosure Happiness` natively (no opaque math).

---

## 3. Borderlands-Style Modular Anatomy (Behavioral Parts, Not Flat %s)

Every slime is generated deterministically from **5 modular layers** and rendered as a unique illustrated SVG:

| Layer | Ring 1 Pool | Behavioral & Visual Effect |
| :--- | :--- | :--- |
| **Species Family** | 4 Wild Base (`Dewdrop`, `Ember`, `Moss`, `Pebble`) + 4 Bred Hybrids (`Steamcore`, `Terrarium`, `Magma Glass`, `Lotus Pond`) | Sets palette, silhouette accents, preferred habitat, and base Appeal. |
| **Gel Body** *(Behavioral!)* | `Pudding` (splits mini souvenir blobs → bonus Gift Shop Gold), `Crystal` (refracts light → doubles Appeal of neighboring `Ember`/`Spark` slimes), `Cloud` (floats gently → 0 escape risk & calms `Bouncy` neighbors), `Honey` (sweet aura → +25% Maturity speed & Appeal to neighbors in the same enclosure) | Changes how you compose multi-slot enclosures! |
| **Core Inclusion** | `Bubble`, `Pressed Flower`, `Spark`, `Amber Fossil`, `Tiny Crown` | Visibly floats inside the SVG slime; grants a distinct park, contract, or breeding perk. |
| **Temperament** | `Docile` (+10% Happiness), `Showoff` (+25% Appeal), `Shy` (+15% Synthesis mutation chance), `Bouncy` (needs Lv 2+ Fence or may cozy-hop out for a playful mishap) | Drives *DinoPark* containment & enclosure pairing puzzles. |
| **Rarity & Red-Text Mutations** | `Common` → `Uncommon` → `Rare` → `Prismatic` → `Mythic` | `Rare+` rolls can spawn named **Red-Text Quirks** that bend rules (e.g., *"Echo Jelly — copies the Gel behavior of the slime beside it"*, *"Puddle of Midas — visitors toss bonus coins when Happiness is 100%"*). |

---

## 4. Monster Rancher / DQM Generational Synthesis

- **Raise First, Then Fuse:** Slimes placed in Enclosures gain **Maturity (Lv 1 → 5)** over time. Higher parent Maturity raises offspring base Appeal and mutation odds.
- **Generational Fusion (`Gen N+1`):** Combining 2 unlocked, non-favorited slimes in the **Synthesis Pen** fuses them into **1 stronger next-generation offspring** (`Gen = max(A, B) + 1`, with a permanent generational Appeal bonus and inherited lineage tag).
- **Live Synthesis Preview (Before Committing):** Always displays:
  - Inherited **Gel & Core** probabilities
  - Resulting **Generation (`Gen N+1`)** & boosted **Mutation Chance**
  - **Mystery Hybrid Hint** (`"✨ Uncharted Hybrid Detected!"` silhouette if the species pair unlocks an undiscovered combo, or the known Hybrid name if already discovered).
- **Cozy Safeguards:**
  - 1-click **Favorite / Lock** toggle protects prized slimes from accidental fusion or rehoming.
  - 1-click **Rehome** + **Auto-Rehome Rarity Filter** prevent inventory clutter without tedium.
  - **Lineage Codex** permanently records every species and named strain you've ever bred.

### Ring 1 Hidden Pedigree Combos (4 Discoverable Hybrids)
- `Ember` + `Dewdrop` → **Steamcore Slime** *(Geothermal/Tidepool — emits warm mist, boosts visitor dwell time)*
- `Moss` + `Pebble` → **Terrarium Slime** *(Meadow/Cavern — miniature moss garden inside, calms entire enclosure)*
- `Ember` + `Pebble` → **Magma Glass Slime** *(Geothermal/Cavern — volcanic sheen, prized by VIP Collectors)*
- `Dewdrop` + `Moss` → **Lotus Pond Slime** *(Tidepool/Meadow — floating blossom core, high Patron Commission value)*

---

## 5. DinoPark Tycoon Enclosures + SAO Master-Breeder Renown

- **4 Multi-Slot Enclosures (2–3 slimes per pen):**
  - `Sunlit Meadow` (unlocked), `Tidepool Cove` (unlocked), `Geothermal Springs` (unlockable), `Crystal Cavern` (unlockable).
  - Upgrade **Fence Tier (Lv 1 → 3)** and **Slot Capacity (2 → 3)** using Park Gold.
  - **Cozy Mishaps (No Permadeath):** Placing a `Bouncy` slime in a Lv 1 fence without a `Cloud` neighbor can trigger a playful escape (*"Bloop hopped to the gift counter! -15% ticket flow until recalled or fence upgraded"*).
- **SAO Master-Breeder Renown & Named Patron Commissions:**
  - **Named Patron Commissions:** Always 2–3 active custom requests from named NPCs asking for specific traits/species (e.g., *"Naturalist Rowan seeks any Showoff Dewdrop"* → *"Alchemist Mira seeks a Honey-Gel Lotus Pond"* → *"Lord Vance seeks a Gen 3+ Crystal Steamcore"*).
  - Delivering a matching slime grants a major **Gold + Renown** payout, logs the Patron in your **Patronage Ledger**, and unlocks deeper biomes/enclosures.
  - **Breeder's Mark (Strain Naming):** Naming any `Rare+` or `Gen 2+` slime stamps your sanctuary's mark on it, boosting its Exhibit Appeal and Renown gain.
  - **Renown Tiers:** `Local Keeper` → `Regional Breeder` → `Royal Sanctuarist` → `Mythic Pedigree Master`.

---

## 6. Minimal File Plan for Ring 1 MVP

- `/src/data/`
  - `config.js` — Tick rate (200ms), Park Hour (10s), offline clamp (12h), Ticket Price tiers, Renown tiers, starter funds.
  - `slimes.js` — 4 Wild + 4 Hybrid species, Pedigree Combo table, behavioral Gel Bodies, Core Inclusions, Temperaments, Rarity weights, and 6 Red-Text Mutations.
  - `biomes.js` — 2 starter + 2 unlockable wild expedition biomes with drop tables and Renown/level gates.
  - `habitats.js` — 4 Enclosures, fence/capacity upgrade costs, upkeep, and preferred species.
  - `patrons.js` — Named Patron Commission templates (tiered from starter traits to Gen 2+ hybrids) and visitor thought-bubble templates.
  - `duties.js` — 3 Melvor-style Active Focus duties (`expedition`, `care`, `research`) with Lv 1–99 XP curves.
- `/src/sim/`
  - `prng.js` — Seeded Mulberry32 PRNG (zero `Math.random()`).
  - `generator.js` — Deterministic modular slime generator + Synthesis Preview & DQM-style generational fusion resolver.
  - `park.js` — Fixed-tick loop: active duty cycles, Enclosure maturity + adjacency synergy evaluation, Ticket Price/visitor turnout, cozy escape checks, Park Hour income, and Patron contract matching.
  - `state.js` — `createInitialState`, action dispatchers, `serializeState`/`deserializeState`, clamped 12h `simulateOffline`.
- `/src/ui/`
  - `slimeSvg.js` — Pure inline SVG slime illustrator (species palette, gel sheen, floating core, temperament eyes, rarity sparkle, Gen badge).
  - `styles.css` — Cozy Modern Sanctuary light-mode theme (sunlit cream, floating pill nav, warm circular progress dial, pastel slime cards).
  - `render.js` — Thin read-only UI renderer & action dispatcher with separated 200ms live progress patching.
- `/tests/sim.test.js` — Vitest suite verifying determinism, behavioral enclosure synergies, DQM generational fusion + combo discovery, ticket-price economy, Patron contract fulfillment, and offline catch-up.
