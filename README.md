[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nusacreativenetwork/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nusacreativenetwork/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

# 🏮 WRECKLIGHT — Deck of the Drowned Coast

A roguelike deckbuilder about the last lighthouse keeper climbing a drowned
tower. Draft a deck from the wrecks, read every enemy's telegraphed **INTENT**,
and time your cards against the **TIDE GAUGE**: the sea rises and falls on a
forecast you can read three turns ahead — **FLOOD ▲** cards surge at high
water, **EBB ▼** cards bite at low water, **ANCHOR ⚓** cards never change.
Fifteen floors up, **THE HOLLOW ADMIRAL** is waiting.

## How to play

- **Map:** click a glowing room to climb. Battles ⚔, elites 👹, rest sites 🔥,
  the wreck shop 🛒, strange events ❓ and treasure 💎 branch upward; rest on
  floor 14, boss on floor 15.
- **Combat:** you draw 5 cards a turn and have 3 **ENERGY** ⚡. Click a card to
  play it (click an enemy to target when several are standing), or press
  **1–5**. **E** / Space or the END TURN button ends your turn — then enemies
  act on the intents shown above their heads.
- **The tide:** check the TIDE GAUGE and its 3-turn forecast before you commit.
  A Riptide Slash at FLOOD is a different card than at EBB.
- **Statuses:** Burn 🔥 (flares hotter on Soaked 💧 enemies — steam scald),
  Vulnerable 💔 (+50% damage taken), Weak 🪶 (−25% damage dealt), Brine ☠
  (poison), Strength 💪, Dexterity 🌀.
- **Rewards:** after each battle draft 1 of 3 cards (or skip), collect gold,
  relics 🧭 with real passive effects, and potions 🧴 for your belt.
- **M** mutes. `?seed=1234` replays the same run; best score is kept locally.

## What's inside

- 36 cards (attacks / skills / powers, 0–3 and X costs, exhaust, retain,
  upgrades), 11 enemy types + 2 elites + 1 boss with multi-hit, buff, curse,
  charge-up and summon intents, 12 relics, 4 potions, 4 story events.
- Procedural canvas art (no image files): moonlit drowned coast, sweeping
  lighthouse beam, animated waves and fog, fourteen hand-drawn-by-code
  creatures, damage numbers, particles, screen shake.
- Fully synthesized WebAudio: card snaps, harpoon hits, shield clangs, coins,
  turn bells and a slow wash of waves.
- Deterministic seeded RNG; screenshot states via
  `?shot=cover|map|reward|boss&seed=N`, headless bot via `?autotest=1`.

## Run it

Open `game/index.html` in a browser (or serve the folder statically). No build
step, no dependencies, no network requests.

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page shell, loads the module graph |
| `game/src/main.js` | Wiring: screens, actions, events → juice, autotest bot |
| `game/src/combat-engine.js` | Turn-based combat, statuses, intents, tide timing |
| `game/src/card-catalog.js` | All 36 cards and reward drafting |
| `game/src/enemy-catalog.js` | Enemies, elites, boss, intent rolling |
| `game/src/relic-catalog.js` | Relics and potions |
| `game/src/tide-system.js` | The tide gauge and forecast |
| `game/src/run-map-generator.js` | 15-floor branching room map |
| `game/src/shop-and-events.js` | Rewards, shop, rest, events, treasure |
| `game/src/canvas-renderer.js` | Combat scene: coast, intents, gauge, hand |
| `game/src/hud-and-screens.js` | Title, map, reward, shop, rest, event, endings |
| `game/src/card-and-enemy-art.js` | Procedural card faces, keeper, creatures |
| `game/src/particle-effects.js` | Damage numbers, bursts, screen shake |
| `game/src/audio-synth.js` | Synthesized sound and wave ambience |
| `game/src/keyboard-mouse-input.js` | Mouse/touch/keyboard input |
| `game/src/shot-staging.js` | Deterministic screenshot states |
| `game/src/seeded-random.js` | Seeded RNG |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes `dossier.json` |
