# Ledger of the Drowned

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Rizq2023/ledger-of-the-drowned-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Rizq2023/ledger-of-the-drowned-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in a flooded bank. You are the collector; your deck
is a debt ledger, and every card you play is written down where the debtors
can read it.

## The run

- **60 cards** in **4 suits** (Claims, Seals, Receipts, Writs), 15 per suit
- **12 debtors + 3 elites + 3 bosses**, each telegraphing its intent;
  three of them counter whichever suit you play most
- **18 relics**, **8 events**, a pawnbroker shop and an Inkwell rest
- **15 rooms a run**: 3 floors × 4 branching rooms + a boss per floor
- **Interest**: cards held in hand grow +1 power a turn (max +3, +4 with the Wet Quill)
- **Debt**: strong cards can be played on credit — their Ink is collected next turn
- **The Tide** rises every floor: enemies strengthen and a card in your deck
  becomes Waterlogged (cost +1) for the rest of the run
- Death ends the run, but one **Ledger Entry** card survives into your next starter deck

## Play

Open `game/index.html` in a desktop browser (or serve the folder:
`python3 -m http.server --directory game`). Click cards to play them,
click an enemy to target it, keys `1-9` play cards and `E` ends the turn.
No network, no library — plain canvas and ES modules.

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
writes `out/dossier.json` plus copies of `game/` and `screenshots/`.

## Layout

`game/src/cards.js` card pool · `enemies.js` intents and counter-readers ·
`combat.js` turns, Interest, Debt · `map.js` 15-room branching map ·
`relics.js` / `events.js` content · `render.js` all drawing ·
`audio.js` WebAudio synth · `save.js` Ledger Entry persistence ·
`main.js` state machine.
