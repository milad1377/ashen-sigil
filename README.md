# 🔥 Ashen Sigil — Roguelike Deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/milad1377/ashen-sigil/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/milad1377/ashen-sigil/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

You are a **sigil-binder** climbing a burnt tower, one branching floor of rooms at a
time — fights, elites, rests, a cinder market, strange events — until every path ends
at the same door: **The Ashen Sovereign**. Build your deck as you climb, draft
1-of-3 cards after fights, hoard relics, and die trying. Every run is **seeded**
(`?seed=12345`), so the same tower can be shared or retried exactly.

## ⚒️ The twist: Kindling

Spent sigils are fuel. **Exhausting** a card feeds the **Forge meter (+1)**, and the
**🔥 Kindle** button lets you burn any card straight out of your hand for
**+1 Energy and +2 Forge** right now. Fill the Forge (5) and your next card is
**FORGED — every number on it doubles**. A weak hand is never a dead hand; it is firewood.

## How to play

- **Combat:** 3 Energy, draw 5 each turn. Click a card to play it (attacks then ask for
  an enemy target), or use keys **1–5**; **E** / **Space** ends the turn, **K** arms Kindle.
  The bubble above each enemy is its **intent** — plan around it. Block soaks damage and
  fades each turn; Poison/Burn tick, Vulnerable takes +50%, Weak deals −25%.
- **The climb:** pick glowing rooms on the tower map. Elites guard relics, rests heal or
  upgrade a card (+), the shop sells cards/relics and card removal, events are a gamble.
- **Deck:** 26 sigils across attack/skill/power with common/uncommon/rare rarities and
  upgraded versions, plus 9 relics with real mechanical effects.

Pure CSS/SVG art and WebAudio-synthesized sound — no external assets, fonts or network.
Works fully offline from static files.

## Run it

```sh
node serve.ts            # play at http://127.0.0.1:8080  (try ?seed=12345)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in output
```

Screenshot states used for the entry: `?shot=cover|map|shop|boss&seed=7`.

Built for the [make.fun roguelike deckbuilder bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
MIT licensed — see [LICENSE](LICENSE).
