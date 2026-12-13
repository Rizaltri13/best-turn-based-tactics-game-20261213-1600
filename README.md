# Pasukan Lentera — Taktik Bergiliran

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Rizaltri13/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Rizaltri13/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

An original Indonesian-language turn-based tactics game built for the [make.fun best-turn-based-tactics-game-20261213-1600 bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600): five lantern units — a shield guardian, a dusk archer (range 2–3), a mist mage with splash magic, a moon healer and a fast dawn rider — cross a river map and storm a shadow fortress on a 10×8 grid. Movement is a terrain-cost flood (forest and hills cost 2, the river is impassable except at the bridge, forts heal), every attack shows a forecast first (damage, hit chance, cover, and the enemy counterattack), and the enemy phase answers with an AI that hunts weak targets, heals its own, and fires a boss area skill every third turn. Win by defeating every shadow unit on both maps; lose if all five lantern units fall. Victory is scored with turns, survivors and 1–3 stars.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

- **Click a unit** — blue tiles are its movement range; click one to move
- **Red tile** — attack (a forecast panel shows damage / hit % / counterattack; click again or Enter to confirm)
- **Green tile** — heal · **TUNGGU** button ends a unit's action · **Esc** undoes the move
- **E** — end the player phase · **Arrows/WASD + Enter** — keyboard cursor · **H** help · **M** mute · **R** restart

Terrain matters: forest gives DEF +2 and cover, hills give ATK +2 (and +1 range for ranged weapons), forts give DEF +3 and restore 3 HP each turn, and the river can only be crossed at the bridge — so the fight funnels through the crossing while archers hold the banks.

## How it is built

Plain Canvas 2D + WebAudio, no libraries, no assets, no build step, no network. All art is procedural (terrain tiles, unit silhouette glyphs, HP bars, damage numbers, attack tracers) and all sound is synthesized. The source is split one job per file under `game/src/`: `config.js` (stage + terrain table), `random.js` (seeded RNG), `maps.js` (two maps and spawns), `units.js` (classes and stats), `tactics.js` (movement BFS, ranges, forecasts, counterattacks, splash, healing, enemy AI, boss skill), `world.js` (turn phases, animations, win/lose, map flow), `input.js` (mouse + keyboard), `render.js` (board, overlays, forecast panel, turn-order roster, log, end screens), `audio.js` (synthesized sound), `shots.js` (staged screenshot states) and `main.js` (boot and loop), plus `main.ts`, `serve.ts`, `shots.json`, `vendor/makefun-game.ts` (kit copy unchanged), `LICENSE`, `.makefun/owner.json`.

Hand the entry in with `MAKEFUN_OUTPUT_DIR=out node main.ts`; it copies `game/` and `screenshots/` to the output and writes `dossier.json` via the vendored make.fun library.
